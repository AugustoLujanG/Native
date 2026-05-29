import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
    DatabaseError,
    DomainError,
    ForbiddenError,
    NotFoundError,
    ValidationError,
} from "src/errors/domain.error";
import { buildSearchConditions, parseQuery } from "src/helpers/query-filter";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { In, IsNull, QueryFailedError, Repository } from "typeorm";
import { AdminRequestNotificationsService } from "../admin-request-notifications/admin-request-notifications.service";
import { FileCategory } from "../files/enums/file-category.enum";
import { FilesService } from "../files/files.service";
import { NotificationsService } from "../notifications/notifications.service";
import { ProfilesService } from "../profile/profile.service";
import {
    ApproveTeachingRequestDTO,
    CreateTeachingRequestDTO,
    NotifyTeachingRequestDTO,
    RejectTeachingRequestDTO,
} from "./dto/teaching-request.dto";
import { TeachingRequest } from "./entities/teaching-request.entity";
import { TeachingRequestStatus } from "./enums/teaching-request-status.enum";
import {
    TeachingRequestDetails,
    TeachingRequestListItem,
    TeachingRequestMapper,
} from "./mappers/teaching-request.mapper";

@Injectable()
export class TeachingRequestsService {
    private readonly logger = new Logger(TeachingRequestsService.name);

    constructor(
        @InjectRepository(TeachingRequest)
        private readonly teachingRequestRepository: Repository<TeachingRequest>,
        private readonly profilesService: ProfilesService,
        private readonly notificationsService: NotificationsService,
        private readonly filesService: FilesService,
        private readonly adminRequestNotificationsService: AdminRequestNotificationsService
    ) {}

    async create(
        dto: CreateTeachingRequestDTO,
        file?: Express.Multer.File,
        keycloakSub?: string | null
    ): Promise<TeachingRequestDetails> {
        try {
            const fileId = file
                ? await this.filesService.uploadFile(
                      file.buffer,
                      file.originalname,
                      file.mimetype,
                      FileCategory.TEACHING_REQUESTS
                  )
                : null;

            const profileId = keycloakSub
                ? await this.profilesService.findExistingProfileIdById(keycloakSub)
                : null;

            const row = await this.createTeachingRequest({
                ...dto,
                fileId,
                profileId,
            });

            await this.sendApplicationReceivedEmail(row);
            await this.adminRequestNotificationsService.notifyNewTeachingRequest(row);

            return TeachingRequestMapper.toTeachingRequestDetails(row);
        } catch (error) {
            return this.handleError(error, "Error creating teaching request");
        }
    }

    async getTeachingRequest(id: string): Promise<TeachingRequestDetails> {
        try {
            const row = await this.getTeachingRequestById(id);

            return TeachingRequestMapper.toTeachingRequestDetails(row);
        } catch (error) {
            return this.handleError(error, "Error getting teaching request");
        }
    }

    async getMyTeachingRequest(
        id: string,
        profileId: string,
        userEmail?: string | null
    ): Promise<TeachingRequestDetails> {
        try {
            const resolvedEmail =
                userEmail?.trim() ||
                (await this.profilesService.findProfileMailById(profileId)) ||
                null;

            const row = await this.getTeachingRequestById(id);

            this.assertOwnedByProfile(row, profileId, resolvedEmail);
            await this.linkAnonymousRequestToProfile(row, profileId, resolvedEmail);

            return TeachingRequestMapper.toTeachingRequestDetails(row);
        } catch (error) {
            return this.handleError(error, "Error getting my teaching request");
        }
    }

