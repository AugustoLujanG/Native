import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
    AuthenticationError,
    DatabaseError,
    DomainError,
    DuplicateEntityError,
    ForbiddenError,
    NotFoundError,
    ValidationError,
} from "src/errors/domain.error";
import { escapeLike, parseQuery } from "src/helpers/query-filter";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { ILike, Not, QueryFailedError, Repository } from "typeorm";
import { FileCategory } from "../files/enums/file-category.enum";
import { FilesService } from "../files/files.service";
import { UserGroup } from "../keycloak/enums/groups.enum";
import { KeycloakService } from "../keycloak/keycloak.service";
import { NotificationsService } from "../notifications/notifications.service";
import {
    ChangePasswordDTO,
    CreateProfileDTO,
    ForgotPasswordDTO,
    UpdateProfileDTO,
} from "./dto/profile.dto";
import { Profile } from "./entities/profile.entity";
import { ProfileStatus } from "./enums/profile.enum";
import { ProfileDetails, ProfileMapper } from "./mappers/profile.mapper";

function getCaughtErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

@Injectable()
export class ProfilesService {
    private readonly logger = new Logger(ProfilesService.name);

    constructor(
        private readonly keycloakService: KeycloakService,
        private readonly filesService: FilesService,
        private readonly notificationsService: NotificationsService,

        @InjectRepository(Profile)
        private readonly profileRepository: Repository<Profile>
    ) {}

    private handleError(error: unknown, message: string): never {
        if (error instanceof QueryFailedError) {
            throw new DatabaseError(`${message}: ${getCaughtErrorMessage(error)}`);
        }

        if (error instanceof DomainError) {
            throw error;
        }

        throw new Error(getCaughtErrorMessage(error));
    }

    /** Domain errors pass through; anything else becomes Error(`${prefix}: …`). */
    private handleDomainOrExternalError(error: unknown, prefix: string): never {
        if (error instanceof DomainError) {
            throw error;
        }

        throw new Error(`${prefix}: ${getCaughtErrorMessage(error)}`);
    }

    async create(createProfileDTO: CreateProfileDTO): Promise<Profile> {
        try {
            await this.validateEmailNotExists(createProfileDTO.mail);

            const keycloakUserId = await this.createKeycloakUser(createProfileDTO);

            return await this.createProfile(createProfileDTO, keycloakUserId);
        } catch (error) {
            return this.handleError(error, "Error creating profile");
        }
    }

    // async createAdminProfile(createAdminDTO: CreateAdminDTO): Promise<Profile> {
    //     try {
    //         await this.validateEmailNotExists(createAdminDTO.mail);

    //         const keycloakUserId = await this.createKeycloakUser(createAdminDTO, UserGroup.ADMIN);

    //         const profile = await this.createProfile(createAdminDTO, keycloakUserId);

    //         await this.keycloakService.enableUserAndSendVerificationEmail(profile.id);

    //         await this.updateProfile(profile, { status: ProfileStatus.ACTIVE });

    //         return profile;
    //     } catch (error) {
    //         return this.handleError(error, "Error creating profile");
    //     }
    // }

    private async validateEmailNotExists(email: string): Promise<void> {
        try {
            const existingProfile = await this.profileRepository.findOne({
                where: { mail: email },
            });

            if (existingProfile) {
                throw new DuplicateEntityError("Profile", email);
            }
        } catch (error) {
            return this.handleError(error, "Error validating email");
        }
    }

    private async createKeycloakUser(
        createProfileDTO: CreateProfileDTO,
        // CreateAdminDTO | CreateProfileDTO,
        groupName?: UserGroup
    ): Promise<string> {
        try {
            const keycloakUserCreationDTO = {
                mail: createProfileDTO.mail,
                first_name: createProfileDTO.firstName,
                last_name: createProfileDTO.lastName,
            };

            return await this.keycloakService.createUser(keycloakUserCreationDTO, groupName);
        } catch (error) {
            return this.handleError(error, "Error creating Keycloak user");
        }
    }

