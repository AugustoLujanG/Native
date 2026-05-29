import {
    Body,
    Controller,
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
    ApiApproveVolunteer,
    ApiCreateVolunteer,
    ApiDownloadMyVolunteerApplicationFile,
    ApiDownloadVolunteerFile,
    ApiGetMyVolunteerApplication,
    ApiGetVolunteer,
    ApiQueryMyVolunteerApplications,
    ApiQueryVolunteerApplications,
    ApiRejectVolunteer,
    ApiSendNotificationToVolunteer,
} from "./decorators/swagger.decorator";
import {
    ApproveVolunteerDTO,
    CreateVolunteerDTO,
    GetVolunteerResponseDTO,
    NotifyVolunteerDTO,
    QueryVolunteersPaginatedResponseDTO,
    RejectVolunteerDTO,
} from "./dto/volunteer.dto";
import { VolunteersService } from "./volunteers.service";

@ApiTags("Volunteers")
@Controller("volunteers")
export class VolunteersController {
    private readonly logger = new Logger(VolunteersController.name);

    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly volunteersService: VolunteersService) {}

    @ApiCreateVolunteer()
    @Roles({ roles: ["realm:volunteers-create"] })
    @Post()
    @UseInterceptors(FileInterceptor("file"))
    async create(
        @Body() createVolunteerDTO: CreateVolunteerDTO,
        @UploadedFile() file: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetVolunteerResponseDTO> {
        try {
            const volunteer = await this.volunteersService.create(
                createVolunteerDTO,
                file,
                req.user?.sub
            );

            return res
                .status(HttpStatus.CREATED)
                .json(GetVolunteerResponseDTO.fromVolunteerDetails(volunteer));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while creating volunteer application";

            const loggerPrefix = `Error creating volunteer with email ${createVolunteerDTO.email}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiQueryVolunteerApplications()
    @Roles({ roles: ["realm:volunteers-retrieve"] })
    @Get()
    async queryVolunteerApplications(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<QueryVolunteersPaginatedResponseDTO> {
        try {
            const paginationKeys = new Set(["page", "limit", "sort"]);
            /** Params sent by the client that are not entity filters (e.g. token usage). */
            const ignoredQueryKeys = new Set(["useClientToken"]);

            const filters = Object.entries(req.query)
                .filter(([key]) => !paginationKeys.has(key) && !ignoredQueryKeys.has(key))
                .reduce(
                    (acc, [key, value]) => ({ ...acc, [key]: value }),
                    {} as Record<string, any>
                );

            const [volunteers, total] = await this.volunteersService.queryVolunteers(
                filters,
                pagination
            );

            return res
                .status(HttpStatus.OK)
                .json(
                    QueryVolunteersPaginatedResponseDTO.fromEntity(volunteers, total, pagination)
                );
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while querying volunteer applications";

            const loggerPrefix = "Error querying volunteer applications";

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiQueryMyVolunteerApplications()
    @Roles({ roles: ["realm:applications-retrieve"] })
    @Get("my-applications")
    async queryMyVolunteerApplications(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<QueryVolunteersPaginatedResponseDTO> {
        try {
            const profileId = req.user.sub as string;
            const userEmail = req.user.email as string | undefined;

            const paginationKeys = new Set(["page", "limit", "sort"]);

            const ignoredQueryKeys = new Set(["useClientToken"]);

            const filters = Object.entries(req.query)
                .filter(([key]) => !paginationKeys.has(key) && !ignoredQueryKeys.has(key))
                .reduce(
                    (acc, [key, value]) => ({ ...acc, [key]: value }),
                    {} as Record<string, any>
                );

            const [volunteers, total] = await this.volunteersService.queryMyVolunteerApplications(
                profileId,
                userEmail,
                filters,
                pagination
            );

            return res
                .status(HttpStatus.OK)
                .json(
                    QueryVolunteersPaginatedResponseDTO.fromEntity(volunteers, total, pagination)
                );
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while querying your volunteer applications";

            const loggerPrefix = "Error querying my volunteer applications";

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDownloadMyVolunteerApplicationFile()
    @Roles({ roles: ["realm:application-retrieve"] })
    @Get("my-applications/:id/file")
    async downloadMyVolunteerApplicationFile(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            const profileId = req.user.sub as string;
            const userEmail = req.user.email as string | undefined;

            const { buffer, filename, contentType } =
                await this.volunteersService.downloadMyVolunteerApplicationFile(
                    id,
                    profileId,
                    userEmail
                );

            res.setHeader("Content-Type", contentType);

            res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

            return res.status(HttpStatus.OK).send(buffer);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while downloading your volunteer attachment";

            const loggerPrefix = `Error downloading my volunteer file for id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetMyVolunteerApplication()
    @Roles({ roles: ["realm:application-retrieve"] })
    @Get("my-applications/:id")
    async getMyVolunteerApplication(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetVolunteerResponseDTO> {
        try {
            const profileId = req.user.sub as string;
            const userEmail = req.user.email as string | undefined;

            const volunteer = await this.volunteersService.getMyVolunteerApplication(
                id,
                profileId,
                userEmail
            );

            return res
                .status(HttpStatus.OK)
                .json(GetVolunteerResponseDTO.fromVolunteerDetails(volunteer));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while getting your volunteer application";

            const loggerPrefix = `Error getting my volunteer application with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDownloadVolunteerFile()
    @Roles({ roles: ["realm:volunteers-retrieve"] })
    @Get(":id/file")
    async downloadVolunteerFile(@Param("id") id: string, @Res() res: any): Promise<void> {
        try {
            const { buffer, filename, contentType } =
                await this.volunteersService.downloadVolunteerApplicationFile(id);

            res.setHeader("Content-Type", contentType);

            res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

            return res.status(HttpStatus.OK).send(buffer);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while downloading volunteer attachment";

            const loggerPrefix = `Error downloading volunteer file for id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetVolunteer()
    @Roles({ roles: ["realm:volunteers-retrieve"] })
    @Get(":id")
    async getVolunteer(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetVolunteerResponseDTO> {
        try {
            const volunteer = await this.volunteersService.getVolunteer(id);

            return res
                .status(HttpStatus.OK)
                .json(GetVolunteerResponseDTO.fromVolunteerDetails(volunteer));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while getting volunteer application";

            const loggerPrefix = `Error getting volunteer application with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiApproveVolunteer()
    @Roles({ roles: ["realm:volunteers-approve"] })
    @Patch(":id/approve")
    async approveVolunteer(
        @Param("id") id: string,
        @Body() approveVolunteerDTO: ApproveVolunteerDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetVolunteerResponseDTO> {
        try {
            const adminId = req.user.sub;

            const volunteer = await this.volunteersService.approveVolunteer(
                id,
                adminId,
                approveVolunteerDTO
            );

            return res
                .status(HttpStatus.OK)
                .json(GetVolunteerResponseDTO.fromVolunteerDetails(volunteer));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while approving volunteer application";

            const loggerPrefix = `Error approving volunteer application with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiRejectVolunteer()
    @Roles({ roles: ["realm:volunteers-reject"] })
    @Patch(":id/reject")
    async rejectVolunteer(
        @Param("id") id: string,
        @Body() rejectVolunteerDTO: RejectVolunteerDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetVolunteerResponseDTO> {
        try {
            const adminId = req.user.sub;

            const volunteer = await this.volunteersService.rejectVolunteer(
                id,
                adminId,
                rejectVolunteerDTO
            );

            return res
                .status(HttpStatus.OK)
                .json(GetVolunteerResponseDTO.fromVolunteerDetails(volunteer));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while rejecting volunteer application";

            const loggerPrefix = `Error rejecting volunteer application with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiSendNotificationToVolunteer()
    @Roles({ roles: ["realm:volunteers-notify"] })
    @Post(":id/notify")
    async sendNotificationToVolunteer(
        @Param("id") id: string,
        @Body() body: NotifyVolunteerDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            await this.volunteersService.notifyVolunteerByStatus(id, body);

            return res
                .status(HttpStatus.OK)
                .json({ message: "Notification email sent successfully" });
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while sending notification to volunteer";

            const loggerPrefix = `Error sending notification to volunteer with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }
}