    async queryTeachingRequests(
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[TeachingRequestListItem[], number]> {
        try {
            const { q, pendingReview, ...rest } = filter as Record<string, any>;

            const queryParams = parseQuery(this.teachingRequestRepository, rest, pagination);

            let andFilters: Record<string, any> = { ...(queryParams.parsedFilters ?? {}) };

            const pending =
                pendingReview === true ||
                pendingReview === "true" ||
                pendingReview === 1 ||
                pendingReview === "1";

            if (pending) {
                andFilters = { ...andFilters, reviewed_by: IsNull() };
            }

            const needle = q?.toString().trim() ?? "";

            const searchConditions = buildSearchConditions({
                needle: needle || "",
                andFilters,
                searchFields: [
                    { field: "institution_name", type: "string" },
                    { field: "teacher_name", type: "string" },
                    { field: "email", type: "string" },
                ],
            });

            const baseWhere = needle ? searchConditions : andFilters;

            const isArrayWhere = Array.isArray(baseWhere);

            const rowsPromise = this.teachingRequestRepository.find({
                where: isArrayWhere ? baseWhere : baseWhere,
                skip: queryParams.skip,
                take: queryParams.take,
                order: queryParams.order || { created_at: "DESC" },
                relations: { reviewer: true },
            });

            const totalPromise = this.teachingRequestRepository.count({
                where: isArrayWhere ? baseWhere : baseWhere,
            });

            const [rows, total] = await Promise.all([rowsPromise, totalPromise]);

            return [rows.map(r => TeachingRequestMapper.toListItem(r)), total];
        } catch (error) {
            return this.handleError(error, "Error querying teaching requests");
        }
    }

    async queryMyTeachingRequests(
        profileId: string,
        userEmail: string | undefined | null,
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[TeachingRequestListItem[], number]> {
        try {
            const resolvedEmail =
                userEmail?.trim() ||
                (await this.profilesService.findProfileMailById(profileId)) ||
                null;

            const { q, pendingReview: _pendingReview, ...rest } = filter as Record<string, any>;

            const queryParams = parseQuery(this.teachingRequestRepository, rest, pagination);

            const sharedFilters: Record<string, any> = {
                ...(queryParams.parsedFilters ?? {}),
            };

            const needle = q?.toString().trim() ?? "";

            const baseWhere = this.buildMyTeachingRequestsWhere(
                profileId,
                resolvedEmail,
                sharedFilters,
                needle
            );

            const isArrayWhere = Array.isArray(baseWhere);

            const rowsPromise = this.teachingRequestRepository.find({
                where: isArrayWhere ? baseWhere : baseWhere,
                skip: queryParams.skip,
                take: queryParams.take,
                order: queryParams.order || { created_at: "DESC" },
                relations: { reviewer: true },
            });

            const totalPromise = this.teachingRequestRepository.count({
                where: isArrayWhere ? baseWhere : baseWhere,
            });

            const [rows, total] = await Promise.all([rowsPromise, totalPromise]);

            await this.linkAnonymousRequestsToProfile(rows, profileId, resolvedEmail);

            return [rows.map(r => TeachingRequestMapper.toListItem(r)), total];
        } catch (error) {
            return this.handleError(error, "Error querying my teaching requests");
        }
    }

    async downloadTeachingRequestFile(
        id: string
    ): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
        try {
            const row = await this.getTeachingRequestById(id);

            if (!row.file_id) {
                throw new NotFoundError("Teaching request attachment", id);
            }

            const [buffer, meta] = await Promise.all([
                this.filesService.downloadFile(row.file_id),
                this.filesService.getFileMetadataForDownload(row.file_id),
            ]);

            const safeName = row.teacher_name.replace(/[^\w.-]+/g, "_").slice(0, 80);

            return {
                buffer,
                filename: meta?.name ?? `teaching-request-${safeName || "doc"}-${id}`,
                contentType: meta?.mimeType ?? "application/octet-stream",
            };
        } catch (error) {
            return this.handleError(error, "Error downloading teaching request file");
        }
    }

    async downloadMyTeachingRequestFile(
        id: string,
        profileId: string,
        userEmail?: string | null
    ): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
        try {
            const resolvedEmail =
                userEmail?.trim() ||
                (await this.profilesService.findProfileMailById(profileId)) ||
                null;

            const row = await this.getTeachingRequestById(id);

            this.assertOwnedByProfile(row, profileId, resolvedEmail);
            await this.linkAnonymousRequestToProfile(row, profileId, resolvedEmail);

            if (!row.file_id) {
                throw new NotFoundError("Teaching request attachment", id);
            }

            const [buffer, meta] = await Promise.all([
                this.filesService.downloadFile(row.file_id),
                this.filesService.getFileMetadataForDownload(row.file_id),
            ]);

            const safeName = row.teacher_name.replace(/[^\w.-]+/g, "_").slice(0, 80);

            return {
                buffer,
                filename: meta?.name ?? `teaching-request-${safeName || "doc"}-${id}`,
                contentType: meta?.mimeType ?? "application/octet-stream",
            };
        } catch (error) {
            return this.handleError(error, "Error downloading my teaching request file");
        }
    }