    private async createProfile(
        createProfileDTO: CreateProfileDTO,
        // CreateAdminDTO | CreateProfileDTO,
        keycloakUserId: string
    ): Promise<Profile> {
        try {
            const profileCreationDTO: Partial<Profile> = {
                id: keycloakUserId,
                first_name: createProfileDTO.firstName,
                last_name: createProfileDTO.lastName,
                mail: createProfileDTO.mail,
                tax_identity_number: createProfileDTO.taxIdentityNumber,
                tax_identity_type: createProfileDTO.taxIdentityType,
                status: ProfileStatus.PRELOAD,
                role: UserGroup.USER,
            };

            const profile = this.profileRepository.create(profileCreationDTO);

            return await this.profileRepository.save(profile);
        } catch (error) {
            await this.keycloakService.deleteUser(keycloakUserId);

            return this.handleError(error, "Error creating profile");
        }
    }

    async getProfile(filter: object): Promise<ProfileDetails> {
        try {
            if (!filter.hasOwnProperty("mail")) {
                throw new ValidationError("Mail is required");
            }

            const queryParams = parseQuery(this.profileRepository, filter);

            const profile = await this.profileRepository.findOne({
                where: queryParams.parsedFilters,
            });

            if (!profile) {
                throw new NotFoundError("Profile");
            }

            return ProfileMapper.toProfileDetails(profile);
        } catch (error) {
            return this.handleError(error, "Error getting profile");
        }
    }

    /** Resolves an admin profile by email (case-insensitive). */
    async findAdminProfileByMail(mail: string) {
        try {
            const normalized = mail.trim().toLowerCase();
            const profile = await this.profileRepository
                .createQueryBuilder("profile")
                .where("LOWER(profile.mail) = :mail", { mail: normalized })
                .getOne();

            if (!profile) {
                throw new NotFoundError("Profile", normalized);
            }

            if (profile.role !== UserGroup.ADMIN) {
                throw new ValidationError(
                    "Only users with the Admin role can receive new-request notifications"
                );
            }

            return profile;
        } catch (error) {
            return this.handleError(error, "Error looking up admin profile by mail");
        }
    }

    /** Returns profile mail when the row exists; otherwise null. */
    async findProfileMailById(id: string): Promise<string | null> {
        try {
            const profile = await this.profileRepository.findOne({
                where: { id },
                select: { mail: true },
            });

            return profile?.mail ?? null;
        } catch (error) {
            return this.handleError(error, "Error looking up profile mail");
        }
    }

    /** Returns the id when a profile row exists (e.g. Keycloak `sub`); otherwise null. */
    async findExistingProfileIdById(id: string): Promise<string | null> {
        try {
            const profile = await this.profileRepository.findOne({
                where: { id },
                select: { id: true },
            });

            return profile?.id ?? null;
        } catch (error) {
            return this.handleError(error, "Error looking up profile by id");
        }
    }

    async getProfileById(id: string): Promise<Profile> {
        try {
            const profile = await this.profileRepository.findOne({
                where: { id },
            });

            if (!profile) {
                throw new NotFoundError("Profile", id);
            }

            return profile;
        } catch (error) {
            return this.handleError(error, "Error getting profile by id");
        }
    }

    async updateProfile(
        profile: Partial<Profile>,
        updateProfileDTO: UpdateProfileDTO
    ): Promise<ProfileDetails> {
        try {
            const entityData: Partial<Profile> = updateProfileDTO
                ? UpdateProfileDTO.toEntity(updateProfileDTO)
                : {};

            const syncKeycloak = updateProfileDTO?.firstName || updateProfileDTO?.lastName;

            Object.assign(profile, entityData);

            const profileUpdated = await this.profileRepository.save(profile);

            if (syncKeycloak && profileUpdated.id) {
                await this.keycloakService.updateUser(profileUpdated.id, {
                    firstName: profileUpdated.first_name,
                    lastName: profileUpdated.last_name,
                });
            }

            return ProfileMapper.toProfileDetails(profileUpdated);
        } catch (error) {
            return this.handleError(error, "Error updating profile");
        }
    }

