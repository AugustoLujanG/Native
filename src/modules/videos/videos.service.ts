import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
    DatabaseError,
    DomainError,
    NotFoundError,
    ValidationError,
} from "src/errors/domain.error";
import { ParsedQuery } from "src/helpers/interfaces/query-filter.interface";
import { isPostgresUniqueViolation } from "src/helpers/postgres-error";
import { escapeLike, parseQuery } from "src/helpers/query-filter";
import { normalizeTagDisplayName } from "src/helpers/tag-name-normalize";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { FindOperator, ILike, In, QueryFailedError, Repository, SelectQueryBuilder } from "typeorm";
import { FileCategory } from "../files/enums/file-category.enum";
import { FilesService } from "../files/files.service";
import { NewsletterBroadcastService } from "../newsletter/newsletter-broadcast.service";
import { Translation } from "../translations/entities/translation.entity";
import { EntityType } from "../translations/enums/entity-type.enum";
import { TranslationKey } from "../translations/enums/translation-key.enum";
import { TranslationFactory } from "../translations/factories/translation.factory";
import { TranslationsService } from "../translations/translations.service";
import { CreateVideoDTO, UpdateVideoDTO, VideoLabelListItemDTO } from "./dto/video.dto";
import { VideoLabel } from "./entities/video-label.entity";
import { Video } from "./entities/video.entity";
import { VideoDetails, VideoMapper } from "./mappers/video.mapper";

@Injectable()
export class VideosService {
    private readonly logger = new Logger(VideosService.name);

    constructor(
        @InjectRepository(Video)
        private readonly videoRepository: Repository<Video>,
        @InjectRepository(VideoLabel)
        private readonly videoLabelRepository: Repository<VideoLabel>,
        @InjectRepository(Translation)
        private readonly translationRepository: Repository<Translation>,
        private readonly translationsService: TranslationsService,
        private readonly translationFactory: TranslationFactory,
        private readonly filesService: FilesService,
        private readonly newsletterBroadcastService: NewsletterBroadcastService
    ) {}

    async create(
        createVideoDTO: CreateVideoDTO,
        file?: Express.Multer.File
    ): Promise<VideoDetails> {
        try {
            const labelEntities = await this.resolveVideoLabelEntities(createVideoDTO.labels);

            if (file && createVideoDTO.driveFileId?.trim()) {
                throw new ValidationError('Use either multipart "file" or driveFileId, not both.');
            }

            let fileId: string | null = null;

            const driveId = createVideoDTO.driveFileId?.trim();

            if (driveId) {
                await this.filesService.verifyDriveVideoFile(driveId);
                fileId = driveId;
            } else {
                fileId = await this.uploadVideoFileIdOrNull(file);
            }

            this.validateVideo(createVideoDTO, fileId);

            const {
                labels: _labelsFromDto,
                driveFileId: _drive,
                publishedAt,
                ...dtoWithoutLabels
            } = createVideoDTO;

            const video = await this.createVideo({
                ...dtoWithoutLabels,
                fileId,
                labels: labelEntities,
                publishedAt: this.parsePublishedAtInput(publishedAt, true),
            });

            try {
                await this.createVideoTranslations(video.id, createVideoDTO.translations);
            } catch (error) {
                this.logger.error(
                    `Video translations failed after create (video id ${video.id}): ${(error as Error)?.message}`
                );

                return this.handleError(error, "Error saving video translations");
            }

            const details = await this.getVideoWithTranslations(video.id);

            void this.newsletterBroadcastService
                .notifyVideoPublished(details)
                .catch(err =>
                    this.logger.warn(
                        `Newsletter broadcast (video ${video.id}): ${(err as Error)?.message}`
                    )
                );

            return details;
        } catch (error) {
            return this.handleError(error, "Error creating video");
        }
    }

    async getVideo(id: string): Promise<VideoDetails> {
        try {
            return await this.getVideoWithTranslations(id);
        } catch (error) {
            return this.handleError(error, "Error getting video");
        }
    }

