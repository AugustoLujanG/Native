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
    ApproveVolunteerDTO,
    CreateVolunteerDTO,
    NotifyVolunteerDTO,
    RejectVolunteerDTO,
} from "./dto/volunteer.dto";
import { Volunteer } from "./entities/volunteer.entity";
import { VolunteerStatus } from "./enums/volunteer-status.enum";
import {
    VolunteerApplicationListItem,
    VolunteerDetails,
    VolunteerMapper,
} from "./mappers/volunteer.mapper";

@Injectable()
export class VolunteersService {
    private readonly logger = new Logger(VolunteersService.name);

    constructor(
        @InjectRepository(Volunteer)
        private readonly volunteerRepository: Repository<Volunteer>,
        private readonly profilesService: ProfilesService,
        private readonly notificationsService: NotificationsService,
        private readonly filesService: FilesService,
        private readonly adminRequestNotificationsService: AdminRequestNotificationsService
    ) {}

    async create(
        createVolunteerDTO: CreateVolunteerDTO,
        file?: Express.Multer.File,
        keycloakSub?: string | null
    ): Promise<VolunteerDetails> {
        try {
            const fileId = file
                ? await this.filesService.uploadFile(
                      file.buffer,
                      file.originalname,
                      file.mimetype,
                      FileCategory.VOLUNTEERS
                  )
                : null;

            const profileId = keycloakSub
                ? await this.profilesService.findExistingProfileIdById(keycloakSub)
                : null;

            const volunteer = await this.createVolunteer({
                ...createVolunteerDTO,
                fileId,
                profileId,
            });

            await this.sendApplicationReceivedEmail(volunteer);
            await this.adminRequestNotificationsService.notifyNewVolunteerApplication(volunteer);

            return VolunteerMapper.toVolunteerDetails(volunteer);
        } catch (error) {
            return this.handleError(error, "Error creating volunteer");
        }
    }

    async getVolunteer(id: string): Promise<VolunteerDetails> {
        try {
            const volunteer = await this.getVolunteerById(id);

            return VolunteerMapper.toVolunteerDetails(volunteer);
        } catch (error) {
            return this.handleError(error, "Error getting volunteer");
        }
    }

    async getMyVolunteerApplication(
        id: string,
        profileId: string,
        userEmail?: string | null
    ): Promise<VolunteerDetails> {
        try {
            const resolvedEmail =
                userEmail?.trim() ||
                (await this.profilesService.findProfileMailById(profileId)) ||
                null;

            const volunteer = await this.getVolunteerById(id);

            this.assertVolunteerOwnedByProfile(volunteer, profileId, resolvedEmail);

            await this.linkAnonymousVolunteerToProfile(volunteer, profileId, resolvedEmail);

            return VolunteerMapper.toVolunteerDetails(volunteer);
        } catch (error) {
            return this.handleError(error, "Error getting my volunteer application");
        }
    }