    async getMyProfile(userId: string): Promise<ProfileDetails> {
        try {
            const profile = await this.getProfileById(userId);

            return ProfileMapper.toProfileDetails(profile);
        } catch (error) {
            return this.handleError(error, "Error getting my profile");
        }
    }

    async forgotPassword(dto: ForgotPasswordDTO): Promise<void> {
        try {
            const normalized = dto.mail.trim().toLowerCase();
            const profile = await this.profileRepository.findOne({
                where: { mail: normalized },
            });

            if (!profile || profile.status === ProfileStatus.INACTIVE) {
                return;
            }

            const keycloakUserId = await this.keycloakService.findUserIdByEmail(normalized);

            if (!keycloakUserId) {
                return;
            }

            await this.keycloakService.sendPasswordResetEmail(keycloakUserId);
        } catch (error) {
            return this.handleError(error, "Error processing forgot password");
        }
    }

    async changePassword(userId: string, dto: ChangePasswordDTO): Promise<void> {
        try {
            const profile = await this.getProfileById(userId);

            if (profile.status === ProfileStatus.INACTIVE) {
                throw new ValidationError("Account is inactive");
            }

            const valid = await this.keycloakService.verifyUserPassword(
                profile.mail,
                dto.currentPassword
            );

            if (!valid) {
                throw new AuthenticationError("Current password is incorrect");
            }

            if (dto.currentPassword === dto.newPassword) {
                throw new ValidationError("New password must be different from current password");
            }

            await this.keycloakService.resetPassword(userId, dto.newPassword, false);
            await this.sendPasswordChangedEmail(profile);

            try {
                await this.keycloakService.logoutUserSessions(userId);
            } catch (error) {
                this.logger.warn(
                    `Keycloak session logout failed after password change for ${userId}: ${getCaughtErrorMessage(error)}`
                );
            }
        } catch (error) {
            return this.handleError(error, "Error changing password");
        }
    }