    async approveTeachingRequest(
        id: string,
        adminId: string,
        dto: ApproveTeachingRequestDTO
    ): Promise<TeachingRequestDetails> {
        try {
            let updated: TeachingRequest;

            await this.teachingRequestRepository.manager.transaction(async manager => {
                const repo = manager.getRepository(TeachingRequest);

                const row = await repo.findOne({
                    where: { id },
                    lock: { mode: "pessimistic_write" },
                });

                if (!row) {
                    throw new NotFoundError("TeachingRequest", id);
                }

                await this.assertApplicationPendingForAction(row, "approve");

                row.status = TeachingRequestStatus.APPROVED;
                row.reviewed_by = adminId;
                row.reviewed_at = new Date();

                updated = await repo.save(row);
            });

            const withReviewer = await this.teachingRequestRepository.findOne({
                where: { id: updated!.id },
                relations: { reviewer: true },
            });

            await this.sendApprovalEmail(updated!, dto.message);

            return TeachingRequestMapper.toTeachingRequestDetails(withReviewer!);
        } catch (error) {
            return this.handleError(error, "Error approving teaching request");
        }
    }

    async rejectTeachingRequest(
        id: string,
        adminId: string,
        dto: RejectTeachingRequestDTO
    ): Promise<TeachingRequestDetails> {
        try {
            let updated: TeachingRequest;

            await this.teachingRequestRepository.manager.transaction(async manager => {
                const repo = manager.getRepository(TeachingRequest);

                const row = await repo.findOne({
                    where: { id },
                    lock: { mode: "pessimistic_write" },
                });

                if (!row) {
                    throw new NotFoundError("TeachingRequest", id);
                }

                await this.assertApplicationPendingForAction(row, "reject");

                row.status = TeachingRequestStatus.REJECTED;
                row.reviewed_by = adminId;
                row.reviewed_at = new Date();

                updated = await repo.save(row);
            });

            const withReviewer = await this.teachingRequestRepository.findOne({
                where: { id: updated!.id },
                relations: { reviewer: true },
            });

            await this.sendRejectionEmail(updated!, dto.message);

            return TeachingRequestMapper.toTeachingRequestDetails(withReviewer!);
        } catch (error) {
            return this.handleError(error, "Error rejecting teaching request");
        }
    }

    async notifyTeachingRequestByStatus(id: string, dto?: NotifyTeachingRequestDTO): Promise<void> {
        try {
            const row = await this.getTeachingRequestById(id);

            if (row.status === TeachingRequestStatus.PENDING) {
                throw new ValidationError(
                    "The request is still pending review. Status emails can only be resent after it has been approved or rejected."
                );
            }

            if (row.status === TeachingRequestStatus.APPROVED) {
                await this.sendApprovalEmail(row, dto?.message);
                return;
            }

            if (row.status === TeachingRequestStatus.REJECTED) {
                await this.sendRejectionEmail(row, dto?.message);
                return;
            }

            throw new ValidationError("Unsupported teaching request status for notification.");
        } catch (error) {
            return this.handleError(error, "Error sending notification to teaching request");
        }
    }

    private async createTeachingRequest(
        dto: CreateTeachingRequestDTO & {
            fileId?: string | null;
            profileId?: string | null;
        }
    ): Promise<TeachingRequest> {
        try {
            const row = this.teachingRequestRepository.create({
                institution_name: dto.institutionName,
                teacher_name: dto.teacherName,
                email: dto.email,
                phone: dto.phone,
                grade_level: dto.gradeLevel,
                number_of_students: dto.numberOfStudents ?? null,
                type_of_requesting: dto.typeOfRequesting,
                description: dto.description,
                file_id: dto.fileId ?? null,
                profile_id: dto.profileId ?? null,
                status: TeachingRequestStatus.PENDING,
            });

            return await this.teachingRequestRepository.save(row);
        } catch (error) {
            return this.handleError(error, "Error creating teaching request");
        }
    }

