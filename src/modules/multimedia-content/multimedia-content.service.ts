import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
    DatabaseError,
    DomainError,
    NotFoundError,
    ValidationError,
} from "src/errors/domain.error";
import { buildSearchConditions, parseQuery } from "src/helpers/query-filter";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { IsNull, Not, QueryFailedError, Repository } from "typeorm";
import { FileCategory } from "../files/enums/file-category.enum";
import { FilesService } from "../files/files.service";
import { NewsletterBroadcastService } from "../newsletter/newsletter-broadcast.service";
import { EntityType } from "../translations/enums/entity-type.enum";
import { TranslationFactory } from "../translations/factories/translation.factory";
import { TranslationsService } from "../translations/translations.service";
import {
    CreateMultimediaContentDTO,
    UpdateMultimediaContentDTO,
} from "./dto/multimedia-content.dto";
import { MultimediaContent } from "./entities/multimedia-content.entity";
import { MultimediaType } from "./enums/multimedia-type.enum";
import {
    MultimediaContentDetails,
    MultimediaContentMapper,
} from "./mappers/multimedia-content.mapper";

@Injectable()
export class MultimediaContentService {
    private readonly logger = new Logger(MultimediaContentService.name);

    constructor(
        @InjectRepository(MultimediaContent)
        private readonly multimediaContentRepository: Repository<MultimediaContent>,
        private readonly translationsService: TranslationsService,
        private readonly translationFactory: TranslationFactory,
        private readonly filesService: FilesService,
        private readonly newsletterBroadcastService: NewsletterBroadcastService
    ) {}

    async create(
        createMultimediaContentDTO: CreateMultimediaContentDTO,
        file?: Express.Multer.File
    ): Promise<MultimediaContentDetails> {
        try {
            const externalRaw = createMultimediaContentDTO.externalUrl?.trim() ?? "";
            const hasFile = !!file?.buffer?.length;
            const hasExternal = externalRaw.length > 0;

            if (hasFile && hasExternal) {
                throw new ValidationError(
                    'Provide either a "file" or "externalUrl", not both in the same request.'
                );
            }

            if (!hasFile && !hasExternal) {
                throw new ValidationError(
                    'A file is required in the "file" field unless "externalUrl" is set to an https URL.'
                );
            }

            let multimediaContent: MultimediaContent;

            if (hasExternal) {
                this.assertValidExternalUrl(externalRaw);

                multimediaContent = await this.persistMultimediaContentRow({
                    fileId: null,
                    type: createMultimediaContentDTO.type,
                    externalUrl: externalRaw,
                    publishedAt: this.parsePublishedAtInput(
                        createMultimediaContentDTO.publishedAt,
                        hasExternal
                    ),
                });
            } else {
                this.assertFileMatchesDeclaredType(createMultimediaContentDTO.type, file!.mimetype);

                const fileId = await this.filesService.uploadFile(
                    file!.buffer,
                    file!.originalname,
                    file!.mimetype,
                    FileCategory.MULTIMEDIA
                );

                multimediaContent = await this.persistMultimediaContentRow({
                    fileId,
                    type: createMultimediaContentDTO.type,
                    externalUrl: null,
                    publishedAt: null,
                });
            }

            await this.createMultimediaContentTranslations(
                multimediaContent.id,
                createMultimediaContentDTO.translations
            );
            const details = await this.getMultimediaContentWithTranslations(multimediaContent.id);

            void this.newsletterBroadcastService
                .notifyMultimediaNewsPublished(details)
                .catch(err =>
                    this.logger.warn(
                        `Newsletter broadcast (multimedia ${multimediaContent.id}): ${(err as Error)?.message}`
                    )
                );

            return details;
        } catch (error) {
            return this.handleError(error, "Error creating multimedia content");
        }
    }

    async getMultimediaContent(id: string): Promise<MultimediaContentDetails> {
        try {
            return await this.getMultimediaContentWithTranslations(id);
        } catch (error) {
            return this.handleError(error, "Error getting multimedia content");
        }
    }