    private async sendPasswordChangedEmail(profile: Profile): Promise<void> {
        const fullName =
            `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() || profile.mail;
        const frontendUrl = process.env.FRONTEND_URL?.replace(/\/$/, "") ?? "";
        const loginHint = frontendUrl
            ? `Puede iniciar sesión nuevamente en: ${frontendUrl}\n\n`
            : "";

        const body =
            `Estimado/a ${fullName},\n\n` +
            `Le confirmamos que la contraseña de su cuenta (${profile.mail}) ha sido actualizada correctamente.\n\n` +
            `Por seguridad, todas las sesiones activas han sido cerradas. Deberá iniciar sesión con su nueva contraseña.\n\n` +
            loginHint +
            `Si usted no realizó este cambio, contacte de inmediato con nuestro equipo de soporte.\n\n` +
            `Atentamente,\n` +
            `Equipo de Native Antarcticans`;

        try {
            await this.notificationsService.sendEmail({
                to: profile.mail,
                subject: "Contraseña actualizada",
                body,
            });
            this.logger.log(`Password changed notification sent to ${profile.mail}`);
        } catch (error) {
            this.logger.error(
                `Password changed notification email failed for ${profile.mail}: ${getCaughtErrorMessage(error)}`
            );
        }
    }

    async uploadAvatar(userId: string, file: Express.Multer.File): Promise<ProfileDetails> {
        try {
            if (!file?.buffer) {
                throw new ValidationError("Avatar file is required");
            }

            const profile = await this.getProfileById(userId);

            const fileId = await this.filesService.uploadFile(
                file.buffer,
                file.originalname,
                file.mimetype,
                FileCategory.AVATARS
            );

            profile.avatar_file_id = fileId;
            const saved = await this.profileRepository.save(profile);

            return ProfileMapper.toProfileDetails(saved);
        } catch (error) {
            return this.handleError(error, "Error uploading avatar");
        }
    }

    async downloadAvatar(
        userId: string
    ): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
        try {
            const profile = await this.getProfileById(userId);

            if (!profile.avatar_file_id) {
                throw new NotFoundError("Avatar");
            }

            const [buffer, meta] = await Promise.all([
                this.filesService.downloadFile(profile.avatar_file_id),
                this.filesService.getFileMetadataForDownload(profile.avatar_file_id),
            ]);

            return {
                buffer,
                filename: meta?.name ?? "avatar",
                contentType: meta?.mimeType ?? "image/jpeg",
            };
        } catch (error) {
            return this.handleError(error, "Error downloading avatar");
        }
    }

    async deleteProfile(id: string): Promise<void> {
        try {
            const profile = await this.profileRepository.findOne({
                where: { id },
            });

            await this.updateProfile(profile, { status: ProfileStatus.INACTIVE });

            await this.keycloakService.disableUser(id);
        } catch (error) {
            return this.handleError(error, "Error deleting profile");
        }
    }

    async validateProfileOwnership(user: any, profileId: string): Promise<void> {
        try {
            if (user.realm_access?.roles?.includes("admin")) {
                return;
            }

            if (profileId !== user.sub) {
                throw new ForbiddenError(
                    `User ${user.sub} does not have access to profile ${profileId}`
                );
            }
        } catch (error) {
            return this.handleDomainOrExternalError(
                error,
                "Internal server error occurred while validating profile ownership"
            );
        }
    }

    async updateUserRole(emails: string[], newRole: UserGroup): Promise<void> {
        try {
            const profiles = await this.profileRepository.find({
                where: emails.map(email => ({ mail: email })),
            });

            if (profiles.length === 0) {
                throw new NotFoundError("Profiles");
            }

            const notFoundEmails = emails.filter(
                email => !profiles.some(profile => profile.mail === email)
            );

            if (notFoundEmails.length > 0) {
                throw new NotFoundError(`Profiles with emails: ${notFoundEmails.join(", ")}`);
            }

            // Update role in Keycloak and database for each user
            for (const profile of profiles) {
                await this.keycloakService.changeUserGroup(profile.id, newRole);
                profile.role = newRole;
                await this.profileRepository.save(profile);
            }
        } catch (error) {
            return this.handleError(error, "Error updating user roles");
        }
    }

    async queryProfiles(
        user: any,
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[ProfileDetails[], number]> {
        try {
            const roles: string[] = user?.realm_access?.roles ?? [];

            const canViewAll = roles.includes("profiles-list-all");

            const scopedFilter = canViewAll ? { ...filter } : { ...filter };

            const { q, ...rest } = scopedFilter as Record<string, any>;

            const queryParams = parseQuery(this.profileRepository, rest, pagination);

            const andFilters = queryParams.parsedFilters ?? {};

            const needle = q?.toString().trim();

            const baseWhere = needle
                ? [
                      { ...andFilters, mail: ILike(`%${escapeLike(needle)}%`) },
                      { ...andFilters, first_name: ILike(`%${escapeLike(needle)}%`) },
                      { ...andFilters, last_name: ILike(`%${escapeLike(needle)}%`) },
                      { ...andFilters, tax_identity_number: ILike(`%${escapeLike(needle)}%`) },
                  ]
                : andFilters;

            const isArrayWhere = Array.isArray(baseWhere);

            const excluded = isArrayWhere
                ? baseWhere.map((where: any) => ({ ...where, id: Not(user.sub) }))
                : { ...baseWhere, id: Not(user.sub) };

            const rowsPromise = this.profileRepository.find({
                where: excluded,
                skip: queryParams.skip,
                take: queryParams.take,
                order: queryParams.order || { created_at: "DESC" },
            });

            const totalPromise = this.profileRepository.count({
                where: excluded,
            });

            const [rows, total] = await Promise.all([rowsPromise, totalPromise]);

            const details = rows.map(profile => ProfileMapper.toProfileDetails(profile));

            return [details, total];
        } catch (error) {
            return this.handleDomainOrExternalError(
                error,
                "Internal server error occurred while querying profiles"
            );
        }
    }
}
