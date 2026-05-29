import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
    DatabaseError,
    DomainError,
    NotFoundError,
    ValidationError,
} from "src/errors/domain.error";
import { isPostgresUniqueViolation } from "src/helpers/postgres-error";
import { escapeLike, parseQuery } from "src/helpers/query-filter";
import { normalizeTagDisplayName } from "src/helpers/tag-name-normalize";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { ILike, In, QueryFailedError, Repository } from "typeorm";
import { FileCategory } from "../files/enums/file-category.enum";
import { FilesService } from "../files/files.service";
import { NewsletterBroadcastService } from "../newsletter/newsletter-broadcast.service";
import { Translation } from "../translations/entities/translation.entity";
import { EntityType } from "../translations/enums/entity-type.enum";
import { TranslationKey } from "../translations/enums/translation-key.enum";
import { TranslationFactory } from "../translations/factories/translation.factory";
import { TranslationsService } from "../translations/translations.service";
import {
    CreateYouthEducationContentDTO,
    SubsectionListItemDTO,
    UpdateYouthEducationContentDTO,
} from "./dto/youth-education-content.dto";
import { YouthEducationContent } from "./entities/youth-education-content.entity";
import { YouthEducationSubsection } from "./entities/youth-education-subsection.entity";
import { YouthEducationContentType } from "./enums/youth-education-content-type.enum";
import {
    YouthEducationContentDetails,
    YouthEducationContentMapper,
} from "./mappers/youth-education-content.mapper";

@Injectable()
export class YouthEducationContentService {
    private readonly logger = new Logger(YouthEducationContentService.name);

    constructor(
        @InjectRepository(YouthEducationContent)
        private readonly contentRepository: Repository<YouthEducationContent>,
        @InjectRepository(YouthEducationSubsection)
        private readonly subsectionRepository: Repository<YouthEducationSubsection>,
        @InjectRepository(Translation)
        private readonly translationRepository: Repository<Translation>,
        private readonly translationsService: TranslationsService,
        private readonly translationFactory: TranslationFactory,
        private readonly filesService: FilesService,
        private readonly newsletterBroadcastService: NewsletterBroadcastService
    ) {}

    async create(
        dto: CreateYouthEducationContentDTO,
        file?: Express.Multer.File
    ): Promise<YouthEducationContentDetails> {
        try {
            this.validateCreatePayload(dto, file);

            const youtubeUrl =
                dto.contentType === YouthEducationContentType.YOUTUBE
                    ? String(dto.youtubeUrl).trim()
                    : null;

            const spotifyUrlNorm =
                dto.contentType === YouthEducationContentType.SPOTIFY
                    ? this.normalizeSpotifyOpenUrl(String(dto.spotifyUrl))
                    : null;

            const fileId = await this.resolveYouthCreateFileId(dto, file);

            // Subsection rows must exist (FK); the many-to-many is persisted in the same save as the content.
            const subsectionEntities = await this.resolveSubsectionEntities(dto.subsections);

            const row = await this.createRow({
                content_type: dto.contentType,
                file_id: fileId,
                youtube_url: youtubeUrl,
                spotify_url: spotifyUrlNorm,
                subsections: subsectionEntities,
            });

            await this.translationFactory.createEntityWithTranslations(
                row,
                EntityType.YOUTH_EDUCATION_CONTENT,
                dto.translations
            );

            const details = await this.getContentWithTranslations(row.id);

            void this.newsletterBroadcastService
                .notifyYouthEducationPublished(details)
                .catch(err =>
                    this.logger.warn(
                        `Newsletter broadcast (youth content ${row.id}): ${(err as Error)?.message}`
                    )
                );

            return details;
        } catch (error) {
            return this.handleError(error, "Error creating youth education content");
        }
    }

    async findAllSubsections(): Promise<SubsectionListItemDTO[]> {
        try {
            const subs = await this.subsectionRepository.find({ order: { name: "ASC" } });

            return subs.map(s => ({ id: s.id, name: s.name }));
        } catch (error) {
            return this.handleError(error, "Error listing youth education subsections");
        }
    }