    /**
     * Short-lived Google thumbnail URL for file-backed videos, or null.
     */
    async getVideoThumbnailTargetUrl(videoId: string): Promise<string | null> {
        try {
            const video = await this.videoRepository.findOne({ where: { id: videoId } });

            if (!video) {
                throw new NotFoundError("Video", videoId);
            }

            if (!video.file_id) {
                return null;
            }

            return await this.filesService.getDriveThumbnailLink(video.file_id);
        } catch (error) {
            return this.handleError(error, "Error resolving video thumbnail");
        }
    }

    /** Binary body for GET .../videos/:id/media (avoids base64 in list/detail JSON). */
    async getVideoFilePayload(videoId: string): Promise<{ buffer: Buffer; contentType: string }> {
        try {
            const video = await this.videoRepository.findOne({ where: { id: videoId } });

            if (!video) {
                throw new NotFoundError("Video", videoId);
            }

            if (!video.file_id) {
                throw new ValidationError(
                    "This video has no file attachment (YouTube/Spotify URL or missing file)."
                );
            }

            const buffer = await this.filesService.downloadFile(video.file_id);

            return { buffer, contentType: "video/mp4" };
        } catch (error) {
            return this.handleError(error, "Error loading video file");
        }
    }

    async findAllVideoLabels(): Promise<VideoLabelListItemDTO[]> {
        try {
            const labels = await this.videoLabelRepository.find({ order: { name: "ASC" } });
            return labels.map(l => ({ id: l.id, name: l.name }));
        } catch (error) {
            return this.handleError(error, "Error listing video labels");
        }
    }