    async queryMultimediaContent(
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[MultimediaContentDetails[], number]> {
        try {
            const { q, contentScope, ...rest } = filter as Record<string, any>;

            const queryParams = parseQuery(this.multimediaContentRepository, rest, pagination);

            const scope = typeof contentScope === "string" ? contentScope.trim().toLowerCase() : "";

            if (scope && scope !== "hosted" && scope !== "external") {
                throw new ValidationError('Invalid contentScope (use "hosted" or "external").');
            }

            const andFilters: Record<string, any> = { ...(queryParams.parsedFilters ?? {}) };

            // contentScope: solo operadores por columna en un objeto plano (válido con find/count).
            // No usar And(Raw()) aquí: TypeORM intenta mapear metadatos del operador (p. ej. "@instanceof") a columnas.
            if (scope === "hosted") {
                andFilters.external_url = IsNull();
            } else if (scope === "external") {
                andFilters.external_url = Not(IsNull());
            }

            const needle = q?.toString().trim();

            const searchConditions = buildSearchConditions({
                needle: needle || "",
                andFilters,
                searchFields: [{ field: "type", type: "string" }],
            });

            const baseWhere = needle && searchConditions.length > 0 ? searchConditions : andFilters;

            const isArrayWhere = Array.isArray(baseWhere);

            const defaultOrder =
                scope === "external"
                    ? { published_at: "DESC" as const, created_at: "DESC" as const }
                    : { created_at: "DESC" as const };

            const rowsPromise = this.multimediaContentRepository.find({
                where: isArrayWhere ? baseWhere : baseWhere,
                skip: queryParams.skip,
                take: queryParams.take,
                order: queryParams.order || defaultOrder,
            });

            const totalPromise = this.multimediaContentRepository.count({
                where: isArrayWhere ? baseWhere : baseWhere,
            });

            const [rows, total] = await Promise.all([rowsPromise, totalPromise]);

            const details = await Promise.all(
                rows.map(content => this.getMultimediaContentWithTranslations(content.id))
            );

            return [details, total];
        } catch (error) {
            return this.handleError(error, "Error querying multimedia content");
        }
    }

    async updateMultimediaContent(
        id: string,
        updateMultimediaContentDTO: UpdateMultimediaContentDTO,
        file?: Express.Multer.File
    ): Promise<MultimediaContentDetails> {
        try {
            const multimediaContent = await this.getMultimediaContentById(id);

            if (file) {
                const effectiveType = updateMultimediaContentDTO.type ?? multimediaContent.type;

                this.assertFileMatchesDeclaredType(effectiveType, file.mimetype);

                if (multimediaContent.file_id) {
                    await this.filesService.deleteFile(multimediaContent.file_id);
                }

                multimediaContent.file_id = await this.filesService.uploadFile(
                    file.buffer,
                    file.originalname,
                    file.mimetype,
                    FileCategory.MULTIMEDIA
                );

                multimediaContent.external_url = null;
            }

            if (updateMultimediaContentDTO.type) {
                multimediaContent.type = updateMultimediaContentDTO.type;
            }

            if (updateMultimediaContentDTO.externalUrl) {
                const raw = updateMultimediaContentDTO.externalUrl?.trim() ?? "";

                if (raw === "" || raw === "__clear__") {
                    multimediaContent.external_url = null;
                    multimediaContent.published_at = null;
                } else {
                    this.assertValidExternalUrl(raw);

                    if (multimediaContent.file_id) {
                        throw new ValidationError(
                            "Cannot set external URL while a file is attached; remove or replace the file first."
                        );
                    }

                    multimediaContent.external_url = raw;
                }
            }

            if (updateMultimediaContentDTO.publishedAt !== undefined) {
                const raw = updateMultimediaContentDTO.publishedAt?.trim() ?? "";
                if (raw === "__clear__") {
                    multimediaContent.published_at = null;
                } else if (raw !== "") {
                    multimediaContent.published_at = this.parsePublishedAtInput(
                        raw,
                        !!multimediaContent.external_url
                    );
                }
            }

            await this.multimediaContentRepository.save(multimediaContent);

            if (updateMultimediaContentDTO.translations) {
                await this.translationFactory.updateEntityTranslations(
                    multimediaContent.id,
                    EntityType.MULTIMEDIA_CONTENT,
                    updateMultimediaContentDTO.translations
                );
            }

            return await this.getMultimediaContentWithTranslations(multimediaContent.id);
        } catch (error) {
            return this.handleError(error, "Error updating multimedia content");
        }
    }

    async deleteMultimediaContent(id: string): Promise<void> {
        try {
            const multimediaContent = await this.getMultimediaContentById(id);

            await this.translationsService.deleteTranslationsByEntity(
                EntityType.MULTIMEDIA_CONTENT,
                multimediaContent.id
            );

            if (multimediaContent.file_id) {
                await this.filesService.deleteFile(multimediaContent.file_id);
            }

            await this.multimediaContentRepository.remove(multimediaContent);
        } catch (error) {
            return this.handleError(error, "Error deleting multimedia content");
        }
    }

    private assertValidExternalUrl(url: string): void {
        const trimmed = url.trim();

        if (!/^https?:\/\//i.test(trimmed)) {
            throw new ValidationError("externalUrl must be an absolute http(s) URL.");
        }

        try {
            new URL(trimmed);
        } catch {
            throw new ValidationError("Invalid external URL.");
        }
    }

    private assertFileMatchesDeclaredType(type: MultimediaType, mimetype: string): void {
        if (type === MultimediaType.IMAGE && !mimetype.startsWith("image/")) {
            throw new ValidationError(
                "type=IMAGE requires an image file (mimetype must start with image/)."
            );
        }
        if (type === MultimediaType.VIDEO && !mimetype.startsWith("video/")) {
            throw new ValidationError(
                "type=VIDEO requires a video file (mimetype must start with video/)."
            );
        }
    }

    private parsePublishedAtInput(
        value: string | undefined,
        requiresExternal: boolean
    ): Date | null {
        const raw = value?.trim() ?? "";
        if (!raw) {
            if (requiresExternal) {
                throw new ValidationError(
                    "publishedAt is required when creating an external link (YYYY-MM-DD or ISO date)."
                );
            }

            return null;
        }

        const parsed = new Date(raw);
        if (Number.isNaN(parsed.getTime())) {
            throw new ValidationError("Invalid publishedAt date.");
        }

        return parsed;
    }

    private async persistMultimediaContentRow(params: {
        fileId: string | null;
        type: MultimediaType;
        externalUrl: string | null;
        publishedAt: Date | null;
    }): Promise<MultimediaContent> {
        const multimediaContent = this.multimediaContentRepository.create({
            file_id: params.fileId,
            type: params.type,
            external_url: params.externalUrl,
            published_at: params.publishedAt,
        });

        return await this.multimediaContentRepository.save(multimediaContent);
    }

    private async createMultimediaContentTranslations(
        multimediaContentId: string,
        translations: {
            [languageCode: string]: {
                [key: string]: string;
            };
        }
    ): Promise<void> {
        const multimediaContent = { id: multimediaContentId } as MultimediaContent;
        await this.translationFactory.createEntityWithTranslations(
            multimediaContent,
            EntityType.MULTIMEDIA_CONTENT,
            translations
        );
    }

    private async getMultimediaContentWithTranslations(
        multimediaContentId: string
    ): Promise<MultimediaContentDetails> {
        const multimediaContent = await this.getMultimediaContentById(multimediaContentId);
        const translations = await this.translationsService.getTranslationsByEntity(
            EntityType.MULTIMEDIA_CONTENT,
            multimediaContent.id
        );

        const multimediaContentDetails = MultimediaContentMapper.toMultimediaContentDetails(
            multimediaContent,
            translations
        );

        if (multimediaContentDetails.fileId) {
            try {
                const fileBuffer = await this.filesService.downloadFile(
                    multimediaContentDetails.fileId
                );
                const mimeType =
                    multimediaContentDetails.type === MultimediaType.IMAGE
                        ? "image/jpeg"
                        : "video/mp4";
                multimediaContentDetails.fileUrl = `data:${mimeType};base64,${fileBuffer.toString("base64")}`;
            } catch (error) {
                const msg = error instanceof Error ? error.message : String(error);

                this.logger.warn(
                    `Failed to load file for multimedia content ${multimediaContentId}: ${msg}`
                );
            }
        }

        return multimediaContentDetails;
    }

    private async getMultimediaContentById(id: string): Promise<MultimediaContent> {
        const multimediaContent = await this.multimediaContentRepository.findOne({
            where: { id },
        });

        if (!multimediaContent) {
            throw new NotFoundError("MultimediaContent", id);
        }

        return multimediaContent;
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