    async getContent(id: string): Promise<YouthEducationContentDetails> {
        try {
            return await this.getContentWithTranslations(id);
        } catch (error) {
            return this.handleError(error, "Error getting youth education content");
        }
    }

    /** Binary body for GET .../youth-education-content/:id/media (VIDEO_FILE only; avoids base64 in JSON). */
    async getYouthEducationVideoFilePayload(
        contentId: string
    ): Promise<{ buffer: Buffer; contentType: string }> {
        try {
            const row = await this.contentRepository.findOne({ where: { id: contentId } });

            if (!row) {
                throw new NotFoundError("YouthEducationContent", contentId);
            }

            if (row.content_type !== YouthEducationContentType.VIDEO_FILE) {
                throw new ValidationError(
                    "This item is not file-backed video content (VIDEO_FILE)."
                );
            }

            if (!row.file_id) {
                throw new ValidationError("This video content has no file attachment.");
            }

            const buffer = await this.filesService.downloadFile(row.file_id);

            return { buffer, contentType: "video/mp4" };
        } catch (error) {
            return this.handleError(error, "Error loading youth education video file");
        }
    }

    /** Drive thumbnail URL for VIDEO_FILE, or null (404 from controller). */
    async getYouthEducationVideoThumbnailTargetUrl(contentId: string): Promise<string | null> {
        try {
            const row = await this.contentRepository.findOne({ where: { id: contentId } });

            if (!row) {
                throw new NotFoundError("YouthEducationContent", contentId);
            }

            if (row.content_type !== YouthEducationContentType.VIDEO_FILE || !row.file_id) {
                return null;
            }

            return await this.filesService.getDriveThumbnailLink(row.file_id);
        } catch (error) {
            return this.handleError(error, "Error resolving youth education video thumbnail");
        }
    }

