import {
    Body,
    Controller,
    Delete,
    Get,
    HttpStatus,
    Logger,
    Param,
    Patch,
    Post,
    Query,
    Req,
    Res,
    UploadedFile,
    UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiTags } from "@nestjs/swagger";
import { Roles } from "nest-keycloak-connect";
import { createErrorHandler } from "src/errors/error-handler.factory";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import {
    ApiChangePassword,
    ApiCreateProfile,
    ApiDeleteMyProfile,
    ApiDeleteProfile,
    ApiDownloadMyAvatar,
    ApiForgotPassword,
    ApiGetMyProfile,
    ApiGetProfile,
    ApiQueryProfiles,
    ApiUpdateMyProfile,
    ApiUpdateProfile,
    ApiUploadMyAvatar,
} from "./decorators/swagger.decorator";
import {
    ChangePasswordDTO,
    CreateProfileDTO,
    CreateProfileResponseDTO,
    ForgotPasswordDTO,
    GetProfileResponseDTO,
    QueryProfilesPaginatedResponseDTO,
    UpdateProfileDTO,
    UpdateUserRoleDTO,
} from "./dto/profile.dto";
import { ProfilesService } from "./profile.service";

@ApiTags("Profile")
@Controller("profiles")
export class ProfilesController {
    private readonly logger = new Logger(ProfilesController.name);
    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly profilesService: ProfilesService) {}

    @ApiCreateProfile()
    @Roles({ roles: ["realm:profile-create"] })
    @Post()
    async create(
        @Body() createProfileDTO: CreateProfileDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<CreateProfileResponseDTO> {
        try {
            const profile = await this.profilesService.create(createProfileDTO);

            return res
                .status(HttpStatus.CREATED)
                .json(CreateProfileResponseDTO.fromEntity(profile));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while creating profile";

            const loggerPrefix = `Error creating profile with email ${createProfileDTO.mail}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiForgotPassword()
    @Roles({ roles: ["realm:profile-password-forgot"] })
    @Post("password/forgot")
    async forgotPassword(
        @Body() forgotPasswordDTO: ForgotPasswordDTO,
        @Res() res: any
    ): Promise<void> {
        try {
            await this.profilesService.forgotPassword(forgotPasswordDTO);

            return res.status(HttpStatus.OK).json({
                message:
                    "If an account exists for this email, password reset instructions have been sent.",
            });
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while processing forgot password";

            const loggerPrefix = `Error processing forgot password for ${forgotPasswordDTO.mail}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiChangePassword()
    @Roles({ roles: ["realm:profile-update"] })
    @Post("password/change")
    async changePassword(
        @Body() changePasswordDTO: ChangePasswordDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            await this.profilesService.changePassword(req.user.sub, changePasswordDTO);

            return res.status(HttpStatus.OK).json({ message: "Password updated successfully" });
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while changing password";

            const loggerPrefix = `Error changing password for user ${req.user?.sub}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetProfile()
    @Roles({ roles: ["realm:profile-retrieve"] })
    @Get()
    async getProfile(@Req() req: any, @Res() res: any): Promise<GetProfileResponseDTO> {
        try {
            const profile = await this.profilesService.getProfile(req.query);

            await this.profilesService.validateProfileOwnership(req.user, profile.id);

            return res
                .status(HttpStatus.OK)
                .json(GetProfileResponseDTO.fromProfileDetails(profile));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while getting profile";

            const loggerPrefix = `Error getting profile with email ${req.query?.email}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetMyProfile()
    @Roles({ roles: ["realm:profile-retrieve"] })
    @Get("me")
    async getMyProfile(@Req() req: any, @Res() res: any): Promise<GetProfileResponseDTO> {
        try {
            const profile = await this.profilesService.getMyProfile(req.user.sub);

            return res
                .status(HttpStatus.OK)
                .json(GetProfileResponseDTO.fromProfileDetails(profile));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while getting my profile";

            const loggerPrefix = `Error getting my profile for user ${req.user?.sub}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUpdateMyProfile()
    @Roles({ roles: ["realm:profile-update"] })
    @Patch("me")
    async updateMyProfile(
        @Body() updateProfileDTO: UpdateProfileDTO,
        @Req() req: any,
        @Res() res: any
    ) {
        try {
            const existingProfile = await this.profilesService.getProfileById(req.user.sub);

            const updatedProfile = await this.profilesService.updateProfile(
                existingProfile,
                updateProfileDTO
            );

            return res
                .status(HttpStatus.OK)
                .json(GetProfileResponseDTO.fromProfileDetails(updatedProfile));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while updating my profile";

            const loggerPrefix = `Error updating my profile for user ${req.user?.sub}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDeleteMyProfile()
    @Roles({ roles: ["realm:profile-delete"] })
    @Delete("me")
    async deleteMyProfile(@Req() req: any, @Res() res: any): Promise<void> {
        try {
            await this.profilesService.deleteProfile(req.user.sub);

            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while deleting my profile";

            const loggerPrefix = `Error deleting my profile for user ${req.user?.sub}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUploadMyAvatar()
    @Roles({ roles: ["realm:profile-update"] })
    @Post("me/avatar")
    @UseInterceptors(FileInterceptor("file"))
    async uploadMyAvatar(
        @UploadedFile() file: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetProfileResponseDTO> {
        try {
            const updated = await this.profilesService.uploadAvatar(req.user.sub, file);

            return res
                .status(HttpStatus.OK)
                .json(GetProfileResponseDTO.fromProfileDetails(updated));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while uploading avatar";

            const loggerPrefix = `Error uploading avatar for user ${req.user?.sub}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDownloadMyAvatar()
    @Roles({ roles: ["realm:profile-retrieve"] })
    @Get("me/avatar")
    async downloadMyAvatar(@Req() req: any, @Res() res: any): Promise<void> {
        try {
            const { buffer, filename, contentType } = await this.profilesService.downloadAvatar(
                req.user.sub
            );

            res.setHeader("Content-Type", contentType);
            res.setHeader("Content-Disposition", `inline; filename="${filename}"`);

            return res.status(HttpStatus.OK).send(buffer);
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while downloading avatar";

            const loggerPrefix = `Error downloading avatar for user ${req.user?.sub}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUpdateProfile()
    @Roles({ roles: ["realm:profile-update"] })
    @Patch(":id")
    async updateProfile(
        @Param("id") id: string,
        @Body() updateProfileDTO: UpdateProfileDTO,
        @Req() req: any,
        @Res() res: any
    ) {
        try {
            await this.profilesService.validateProfileOwnership(req.user, id);

            const existingProfile = await this.profilesService.getProfileById(id);

            const updatedProfile = await this.profilesService.updateProfile(
                existingProfile,
                updateProfileDTO
            );

            return res
                .status(HttpStatus.OK)
                .json(GetProfileResponseDTO.fromProfileDetails(updatedProfile));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while updating profile";

            const loggerPrefix = `Error updating profile with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDeleteProfile()
    @Roles({ roles: ["realm:profile-delete"] })
    @Delete(":id")
    async deleteProfile(@Param("id") id: string, @Req() req: any, @Res() res: any): Promise<void> {
        try {
            await this.profilesService.validateProfileOwnership(req.user, id);

            await this.profilesService.deleteProfile(id);

            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while deleting profile";

            const loggerPrefix = `Error deleting profile with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @Roles({ roles: ["realm:update-role"] })
    @Patch("/admin/role")
    async updateUserRole(
        @Body() updateUserRoleDTO: UpdateUserRoleDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            await this.profilesService.updateUserRole(
                updateUserRoleDTO.emails,
                updateUserRoleDTO.role
            );

            return res.status(HttpStatus.OK).json({
                message: "User roles updated successfully",
                emails: updateUserRoleDTO.emails,
                newRole: updateUserRoleDTO.role,
            });
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while updating user roles";

            const loggerPrefix = `Error updating roles for users: ${updateUserRoleDTO.emails.join(", ")}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiQueryProfiles()
    @Roles({ roles: ["realm:profiles-retrieve"] })
    @Get("all")
    async getAllUsers(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<QueryProfilesPaginatedResponseDTO> {
        try {
            const paginationKeys = new Set(["page", "limit", "sort"]);

            const filters = Object.entries(req.query)
                .filter(([key]) => !paginationKeys.has(key))
                .reduce(
                    (acc, [key, value]) => ({ ...acc, [key]: value }),
                    {} as Record<string, any>
                );

            const [profiles, total] = await this.profilesService.queryProfiles(
                req.user,
                filters,
                pagination
            );

            return res
                .status(HttpStatus.OK)
                .json(QueryProfilesPaginatedResponseDTO.fromEntity(profiles, total, pagination));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while querying profiles";
            const loggerPrefix = "Error querying profiles";
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }
}