    async queryVideos(
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[VideoDetails[], number]> {
        try {
            const { q, label, catalogSection, ...rest } = filter as Record<string, any>;

            const queryParams = parseQuery(this.videoRepository, rest, pagination);

            const andFilters: Record<string, any> = { ...(queryParams.parsedFilters ?? {}) };

            const catalog =
                typeof catalogSection === "string" ? catalogSection.trim().toLowerCase() : "";

            if (catalog && catalog !== "video" && catalog !== "spotify") {
                throw new ValidationError('Invalid catalogSection (use "video" or "spotify").');
            }

            const labelNames = this.parseLabelQueryParam(label);

            const labelVideoIds =
                labelNames.length === 0
                    ? null
                    : await this.findVideoIdsMatchingLabelNames(labelNames);

            if (labelVideoIds && labelVideoIds.length === 0) {
                return [[], 0];
            }

            const needle = (q?.toString() ?? "").trim();

            const searchIds =
                needle.length === 0 ? null : await this.findVideoIdsMatchingSearchText(needle);

            if (searchIds && searchIds.length === 0) {
                return [[], 0];
            }

            const idConstraint: string[] | null =
                !labelVideoIds && !searchIds
                    ? null
                    : !labelVideoIds
                      ? searchIds
                      : !searchIds
                        ? labelVideoIds
                        : labelVideoIds.filter(id => searchIds.includes(id));

            if (idConstraint !== null) {
                andFilters.id = In(idConstraint);
            }

            const spotifyOnlySql = (alias: string) =>
                `${alias}.spotify_url IS NOT NULL AND LENGTH(TRIM(COALESCE(${alias}.spotify_url, ''))) > 0 AND (${alias}.youtube_url IS NULL OR LENGTH(TRIM(COALESCE(${alias}.youtube_url, ''))) = 0) AND ${alias}.file_id IS NULL`;

            let rows: Video[];
            let total: number;

            if (catalog === "spotify" || catalog === "video") {
                [rows, total] = await this.queryVideosWithCatalogSection(
                    catalog,
                    andFilters,
                    spotifyOnlySql,
                    queryParams
                );
            } else {
                const rowsPromise = this.videoRepository.find({
                    where: andFilters,
                    skip: queryParams.skip,
                    take: queryParams.take,
                    relations: ["labels"],
                    order: queryParams.order || { published_at: "DESC", created_at: "DESC" },
                });

                const totalPromise = this.videoRepository.count({
                    where: andFilters,
                });

                [rows, total] = await Promise.all([rowsPromise, totalPromise]);
            }

            const details = await Promise.all(
                rows.map(video => this.getVideoWithTranslations(video.id))
            );

            return [details, total];
        } catch (error) {
            return this.handleError(error, "Error querying videos");
        }
    }

    /**
     * `repository.find({ where: And(...) })` cannot combine `Raw()` / nested FindOperators without
     * TypeORM trying to map operator metadata (e.g. "@instanceof") onto entity columns.
     */
    private async queryVideosWithCatalogSection(
        catalog: "spotify" | "video",
        andFilters: Record<string, any>,
        spotifyOnlySql: (alias: string) => string,
        queryParams: ParsedQuery
    ): Promise<[Video[], number]> {
        const qb = this.videoRepository
            .createQueryBuilder("video")
            .leftJoinAndSelect("video.labels", "labels");

        if (catalog === "spotify") {
            qb.andWhere(`(${spotifyOnlySql("video")})`);
        } else {
            qb.andWhere(`NOT (${spotifyOnlySql("video")})`);
        }

        this.appendVideoFindOperatorsToQueryBuilder(qb, andFilters);

        if (queryParams.skip != null) {
            qb.skip(queryParams.skip);
        }

        if (queryParams.take != null) {
            qb.take(queryParams.take);
        }

        const order = queryParams.order || { published_at: "DESC", created_at: "DESC" };
        const orderKey = Object.keys(order)[0] ?? "published_at";
        const orderDir = order[orderKey] ?? "DESC";

        qb.orderBy(`video.${orderKey}`, orderDir);
        if (orderKey !== "created_at") {
            qb.addOrderBy("video.created_at", "DESC");
        }

        const rows = await qb.getMany();

        const countQb = this.videoRepository.createQueryBuilder("video");

        if (catalog === "spotify") {
            countQb.andWhere(`(${spotifyOnlySql("video")})`);
        } else {
            countQb.andWhere(`NOT (${spotifyOnlySql("video")})`);
        }

        this.appendVideoFindOperatorsToQueryBuilder(countQb, andFilters);

        const total = await countQb.getCount();

        return [rows, total];
    }

    private appendVideoFindOperatorsToQueryBuilder(
        qb: SelectQueryBuilder<Video>,
        andFilters: Record<string, any>
    ): void {
        let i = 0;

        for (const [prop, val] of Object.entries(andFilters)) {
            if (!val) {
                continue;
            }

            if (!(val instanceof FindOperator)) {
                throw new ValidationError(
                    `Unexpected video filter for "${prop}" when using catalogSection (expected a query operator).`
                );
            }

            const col = `video.${prop}`;
            const p = `vf${i++}`;

            switch (val.type) {
                case "in":
                    qb.andWhere(`${col} IN (:...${p})`, { [p]: val.value });
                    break;
                case "between": {
                    const [a, b] = val.value as [Date, Date];
                    qb.andWhere(`${col} BETWEEN :${p}_a AND :${p}_b`, {
                        [`${p}_a`]: a,
                        [`${p}_b`]: b,
                    });
                    break;
                }
                case "moreThanOrEqual":
                    qb.andWhere(`${col} >= :${p}`, { [p]: val.value });
                    break;
                case "lessThanOrEqual":
                    qb.andWhere(`${col} <= :${p}`, { [p]: val.value });
                    break;
                case "moreThan":
                    qb.andWhere(`${col} > :${p}`, { [p]: val.value });
                    break;
                case "lessThan":
                    qb.andWhere(`${col} < :${p}`, { [p]: val.value });
                    break;
                case "equal":
                    qb.andWhere(`${col} = :${p}`, { [p]: val.value });
                    break;
                case "ilike":
                    qb.andWhere(`${col} ILIKE :${p}`, { [p]: val.value });
                    break;
                case "like":
                    qb.andWhere(`${col} LIKE :${p}`, { [p]: val.value });
                    break;
                case "isNull":
                    qb.andWhere(`${col} IS NULL`);
                    break;
                default:
                    throw new ValidationError(
                        `Unsupported video list filter type "${String(val.type)}" on field "${prop}" when using catalogSection.`
                    );
            }
        }
    }

    async getAllVideos(
        page: number,
        limit: number
    ): Promise<{ videos: VideoDetails[]; total: number }> {
        try {
            this.validatePagination(page, limit);

            const skip = (page - 1) * limit;
            const [videos, total] = await this.videoRepository.findAndCount({
                skip,
                take: limit,
                relations: ["labels"],
                order: {
                    created_at: "DESC",
                },
            });

            const videosWithTranslations = await Promise.all(
                videos.map(video => this.getVideoWithTranslations(video.id))
            );

            return { videos: videosWithTranslations, total };
        } catch (error) {
            return this.handleError(error, "Error getting all videos");
        }
    }

    async updateVideo(
        id: string,
        updateVideoDTO: UpdateVideoDTO,
        file?: Express.Multer.File
    ): Promise<VideoDetails> {
        try {
            const video = await this.videoRepository.findOne({
                where: { id },
                relations: ["labels"],
            });

            if (!video) {
                throw new NotFoundError("Video", id);
            }

            this.assertVideoUpdateSourceConsistency(file, updateVideoDTO);
            await this.applyVideoSourceMutations(video, file, updateVideoDTO);

            if (updateVideoDTO.publishedAt !== undefined) {
                video.published_at = this.parsePublishedAtInput(updateVideoDTO.publishedAt, false);
            }

            await this.videoRepository.save(video);

            if (updateVideoDTO.translations) {
                await this.translationFactory.updateEntityTranslations(
                    video.id,
                    EntityType.VIDEO,
                    updateVideoDTO.translations
                );
            }

            if (updateVideoDTO.labels) {
                video.labels = await this.resolveVideoLabelEntities(updateVideoDTO.labels);

                await this.videoRepository.save(video);
            }

            return await this.getVideoWithTranslations(video.id);
        } catch (error) {
            return this.handleError(error, "Error updating video");
        }
    }

    /**
     * PATCH body must not combine multipart file, Drive id, and external URLs in conflicting ways.
     */
    private assertVideoUpdateSourceConsistency(
        file: Express.Multer.File | undefined,
        dto: UpdateVideoDTO
    ): void {
        if (file && dto.driveFileId?.trim()) {
            throw new ValidationError('Use either multipart "file" or driveFileId, not both.');
        }

        const hasYoutubePatch = Boolean(dto.youtubeUrl?.trim());
        const hasSpotifyPatch = Boolean(dto.spotifyUrl);

        if (hasYoutubePatch && hasSpotifyPatch) {
            throw new ValidationError("youtubeUrl and spotifyUrl cannot be combined.");
        }

        if (file && (hasYoutubePatch || hasSpotifyPatch)) {
            throw new ValidationError(
                'Use either multipart "file" or a URL (youtubeUrl / spotifyUrl), not both.'
            );
        }

        if (dto.driveFileId?.trim() && (hasYoutubePatch || hasSpotifyPatch)) {
            throw new ValidationError(
                "driveFileId cannot be combined with youtubeUrl or spotifyUrl."
            );
        }
    }

    /**
     * At most one primary source handler runs (multipart → Drive → YouTube → Spotify).
     * Each handler returns whether it took ownership of this update.
     */
    private async applyVideoSourceMutations(
        video: Video,
        file: Express.Multer.File | undefined,
        dto: UpdateVideoDTO
    ): Promise<void> {
        const handlers: ReadonlyArray<(v: Video) => Promise<boolean>> = [
            v => this.applyVideoMultipartSource(v, file),
            v => this.applyVideoDriveSource(v, dto),
            v => this.applyVideoYoutubeSource(v, dto),
            v => this.applyVideoSpotifySource(v, dto),
        ];

        for (const run of handlers) {
            if (await run(video)) {
                return;
            }
        }
    }

    private async applyVideoMultipartSource(
        video: Video,
        file: Express.Multer.File | undefined
    ): Promise<boolean> {
        if (!file) {
            return false;
        }

        this.assertVideoFileMime(file.mimetype);

        if (video.file_id) {
            await this.filesService.deleteFile(video.file_id);
        }

        video.file_id = await this.filesService.uploadFile(
            file.buffer,
            file.originalname,
            file.mimetype,
            FileCategory.VIDEOS
        );

        video.youtube_url = null;
        video.spotify_url = null;

        return true;
    }

    private async applyVideoDriveSource(video: Video, dto: UpdateVideoDTO): Promise<boolean> {
        const driveId = dto.driveFileId?.trim();

        if (!driveId) {
            return false;
        }

        await this.filesService.verifyDriveVideoFile(driveId);

        if (video.file_id) {
            await this.filesService.deleteFile(video.file_id);
        }

        video.file_id = driveId;
        video.youtube_url = null;
        video.spotify_url = null;

        return true;
    }

    /**
     * When `youtubeUrl` is present in the DTO (truthy; e.g. whitespace-only still stops later handlers),
     * no Spotify handler runs — same semantics as the previous `else if (dto.youtubeUrl)` chain.
     */
    private async applyVideoYoutubeSource(video: Video, dto: UpdateVideoDTO): Promise<boolean> {
        if (!dto.youtubeUrl) {
            return false;
        }

        const url = String(dto.youtubeUrl).trim();

        if (url.length > 0) {
            if (video.file_id) {
                await this.filesService.deleteFile(video.file_id);
                video.file_id = null;
            }

            video.youtube_url = url;
            video.spotify_url = null;
        }

        return true;
    }

    private async applyVideoSpotifySource(video: Video, dto: UpdateVideoDTO): Promise<boolean> {
        if (!dto.spotifyUrl) {
            return false;
        }

        const normalized = this.normalizeSpotifyOpenUrl(String(dto.spotifyUrl).trim());

        if (!normalized) {
            throw new ValidationError("Invalid Spotify URL.");
        }

        if (video.file_id) {
            await this.filesService.deleteFile(video.file_id);
            video.file_id = null;
        }

        video.youtube_url = null;
        video.spotify_url = normalized;

        return true;
    }

    async deleteVideo(id: string): Promise<void> {
        try {
            const video = await this.getVideoById(id);

            await this.translationsService.deleteTranslationsByEntity(EntityType.VIDEO, video.id);

            if (video.file_id) {
                await this.filesService.deleteFile(video.file_id);
            }

            await this.videoRepository.remove(video);
        } catch (error) {
            return this.handleError(error, "Error deleting video");
        }
    }

    private async uploadVideoFileIdOrNull(file?: Express.Multer.File): Promise<string | null> {
        if (!file) {
            return null;
        }

        this.assertVideoFileMime(file.mimetype);

        try {
            return await this.filesService.uploadFile(
                file.buffer,
                file.originalname,
                file.mimetype,
                FileCategory.VIDEOS
            );
        } catch (error) {
            this.logger.error(`Video file upload failed: ${(error as Error)?.message}`);

            return this.handleError(error, "Error uploading video file");
        }
    }

    private async findOrCreateVideoLabelByName(name: string): Promise<VideoLabel> {
        try {
            const existing = await this.videoLabelRepository.findOne({ where: { name } });

            if (existing) {
                return existing;
            }

            return await this.videoLabelRepository.save(this.videoLabelRepository.create({ name }));
        } catch (error) {
            if (isPostgresUniqueViolation(error)) {
                const afterRace = await this.videoLabelRepository.findOne({ where: { name } });

                if (afterRace) {
                    return afterRace;
                }
            }

            this.logger.error(
                `Failed to resolve video label "${name}": ${(error as Error)?.message}`
            );

            return this.handleError(error, "Error resolving video labels");
        }
    }

    /**
     * Creates or gets labels (normalized name, dedupe). On UNIQUE race, re-fetches by name.
     */
    private async resolveVideoLabelEntities(rawNames?: string[]): Promise<VideoLabel[]> {
        try {
            if (!rawNames?.length) {
                return [];
            }

            const seen = new Set<string>();

            const entities: VideoLabel[] = [];

            for (const raw of rawNames) {
                const name = normalizeTagDisplayName(raw);

                if (!name || seen.has(name)) {
                    continue;
                }

                seen.add(name);

                entities.push(await this.findOrCreateVideoLabelByName(name));
            }

            return entities;
        } catch (error) {
            if (error instanceof DomainError) {
                throw error;
            }

            this.logger.error(
                `resolveVideoLabelEntities failed: ${(error as Error)?.message}`,
                (error as Error)?.stack
            );

            return this.handleError(error, "Error resolving video labels");
        }
    }

    private assertVideoFileMime(mimetype: string): void {
        const allowed = ["video/mp4", "video/webm", "video/ogg"];

        if (!mimetype || !allowed.includes(mimetype)) {
            throw new ValidationError(
                `File must be a video with mimetype one of: ${allowed.join(", ")}`
            );
        }
    }

    /**
     * `label` query param (repeated or CSV): OR — video matches if it has any label with that stored `name`.
     */
    private parseLabelQueryParam(raw: unknown): string[] {
        if (raw == null) {
            return [];
        }

        const chunks = (Array.isArray(raw) ? raw : [raw]).flatMap(v =>
            String(v)
                .split(",")
                .map(s => s.trim())
                .filter(Boolean)
        );

        return [...new Set(chunks.map(c => normalizeTagDisplayName(c)).filter(Boolean))];
    }

    private async findVideoIdsMatchingLabelNames(normalizedNames: string[]): Promise<string[]> {
        if (normalizedNames.length === 0) {
            return [];
        }

        const videos = await this.videoRepository.find({
            where: { labels: { name: In(normalizedNames) } },
        });

        return [...new Set(videos.map(v => v.id))];
    }

    private async findVideoIdsMatchingSearchText(needle: string): Promise<string[]> {
        const esc = `%${escapeLike(needle.trim())}%`;

        const ids = new Set<string>();

        const titleMatches = await this.translationRepository.find({
            where: {
                entity_type: EntityType.VIDEO,
                key: TranslationKey.TITLE,
                value: ILike(esc),
            },
            select: { entity_id: true },
        });

        titleMatches.forEach(t => ids.add(t.entity_id));

        const ytVideos = await this.videoRepository.find({
            where: { youtube_url: ILike(esc) },
            select: { id: true },
        });

        ytVideos.forEach(v => ids.add(v.id));

        const spotifyVideos = await this.videoRepository.find({
            where: { spotify_url: ILike(esc) },
            select: { id: true },
        });

        spotifyVideos.forEach(v => ids.add(v.id));

        return [...ids];
    }

    private normalizeSpotifyOpenUrl(raw: string | null | undefined): string | null {
        if (!raw?.trim()) {
            return null;
        }

        const m = raw
            .trim()
            .match(
                /open\.spotify\.com\/(?:intl-[a-z]{0,5}\/)?(episode|show|track)\/([a-zA-Z0-9]+)/i
            );

        if (!m) {
            return null;
        }

        return `https://open.spotify.com/${m[1].toLowerCase()}/${m[2]}`;
    }

    private validateVideo(createVideoDTO: CreateVideoDTO, fileId?: string | null): void {
        const hasYt = Boolean(createVideoDTO.youtubeUrl?.trim());
        const hasSp = Boolean(createVideoDTO.spotifyUrl?.trim());
        const hasFile = Boolean(fileId);

        if (hasYt && hasSp) {
            throw new ValidationError("youtubeUrl and spotifyUrl cannot be combined.");
        }

        const sourceCount = (hasYt ? 1 : 0) + (hasSp ? 1 : 0) + (hasFile ? 1 : 0);

        if (sourceCount !== 1) {
            throw new ValidationError(
                'Exactly one of youtubeUrl, spotifyUrl, multipart "file", or driveFileId must be provided.'
            );
        }

        if (hasSp) {
            const normalized = this.normalizeSpotifyOpenUrl(createVideoDTO.spotifyUrl);

            if (!normalized) {
                throw new ValidationError(
                    "Invalid spotifyUrl. Use an open.spotify.com link for an episode, show, or track."
                );
            }
        }
    }

    private async createVideo(
        payload: Omit<CreateVideoDTO, "labels" | "driveFileId" | "publishedAt"> & {
            fileId?: string | null;
            labels?: VideoLabel[];
            publishedAt: Date | null;
        }
    ): Promise<Video> {
        try {
            const video = this.videoRepository.create({
                youtube_url: payload.youtubeUrl?.trim() || null,
                spotify_url: this.normalizeSpotifyOpenUrl(payload.spotifyUrl ?? null),
                file_id: payload.fileId || null,
                labels: payload.labels ?? [],
                published_at: payload.publishedAt,
            });

            return await this.videoRepository.save(video);
        } catch (error) {
            this.logger.error(`Failed to persist video row: ${(error as Error)?.message}`);

            return this.handleError(error, "Error saving video");
        }
    }

    private parsePublishedAtInput(value: string | undefined, required: boolean): Date | null {
        const raw = value?.trim() ?? "";
        if (!raw) {
            if (required) {
                throw new ValidationError("publishedAt is required (YYYY-MM-DD or ISO date).");
            }

            return null;
        }

        const parsed = new Date(raw);
        if (Number.isNaN(parsed.getTime())) {
            throw new ValidationError("Invalid publishedAt date.");
        }

        return parsed;
    }

    private async createVideoTranslations(
        videoId: string,
        translations: {
            [languageCode: string]: {
                [key: string]: string;
            };
        }
    ): Promise<void> {
        const video = { id: videoId } as Video;

        await this.translationFactory.createEntityWithTranslations(
            video,
            EntityType.VIDEO,
            translations
        );
    }

    private async getVideoWithTranslations(videoId: string): Promise<VideoDetails> {
        try {
            const video = await this.videoRepository.findOne({
                where: { id: videoId },
                relations: ["labels"],
            });

            if (!video) {
                throw new NotFoundError("Video", videoId);
            }

            const videoTranslations = await this.translationsService.getTranslationsByEntity(
                EntityType.VIDEO,
                video.id
            );

            const videoDetails = VideoMapper.toVideoDetails(video, videoTranslations);

            return videoDetails;
        } catch (error) {
            if (error instanceof DomainError) {
                throw error;
            }

            this.logger.error(
                `getVideoWithTranslations failed for ${videoId}: ${(error as Error)?.message}`
            );

            return this.handleError(error, "Error loading video");
        }
    }

    private async getVideoById(id: string): Promise<Video> {
        try {
            const video = await this.videoRepository.findOne({
                where: { id },
            });

            if (!video) {
                throw new NotFoundError("Video", id);
            }

            return video;
        } catch (error) {
            if (error instanceof DomainError) {
                throw error;
            }

            this.logger.error(
                `getVideoById failed for ${id}: ${(error as Error)?.message}`,
                (error as Error)?.stack
            );

            return this.handleError(error, "Error loading video");
        }
    }

    private validatePagination(page: number, limit: number): void {
        if (limit < 10 || limit > 100) {
            throw new ValidationError("Limit must be between 10 and 100");
        }

        if (page < 1) {
            throw new ValidationError("Page must be greater than 0");
        }
    }

    private handleError(error: any, message: string): never {
        if (error instanceof QueryFailedError) {
            throw new DatabaseError(`${message}: ${error.message}`);
        }

        if (error instanceof DomainError) {
            throw error;
        }

        throw new Error(error.message);
    }
}