    private async getTeachingRequestById(id: string): Promise<TeachingRequest> {
        try {
            const row = await this.teachingRequestRepository.findOne({
                where: { id },
                relations: { reviewer: true },
            });

            if (!row) {
                throw new NotFoundError("TeachingRequest", id);
            }

            return row;
        } catch (error) {
            return this.handleError(error, "Error fetching teaching request");
        }
    }

    private buildMyTeachingRequestsWhere(
        profileId: string,
        userEmail: string | undefined | null,
        sharedFilters: Record<string, any>,
        needle: string
    ): Record<string, any> | Record<string, any>[] {
        try {
            const normalizedEmail = userEmail?.trim().toLowerCase() ?? null;

            const ownershipBases: Record<string, any>[] = [
                { ...sharedFilters, profile_id: profileId },
            ];

            if (normalizedEmail) {
                ownershipBases.push({
                    ...sharedFilters,
                    email: normalizedEmail,
                    profile_id: IsNull(),
                });
            }

            const searchFields = [
                { field: "institution_name", type: "string" as const },
                { field: "teacher_name", type: "string" as const },
                { field: "email", type: "string" as const },
            ];

            if (needle) {
                return ownershipBases.flatMap(andFilters =>
                    buildSearchConditions({
                        needle,
                        andFilters,
                        searchFields,
                    })
                );
            }

            return ownershipBases.length === 1 ? ownershipBases[0] : ownershipBases;
        } catch (error) {
            this.logger.warn(
                `Failed to build my teaching requests where condition: ${
                    error instanceof Error ? error.message : error
                }`
            );

            return { profile_id: profileId };
        }
    }

    private async linkAnonymousRequestsToProfile(
        rows: TeachingRequest[],
        profileId: string,
        userEmail?: string | null
    ): Promise<void> {
        try {
            const normalizedEmail = userEmail?.trim().toLowerCase();

            if (!normalizedEmail) {
                return;
            }

            const ids = rows
                .filter(
                    row => !row.profile_id && row.email.trim().toLowerCase() === normalizedEmail
                )
                .map(row => row.id);

            if (ids.length === 0) {
                return;
            }

            await this.teachingRequestRepository.update({ id: In(ids) }, { profile_id: profileId });
        } catch (error) {
            this.logger.warn(
                `Failed to link anonymous teaching requests to profile ${profileId}: ${
                    error instanceof Error ? error.message : error
                }`
            );
        }
    }

    private async linkAnonymousRequestToProfile(
        row: TeachingRequest,
        profileId: string,
        userEmail?: string | null
    ): Promise<void> {
        try {
            const normalizedEmail = userEmail?.trim().toLowerCase();

            if (!normalizedEmail || row.profile_id) {
                return;
            }

            if (row.email.trim().toLowerCase() !== normalizedEmail) {
                return;
            }

            row.profile_id = profileId;
            await this.teachingRequestRepository.save(row);
        } catch (error) {
            this.logger.warn(
                `Failed to link anonymous teaching request ${row.id} to profile ${profileId}: ${
                    error instanceof Error ? error.message : error
                }`
            );
        }
    }

    private assertOwnedByProfile(
        row: TeachingRequest,
        profileId: string,
        userEmail?: string | null
    ): void {
        if (row.profile_id === profileId) {
            return;
        }

        const normalizedEmail = userEmail?.trim().toLowerCase();

        if (
            !row.profile_id &&
            normalizedEmail &&
            row.email.trim().toLowerCase() === normalizedEmail
        ) {
            return;
        }

        throw new ForbiddenError("You do not have access to this teaching request");
    }

    private async resolveReviewerLabelForError(reviewerId: string | null): Promise<string> {
        try {
            if (!reviewerId) {
                return "another administrator";
            }

            const mail = await this.profilesService.findProfileMailById(reviewerId);

            return mail ?? `reviewer id ${reviewerId}`;
        } catch (error) {
            this.logger.warn(
                `Failed to resolve reviewer label for error message: ${error instanceof Error ? error.message : error}`
            );

            return "another administrator";
        }
    }