    async downloadVolunteerApplicationFile(
        id: string
    ): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
        try {
            const volunteer = await this.getVolunteerById(id);

            if (!volunteer.file_id) {
                throw new NotFoundError("Volunteer attachment", id);
            }

            const [buffer, meta] = await Promise.all([
                this.filesService.downloadFile(volunteer.file_id),

                this.filesService.getFileMetadataForDownload(volunteer.file_id),
            ]);

            const safeLastname = volunteer.lastname.replace(/[^\w.-]+/g, "_").slice(0, 80);

            const fallbackName = `volunteer-attachment-${safeLastname || "applicant"}-${id}`;

            return {
                buffer,
                filename: meta?.name ?? fallbackName,
                contentType: meta?.mimeType ?? "application/octet-stream",
            };
        } catch (error) {
            return this.handleError(error, "Error downloading volunteer file");
        }
    }

    async downloadMyVolunteerApplicationFile(
        id: string,
        profileId: string,
        userEmail?: string | null
    ): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
        try {
            const resolvedEmail =
                userEmail?.trim() ||
                (await this.profilesService.findProfileMailById(profileId)) ||
                null;

            const volunteer = await this.getVolunteerById(id);

            this.assertVolunteerOwnedByProfile(volunteer, profileId, resolvedEmail);

            await this.linkAnonymousVolunteerToProfile(volunteer, profileId, resolvedEmail);

            if (!volunteer.file_id) {
                throw new NotFoundError("Volunteer attachment", id);
            }

            const [buffer, meta] = await Promise.all([
                this.filesService.downloadFile(volunteer.file_id),

                this.filesService.getFileMetadataForDownload(volunteer.file_id),
            ]);

            const safeLastname = volunteer.lastname.replace(/[^\w.-]+/g, "_").slice(0, 80);

            const fallbackName = `volunteer-attachment-${safeLastname || "applicant"}-${id}`;

            return {
                buffer,
                filename: meta?.name ?? fallbackName,
                contentType: meta?.mimeType ?? "application/octet-stream",
            };
        } catch (error) {
            return this.handleError(error, "Error downloading my volunteer file");
        }
    }

    async queryVolunteers(
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[VolunteerApplicationListItem[], number]> {
        try {
            const { q, pendingReview, ...rest } = filter as Record<string, any>;

            const queryParams = parseQuery(this.volunteerRepository, rest, pagination);

            let andFilters: Record<string, any> = { ...(queryParams.parsedFilters ?? {}) };

            const pending =
                pendingReview === true ||
                pendingReview === "true" ||
                pendingReview === 1 ||
                pendingReview === "1";

            if (pending) {
                andFilters = { ...andFilters, reviewed_by: IsNull() };
            }

            const needle = q?.toString().trim();

            const searchConditions = buildSearchConditions({
                needle: needle || "",
                andFilters,
                searchFields: [
                    { field: "name", type: "string" },
                    { field: "lastname", type: "string" },
                    { field: "email", type: "string" },
                ],
            });

            const baseWhere = needle ? searchConditions : andFilters;

            const isArrayWhere = Array.isArray(baseWhere);

            const rowsPromise = this.volunteerRepository.find({
                where: isArrayWhere ? baseWhere : baseWhere,
                skip: queryParams.skip,
                take: queryParams.take,
                order: queryParams.order || { created_at: "DESC" },
                relations: { reviewer: true },
            });

            const totalPromise = this.volunteerRepository.count({
                where: isArrayWhere ? baseWhere : baseWhere,
            });

            const [rows, total] = await Promise.all([rowsPromise, totalPromise]);

            const details = rows.map(volunteer => VolunteerMapper.toListItem(volunteer));

            return [details, total];
        } catch (error) {
            return this.handleError(error, "Error querying volunteers");
        }
    }

    async queryMyVolunteerApplications(
        profileId: string,
        userEmail: string | undefined | null,
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[VolunteerApplicationListItem[], number]> {
        try {
            const resolvedEmail =
                userEmail?.trim() ||
                (await this.profilesService.findProfileMailById(profileId)) ||
                null;

            /** `pendingReview` is admin-only; strip if the client reuses the same query shape. */
            const { q, pendingReview: _pendingReview, ...rest } = filter as Record<string, any>;

            const queryParams = parseQuery(this.volunteerRepository, rest, pagination);

            const sharedFilters: Record<string, any> = {
                ...(queryParams.parsedFilters ?? {}),
            };

            const needle = q?.toString().trim() ?? "";

            const baseWhere = this.buildMyVolunteerApplicationsWhere(
                profileId,
                resolvedEmail,
                sharedFilters,
                needle
            );

            const isArrayWhere = Array.isArray(baseWhere);

            const rowsPromise = this.volunteerRepository.find({
                where: isArrayWhere ? baseWhere : baseWhere,
                skip: queryParams.skip,
                take: queryParams.take,
                order: queryParams.order || { created_at: "DESC" },
                relations: { reviewer: true },
            });

            const totalPromise = this.volunteerRepository.count({
                where: isArrayWhere ? baseWhere : baseWhere,
            });

            const [rows, total] = await Promise.all([rowsPromise, totalPromise]);

            await this.linkAnonymousVolunteersToProfile(rows, profileId, resolvedEmail);

            const details = rows.map(volunteer => VolunteerMapper.toListItem(volunteer));

            return [details, total];
        } catch (error) {
            return this.handleError(error, "Error querying my volunteer applications");
        }
    }

    async approveVolunteer(
        id: string,
        adminId: string,
        approveVolunteerDTO: ApproveVolunteerDTO
    ): Promise<VolunteerDetails> {
        try {
            let updatedVolunteer: Volunteer;

            await this.volunteerRepository.manager.transaction(async manager => {
                const repo = manager.getRepository(Volunteer);

                const volunteer = await repo.findOne({
                    where: { id },
                    lock: { mode: "pessimistic_write" },
                });

                if (!volunteer) {
                    throw new NotFoundError("Volunteer", id);
                }

                await this.assertApplicationPendingForAction(volunteer, "approve");

                volunteer.status = VolunteerStatus.APPROVED;
                volunteer.reviewed_by = adminId;
                volunteer.reviewed_at = new Date();

                updatedVolunteer = await repo.save(volunteer);
            });

            const withReviewer = await this.volunteerRepository.findOne({
                where: { id: updatedVolunteer!.id },
                relations: { reviewer: true },
            });

            await this.sendApprovalEmail(updatedVolunteer!, approveVolunteerDTO.message);

            return VolunteerMapper.toVolunteerDetails(withReviewer!);
        } catch (error) {
            return this.handleError(error, "Error approving volunteer");
        }
    }

    async rejectVolunteer(
        id: string,
        adminId: string,
        rejectVolunteerDTO: RejectVolunteerDTO
    ): Promise<VolunteerDetails> {
        try {
            let updatedVolunteer: Volunteer;

            await this.volunteerRepository.manager.transaction(async manager => {
                const repo = manager.getRepository(Volunteer);

                const volunteer = await repo.findOne({
                    where: { id },
                    lock: { mode: "pessimistic_write" },
                });

                if (!volunteer) {
                    throw new NotFoundError("Volunteer", id);
                }

                await this.assertApplicationPendingForAction(volunteer, "reject");

                volunteer.status = VolunteerStatus.REJECTED;
                volunteer.reviewed_by = adminId;
                volunteer.reviewed_at = new Date();

                updatedVolunteer = await repo.save(volunteer);
            });

            const withReviewer = await this.volunteerRepository.findOne({
                where: { id: updatedVolunteer!.id },
                relations: { reviewer: true },
            });

            await this.sendRejectionEmail(updatedVolunteer!, rejectVolunteerDTO.message);

            return VolunteerMapper.toVolunteerDetails(withReviewer!);
        } catch (error) {
            return this.handleError(error, "Error rejecting volunteer");
        }
    }

    async notifyVolunteerByStatus(id: string, dto?: NotifyVolunteerDTO): Promise<void> {
        try {
            const volunteer = await this.getVolunteerById(id);

            if (volunteer.status === VolunteerStatus.PENDING) {
                throw new ValidationError(
                    "The application is still pending review. Status emails can only be resent after it has been approved or rejected."
                );
            }

            if (volunteer.status === VolunteerStatus.APPROVED) {
                await this.sendApprovalEmail(volunteer, dto?.message);
                return;
            }

            if (volunteer.status === VolunteerStatus.REJECTED) {
                await this.sendRejectionEmail(volunteer, dto?.message);
                return;
            }

            throw new ValidationError("Unsupported volunteer application status for notification.");
        } catch (error) {
            return this.handleError(error, "Error sending notification to volunteer");
        }
    }

    private async createVolunteer(
        createVolunteerDTO: CreateVolunteerDTO & {
            fileId?: string | null;
            profileId?: string | null;
        }
    ): Promise<Volunteer> {
        const volunteer = this.volunteerRepository.create({
            description: createVolunteerDTO.description,
            email: createVolunteerDTO.email,
            file_id: createVolunteerDTO.fileId || null,
            lastname: createVolunteerDTO.lastname,
            name: createVolunteerDTO.name,
            phone: createVolunteerDTO.phone,
            profile_id: createVolunteerDTO.profileId ?? null,
            status: VolunteerStatus.PENDING,
        });

        return await this.volunteerRepository.save(volunteer);
    }

    private async getVolunteerById(id: string): Promise<Volunteer> {
        const volunteer = await this.volunteerRepository.findOne({
            where: { id },
            relations: { reviewer: true },
        });

        if (!volunteer) {
            throw new NotFoundError("Volunteer", id);
        }

        return volunteer;
    }

    private buildMyVolunteerApplicationsWhere(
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
                { field: "name", type: "string" as const },
                { field: "lastname", type: "string" as const },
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
            this.logger.error("Error building where clause for my volunteer applications query", {
                error: error instanceof Error ? error.stack : error,
                profileId,
                userEmail,
                sharedFilters,
                needle,
            });

            throw new Error("Error building query conditions");
        }
    }

    private async linkAnonymousVolunteersToProfile(
        rows: Volunteer[],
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

            await this.volunteerRepository.update({ id: In(ids) }, { profile_id: profileId });
        } catch (error) {
            this.logger.error("Error linking anonymous volunteers to profile", {
                error: error instanceof Error ? error.stack : error,
                profileId,
                userEmail,
                affectedVolunteerIds: rows.map(r => r.id),
            });

            throw new Error("Error linking volunteer applications to profile");
        }
    }

    private async linkAnonymousVolunteerToProfile(
        volunteer: Volunteer,
        profileId: string,
        userEmail?: string | null
    ): Promise<void> {
        try {
            const normalizedEmail = userEmail?.trim().toLowerCase();

            if (!normalizedEmail || volunteer.profile_id) {
                return;
            }

            if (volunteer.email.trim().toLowerCase() !== normalizedEmail) {
                return;
            }

            volunteer.profile_id = profileId;

            await this.volunteerRepository.save(volunteer);
        } catch (error) {
            this.logger.error("Error linking anonymous volunteer to profile", {
                error: error instanceof Error ? error.stack : error,
                profileId,
                userEmail,
                volunteerId: volunteer.id,
            });

            throw new Error("Error linking volunteer application to profile");
        }
    }

    private assertVolunteerOwnedByProfile(
        volunteer: Volunteer,
        profileId: string,
        userEmail?: string | null
    ): void {
        if (volunteer.profile_id === profileId) {
            return;
        }

        const normalizedEmail = userEmail?.trim().toLowerCase();

        if (
            !volunteer.profile_id &&
            normalizedEmail &&
            volunteer.email.trim().toLowerCase() === normalizedEmail
        ) {
            return;
        }

        throw new ForbiddenError("You do not have access to this volunteer application");
    }

    private async resolveReviewerLabelForError(reviewerId: string | null): Promise<string> {
        if (!reviewerId) {
            return "another administrator";
        }

        const mail = await this.profilesService.findProfileMailById(reviewerId);

        return mail ?? `reviewer id ${reviewerId}`;
    }

    private async assertApplicationPendingForAction(
        volunteer: Volunteer,
        action: "approve" | "reject"
    ): Promise<void> {
        if (volunteer.status === VolunteerStatus.PENDING) {
            return;
        }

        const who = await this.resolveReviewerLabelForError(volunteer.reviewed_by);

        if (volunteer.status === VolunteerStatus.APPROVED) {
            if (action === "approve") {
                throw new ValidationError(
                    `This volunteer application has already been approved by ${who}.`
                );
            }

            throw new ValidationError(
                `This volunteer application has already been approved by ${who} and cannot be rejected.`
            );
        }

        if (volunteer.status === VolunteerStatus.REJECTED) {
            if (action === "reject") {
                throw new ValidationError(
                    `This volunteer application has already been rejected by ${who}.`
                );
            }

            throw new ValidationError(
                `This volunteer application has already been rejected by ${who} and cannot be approved.`
            );
        }
    }

    private async sendApplicationReceivedEmail(volunteer: Volunteer): Promise<void> {
        const fullName = `${volunteer.name} ${volunteer.lastname}`.trim();

        const body =
            `Estimado/a ${fullName},\n\n` +
            `Hemos recibido correctamente su solicitud de voluntariado. ` +
            `En este momento se encuentra registrada y a la espera de revisión por parte de nuestro equipo.\n\n` +
            `Le comunicaremos el resultado del proceso a la brevedad posible, utilizando esta misma dirección de correo electrónico.\n\n` +
            `Agradecemos su interés en colaborar con la institución.\n\n` +
            `Atentamente,\n` +
            `Equipo de Voluntariado`;

        await this.notificationsService.sendEmail({
            to: volunteer.email,
            subject: "Solicitud de voluntariado recibida",
            body,
        });
    }

    private async sendApprovalEmail(volunteer: Volunteer, message?: string): Promise<void> {
        const fullName = `${volunteer.name} ${volunteer.lastname}`.trim();

        let body =
            `Estimado/a ${fullName},\n\n` +
            `Nos complace informarle que su solicitud de voluntariado ha sido aprobada.\n\n`;

        if (message?.trim()) {
            body += `Mensaje adicional del equipo:\n${message.trim()}\n\n`;
        }

        body +=
            `En los próximos días nos pondremos en contacto con usted para coordinar los siguientes pasos.\n\n` +
            `Atentamente,\n` +
            `Equipo de Voluntariado`;

        await this.notificationsService.sendEmail({
            to: volunteer.email,
            subject: "Solicitud de voluntariado aprobada",
            body,
        });
    }

    private async sendRejectionEmail(volunteer: Volunteer, message?: string): Promise<void> {
        const fullName = `${volunteer.name} ${volunteer.lastname}`.trim();

        let body =
            `Estimado/a ${fullName},\n\n` +
            `Lamentamos informarle que, en esta oportunidad, su solicitud de voluntariado no ha sido aprobada.\n\n`;

        if (message?.trim()) {
            body += `Comentarios del equipo:\n${message.trim()}\n\n`;
        }

        body +=
            `Agradecemos sinceramente su interés y el tiempo dedicado a completar la solicitud. ` +
            `Le deseamos mucho éxito en sus futuros proyectos.\n\n` +
            `Atentamente,\n` +
            `Equipo de Voluntariado`;

        await this.notificationsService.sendEmail({
            to: volunteer.email,
            subject: "Resolución de su solicitud de voluntariado",
            body,
        });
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