    async queryContent(
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[YouthEducationContentDetails[], number]> {
        try {
            const { q, subsection, ...rest } = filter as Record<string, any>;

            const queryParams = parseQuery(this.contentRepository, rest, pagination);

            const andFilters: Record<string, any> = { ...(queryParams.parsedFilters ?? {}) };

            const subsectionNames = this.parseSubsectionQueryParam(subsection);

            const subsectionContentIds =
                subsectionNames.length === 0
                    ? null
                    : await this.findContentIdsMatchingSubsectionNames(subsectionNames);

            if (subsectionContentIds !== null && subsectionContentIds.length === 0) {
                return [[], 0];
            }

            const needle = (q?.toString() ?? "").trim();

            const searchIds =
                needle.length === 0 ? null : await this.findContentIdsMatchingSearchText(needle);

            if (searchIds !== null && searchIds.length === 0) {
                return [[], 0];
            }

            const idConstraint: string[] | null =
                !subsectionContentIds && !searchIds
                    ? null
                    : !subsectionContentIds
                      ? searchIds
                      : !searchIds
                        ? subsectionContentIds
                        : subsectionContentIds.filter(id => searchIds.includes(id));

            if (idConstraint) {
                andFilters.id = In(idConstraint);
            }

            const [rows, total] = await Promise.all([
                this.contentRepository.find({
                    where: andFilters,
                    skip: queryParams.skip,
                    take: queryParams.take,
                    relations: ["subsections"],
                    order: queryParams.order || { created_at: "DESC" },
                }),

                this.contentRepository.count({ where: andFilters }),
            ]);

            const details = await Promise.all(rows.map(r => this.getContentWithTranslations(r.id)));

            return [details, total];
        } catch (error) {
            return this.handleError(error, "Error querying youth education content");
        }
    }

    async updateContent(
        id: string,
        dto: UpdateYouthEducationContentDTO,
        file?: Express.Multer.File
    ): Promise<YouthEducationContentDetails> {
        try {
            const content = await this.contentRepository.findOne({
                where: { id },
                relations: ["subsections"],
            });

            if (!content) {
                throw new NotFoundError("YouthEducationContent", id);
            }

            this.assertYouthContentUpdateSourceConsistency(file, dto);
            await this.applyYouthContentSourceMutations(content, file, dto);

            if (dto.subsections) {
                content.subsections = await this.resolveSubsectionEntities(dto.subsections);
            }

            await this.contentRepository.save(content);

            if (dto.translations) {
                await this.translationFactory.updateEntityTranslations(
                    content.id,
                    EntityType.YOUTH_EDUCATION_CONTENT,
                    dto.translations
                );
            }

            return await this.getContentWithTranslations(content.id);
        } catch (error) {
            return this.handleError(error, "Error updating youth education content");
        }
    }

    private assertYouthContentUpdateSourceConsistency(
        file: Express.Multer.File | undefined,
        dto: UpdateYouthEducationContentDTO
    ): void {
        if (file?.buffer?.length && dto.driveFileId?.trim()) {
            throw new ValidationError('Use either multipart "file" or driveFileId, not both.');
        }

        const hasYoutubePatch = Boolean(dto.youtubeUrl?.trim());
        const hasSpotifyPatch = Boolean(dto.spotifyUrl);

        if (hasYoutubePatch && hasSpotifyPatch) {
            throw new ValidationError("youtubeUrl and spotifyUrl cannot be combined.");
        }

        if (file?.buffer?.length && (hasYoutubePatch || hasSpotifyPatch)) {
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

    private async applyYouthContentSourceMutations(
        content: YouthEducationContent,
        file: Express.Multer.File | undefined,
        dto: UpdateYouthEducationContentDTO
    ): Promise<void> {
        const handlers: ReadonlyArray<(c: YouthEducationContent) => Promise<boolean>> = [
            c => this.applyYouthMultipartContentSource(c, file, dto),
            c => this.applyYouthDriveVideoSource(c, dto),
            c => this.applyYouthYoutubeSource(c, dto),
            c => this.applyYouthSpotifySource(c, dto),
        ];

        for (const run of handlers) {
            if (await run(content)) {
                return;
            }
        }
    }

    private async applyYouthMultipartContentSource(
        content: YouthEducationContent,
        file: Express.Multer.File | undefined,
        dto: UpdateYouthEducationContentDTO
    ): Promise<boolean> {
        if (!file?.buffer?.length) {
            return false;
        }

        const targetType =
            dto.contentType ??
            (file.mimetype.startsWith("image/")
                ? YouthEducationContentType.IMAGE
                : YouthEducationContentType.VIDEO_FILE);

        if (
            targetType === YouthEducationContentType.YOUTUBE ||
            targetType === YouthEducationContentType.SPOTIFY
        ) {
            throw new ValidationError(
                "Cannot upload a file when content type is YOUTUBE or SPOTIFY."
            );
        }

        this.assertFileMatchesType(targetType, file.mimetype);

        if (content.file_id) {
            await this.filesService.deleteFile(content.file_id);
        }

        content.file_id = await this.uploadFileForType(targetType, file);
        content.youtube_url = null;
        content.spotify_url = null;
        content.content_type = targetType;

        return true;
    }

    private async applyYouthDriveVideoSource(
        content: YouthEducationContent,
        dto: UpdateYouthEducationContentDTO
    ): Promise<boolean> {
        const driveId = dto.driveFileId?.trim();

        if (!driveId) {
            return false;
        }

        if (
            dto.contentType === YouthEducationContentType.YOUTUBE ||
            dto.contentType === YouthEducationContentType.SPOTIFY
        ) {
            throw new ValidationError(
                "driveFileId cannot be used when contentType is YOUTUBE or SPOTIFY."
            );
        }

        if (dto.contentType === YouthEducationContentType.IMAGE) {
            throw new ValidationError(
                "driveFileId is only for video file content (use contentType VIDEO_FILE or omit when replacing a video)."
            );
        }

        await this.filesService.verifyDriveVideoFile(driveId);

        if (content.file_id) {
            await this.filesService.deleteFile(content.file_id);
        }

        content.file_id = driveId;
        content.youtube_url = null;
        content.spotify_url = null;
        content.content_type = YouthEducationContentType.VIDEO_FILE;

        return true;
    }

    private async applyYouthYoutubeSource(
        content: YouthEducationContent,
        dto: UpdateYouthEducationContentDTO
    ): Promise<boolean> {
        if (!dto.youtubeUrl) {
            return false;
        }

        const url = String(dto.youtubeUrl).trim();

        if (url.length > 0) {
            if (content.file_id) {
                await this.filesService.deleteFile(content.file_id);
                content.file_id = null;
            }

            content.youtube_url = url;
            content.spotify_url = null;
            content.content_type = YouthEducationContentType.YOUTUBE;
        }

        return true;
    }

    private async applyYouthSpotifySource(
        content: YouthEducationContent,
        dto: UpdateYouthEducationContentDTO
    ): Promise<boolean> {
        if (!dto.spotifyUrl) {
            return false;
        }

        const normalized = this.normalizeSpotifyOpenUrl(String(dto.spotifyUrl).trim());

        if (!normalized) {
            throw new ValidationError("Invalid Spotify URL.");
        }

        if (content.file_id) {
            await this.filesService.deleteFile(content.file_id);
            content.file_id = null;
        }

        content.youtube_url = null;
        content.spotify_url = normalized;
        content.content_type = YouthEducationContentType.SPOTIFY;

        return true;
    }

    async deleteContent(id: string): Promise<void> {
        try {
            const row = await this.getContentById(id);

            await this.translationsService.deleteTranslationsByEntity(
                EntityType.YOUTH_EDUCATION_CONTENT,
                row.id
            );

            if (row.file_id) {
                await this.filesService.deleteFile(row.file_id);
            }

            await this.contentRepository.remove(row);
        } catch (error) {
            return this.handleError(error, "Error deleting youth education content");
        }
    }

    private async resolveYouthCreateFileId(
        dto: CreateYouthEducationContentDTO,
        file?: Express.Multer.File
    ): Promise<string | null> {
        try {
            if (
                dto.contentType === YouthEducationContentType.YOUTUBE ||
                dto.contentType === YouthEducationContentType.SPOTIFY
            ) {
                return null;
            }

            if (dto.contentType === YouthEducationContentType.IMAGE) {
                return await this.uploadFileForType(YouthEducationContentType.IMAGE, file!);
            }

            const driveId = dto.driveFileId?.trim();

            if (driveId) {
                await this.filesService.verifyDriveVideoFile(driveId);

                return driveId;
            }

            if (!file?.buffer?.length) {
                throw new ValidationError(
                    'For VIDEO_FILE, provide multipart "file" or driveFileId.'
                );
            }

            this.assertVideoFileMime(file.mimetype);

            return await this.filesService.uploadFile(
                file.buffer,
                file.originalname,
                file.mimetype,
                FileCategory.VIDEOS
            );
        } catch (error) {
            this.logger.error(`Youth education file upload failed: ${(error as Error)?.message}`);

            return this.handleError(error, "Error uploading youth education file");
        }
    }

    private async findOrCreateSubsectionByName(name: string): Promise<YouthEducationSubsection> {
        try {
            const existing = await this.subsectionRepository.findOne({ where: { name } });
            if (existing) {
                return existing;
            }

            return await this.subsectionRepository.save(this.subsectionRepository.create({ name }));
        } catch (error) {
            if (isPostgresUniqueViolation(error)) {
                const afterRace = await this.subsectionRepository.findOne({ where: { name } });
                if (afterRace) {
                    return afterRace;
                }
            }

            this.logger.error(
                `Failed to resolve subsection "${name}": ${(error as Error)?.message}`
            );

            return this.handleError(error, "Error resolving youth education subsections");
        }
    }

    /**
     * Creates or gets subsections (normalized name). Same row + relation in one save via {@link createRow}.
     */
    private async resolveSubsectionEntities(
        rawNames?: string[]
    ): Promise<YouthEducationSubsection[]> {
        try {
            if (!rawNames?.length) {
                return [];
            }

            const seen = new Set<string>();

            const entities: YouthEducationSubsection[] = [];

            for (const raw of rawNames) {
                const name = normalizeTagDisplayName(raw);

                if (!name || seen.has(name)) {
                    continue;
                }

                seen.add(name);

                entities.push(await this.findOrCreateSubsectionByName(name));
            }

            return entities;
        } catch (error) {
            this.logger.error(
                `Failed to resolve subsection entities: ${(error as Error)?.message}`
            );

            return this.handleError(error, "Error resolving youth education subsections");
        }
    }

    private validateCreatePayload(
        dto: CreateYouthEducationContentDTO,
        file?: Express.Multer.File
    ): void {
        const driveId = dto.driveFileId?.trim();

        if (dto.contentType === YouthEducationContentType.YOUTUBE) {
            if (!dto.youtubeUrl?.trim()) {
                throw new ValidationError("youtubeUrl is required when contentType is YOUTUBE.");
            }

            if (file?.buffer?.length) {
                throw new ValidationError("Do not send a file when contentType is YOUTUBE.");
            }

            if (driveId) {
                throw new ValidationError("driveFileId is not valid when contentType is YOUTUBE.");
            }

            if (dto.spotifyUrl?.trim()) {
                throw new ValidationError("Do not send spotifyUrl when contentType is YOUTUBE.");
            }

            return;
        }

        if (dto.contentType === YouthEducationContentType.SPOTIFY) {
            if (!dto.spotifyUrl?.trim()) {
                throw new ValidationError("spotifyUrl is required when contentType is SPOTIFY.");
            }

            const normalized = this.normalizeSpotifyOpenUrl(dto.spotifyUrl);

            if (!normalized) {
                throw new ValidationError(
                    "Invalid spotifyUrl. Use an open.spotify.com link for an episode, show, or track."
                );
            }

            if (file?.buffer?.length) {
                throw new ValidationError("Do not send a file when contentType is SPOTIFY.");
            }

            if (driveId) {
                throw new ValidationError("driveFileId is not valid when contentType is SPOTIFY.");
            }

            if (dto.youtubeUrl?.trim()) {
                throw new ValidationError("Do not send youtubeUrl when contentType is SPOTIFY.");
            }

            return;
        }

        if (dto.contentType === YouthEducationContentType.IMAGE) {
            if (driveId) {
                throw new ValidationError(
                    "driveFileId is only supported when contentType is VIDEO_FILE."
                );
            }

            if (!file?.buffer?.length) {
                throw new ValidationError(
                    'A file is required in "file" when contentType is IMAGE.'
                );
            }

            this.assertFileMatchesType(YouthEducationContentType.IMAGE, file.mimetype);

            if (dto.youtubeUrl?.trim() || dto.spotifyUrl?.trim()) {
                throw new ValidationError(
                    "Do not send youtubeUrl or spotifyUrl when contentType is IMAGE or VIDEO_FILE."
                );
            }

            return;
        }

        if (dto.youtubeUrl?.trim() || dto.spotifyUrl?.trim()) {
            throw new ValidationError(
                "Do not send youtubeUrl or spotifyUrl when contentType is IMAGE or VIDEO_FILE."
            );
        }

        if (file?.buffer?.length && driveId) {
            throw new ValidationError('Use either multipart "file" or driveFileId, not both.');
        }

        if (!file?.buffer?.length && !driveId) {
            throw new ValidationError(
                'For VIDEO_FILE, provide multipart "file" or driveFileId (after resumable upload to Drive).'
            );
        }

        if (file?.buffer?.length) {
            this.assertFileMatchesType(YouthEducationContentType.VIDEO_FILE, file.mimetype);
        }
    }

    private assertFileMatchesType(type: YouthEducationContentType, mimetype: string): void {
        if (type === YouthEducationContentType.IMAGE && !mimetype.startsWith("image/")) {
            throw new ValidationError(
                "contentType IMAGE requires an image file (image/* mimetype)."
            );
        }

        if (type === YouthEducationContentType.VIDEO_FILE && !mimetype.startsWith("video/")) {
            throw new ValidationError(
                "contentType VIDEO_FILE requires a video file (video/* mimetype)."
            );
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

    private async uploadFileForType(
        type: YouthEducationContentType,
        file: Express.Multer.File
    ): Promise<string> {
        try {
            if (type === YouthEducationContentType.VIDEO_FILE) {
                this.assertVideoFileMime(file.mimetype);
            }

            const category =
                type === YouthEducationContentType.VIDEO_FILE
                    ? FileCategory.VIDEOS
                    : FileCategory.YOUTH_EDUCATION;

            return this.filesService.uploadFile(
                file.buffer,
                file.originalname,
                file.mimetype,
                category
            );
        } catch (error) {
            this.logger.error(`File upload failed: ${(error as Error)?.message}`);

            return this.handleError(error, "Error uploading file");
        }
    }

    private async createRow(data: {
        content_type: YouthEducationContentType;
        file_id: string | null;
        youtube_url: string | null;
        spotify_url: string | null;
        subsections?: YouthEducationSubsection[];
    }): Promise<YouthEducationContent> {
        try {
            const row = this.contentRepository.create({
                content_type: data.content_type,
                file_id: data.file_id,
                youtube_url: data.youtube_url,
                spotify_url: data.spotify_url,
                subsections: data.subsections ?? [],
            });

            return await this.contentRepository.save(row);
        } catch (error) {
            this.logger.error(
                `Failed to persist youth education content: ${(error as Error)?.message}`
            );

            return this.handleError(error, "Error saving youth education content");
        }
    }

    private parseSubsectionQueryParam(raw: unknown): string[] {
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

    private async findContentIdsMatchingSubsectionNames(
        normalizedNames: string[]
    ): Promise<string[]> {
        if (normalizedNames.length === 0) {
            return [];
        }

        const rows = await this.contentRepository.find({
            where: { subsections: { name: In(normalizedNames) } },
        });

        return [...new Set(rows.map(r => r.id))];
    }

    private async findContentIdsMatchingSearchText(needle: string): Promise<string[]> {
        try {
            const esc = `%${escapeLike(needle.trim())}%`;

            const ids = new Set<string>();

            const translationRows = await this.translationRepository.find({
                where: [
                    {
                        entity_type: EntityType.YOUTH_EDUCATION_CONTENT,
                        key: TranslationKey.TITLE,
                        value: ILike(esc),
                    },
                    {
                        entity_type: EntityType.YOUTH_EDUCATION_CONTENT,
                        key: TranslationKey.SUBTITLE,
                        value: ILike(esc),
                    },
                ],
                select: { entity_id: true },
            });

            translationRows.forEach(t => ids.add(t.entity_id));

            const ytRows = await this.contentRepository.find({
                where: { youtube_url: ILike(esc) },
                select: { id: true },
            });
            ytRows.forEach(r => ids.add(r.id));

            const spotifyRows = await this.contentRepository.find({
                where: { spotify_url: ILike(esc) },
                select: { id: true },
            });
            spotifyRows.forEach(r => ids.add(r.id));

            return [...ids];
        } catch (error) {
            this.logger.error(
                `Failed to find content IDs matching search text "${needle}": ${(error as Error)?.message}`
            );

            return this.handleError(error, "Error searching youth education content");
        }
    }

    private async getContentWithTranslations(id: string): Promise<YouthEducationContentDetails> {
        try {
            const row = await this.contentRepository.findOne({
                where: { id },
                relations: ["subsections"],
            });

            if (!row) {
                throw new NotFoundError("YouthEducationContent", id);
            }

            const contentTranslations = await this.translationsService.getTranslationsByEntity(
                EntityType.YOUTH_EDUCATION_CONTENT,
                row.id
            );

            const details = YouthEducationContentMapper.toDetails(row, contentTranslations);

            if (details.fileId && details.contentType === YouthEducationContentType.IMAGE) {
                const fileBuffer = await this.filesService.downloadFile(details.fileId);
                details.fileUrl = `data:image/jpeg;base64,${fileBuffer.toString("base64")}`;
            }

            return details;
        } catch (error) {
            this.logger.error(
                `Failed to get content with translations for ID ${id}: ${(error as Error)?.message}`
            );

            return this.handleError(error, "Error loading youth education content");
        }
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

    private async getContentById(id: string): Promise<YouthEducationContent> {
        try {
            const row = await this.contentRepository.findOne({ where: { id } });

            if (!row) {
                throw new NotFoundError("YouthEducationContent", id);
            }

            return row;
        } catch (error) {
            this.logger.error(`Failed to get content by ID ${id}: ${(error as Error)?.message}`);

            return this.handleError(error, "Error loading youth education content");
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