    private async assertApplicationPendingForAction(
        row: TeachingRequest,
        action: "approve" | "reject"
    ): Promise<void> {
        if (row.status === TeachingRequestStatus.PENDING) {
            return;
        }

        const who = await this.resolveReviewerLabelForError(row.reviewed_by);

        if (row.status === TeachingRequestStatus.APPROVED) {
            if (action === "approve") {
                throw new ValidationError(
                    `This teaching request has already been approved by ${who}.`
                );
            }

            throw new ValidationError(
                `This teaching request has already been approved by ${who} and cannot be rejected.`
            );
        }

        if (row.status === TeachingRequestStatus.REJECTED) {
            if (action === "reject") {
                throw new ValidationError(
                    `This teaching request has already been rejected by ${who}.`
                );
            }

            throw new ValidationError(
                `This teaching request has already been rejected by ${who} and cannot be approved.`
            );
        }
    }

    private async sendApplicationReceivedEmail(row: TeachingRequest): Promise<void> {
        try {
            const name = row.teacher_name.trim();

            const body =
                `Estimado/a ${name},\n\n` +
                `Hemos recibido correctamente su solicitud de recursos educativos para docentes. ` +
                `En este momento se encuentra registrada y a la espera de revisión por parte de nuestro equipo.\n\n` +
                `Le comunicaremos el resultado del proceso a la brevedad posible, utilizando esta misma dirección de correo electrónico.\n\n` +
                `Agradecemos su interés en nuestro programa educativo antártico.\n\n` +
                `Atentamente,\n` +
                `Equipo de Educación`;

            await this.notificationsService.sendEmail({
                to: row.email,
                subject: "Solicitud de docentes recibida",
                body,
            });
        } catch (error) {
            this.logger.warn(
                `Failed to send application received email for teaching request ${row.id}: ${
                    error instanceof Error ? error.message : error
                }`
            );
        }
    }

    private async sendApprovalEmail(row: TeachingRequest, message?: string): Promise<void> {
        try {
            const name = row.teacher_name.trim();

            let body =
                `Estimado/a ${name},\n\n` +
                `Nos complace informarle que su solicitud de recursos educativos ha sido aprobada.\n\n`;

            if (message?.trim()) {
                body += `Mensaje adicional del equipo:\n${message.trim()}\n\n`;
            }

            body +=
                `En los próximos días nos pondremos en contacto con usted para coordinar los siguientes pasos.\n\n` +
                `Atentamente,\n` +
                `Equipo de Educación`;

            await this.notificationsService.sendEmail({
                to: row.email,
                subject: "Solicitud de docentes aprobada",
                body,
            });
        } catch (error) {
            this.logger.warn(
                `Failed to send approval email for teaching request ${row.id}: ${
                    error instanceof Error ? error.message : error
                }`
            );
        }
    }

    private async sendRejectionEmail(row: TeachingRequest, message?: string): Promise<void> {
        try {
            const name = row.teacher_name.trim();

            let body =
                `Estimado/a ${name},\n\n` +
                `Lamentamos informarle que, en esta oportunidad, su solicitud de recursos educativos no ha sido aprobada.\n\n`;

            if (message?.trim()) {
                body += `Comentarios del equipo:\n${message.trim()}\n\n`;
            }

            body +=
                `Agradecemos sinceramente su interés y el tiempo dedicado a completar la solicitud.\n\n` +
                `Atentamente,\n` +
                `Equipo de Educación`;

            await this.notificationsService.sendEmail({
                to: row.email,
                subject: "Resolución de su solicitud de docentes",
                body,
            });
        } catch (error) {
            this.logger.warn(
                `Failed to send rejection email for teaching request ${row.id}: ${
                    error instanceof Error ? error.message : error
                }`
            );
        }
    }

    private handleError(error: any, message: string): never {
        if (error instanceof QueryFailedError) {
            throw new DatabaseError(`${message}: ${error.message}`);
        }

        if (error instanceof DomainError) {
            throw error;
        }

        throw new DatabaseError(`${message}: ${error?.message ?? error}`);
    }
}
