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
    ApiApproveTeachingRequest,
    ApiCreateTeachingRequest,
    ApiDownloadMyTeachingRequestFile,
    ApiDownloadTeachingRequestFile,
    ApiGetMyTeachingRequest,
    ApiGetTeachingRequest,
    ApiQueryMyTeachingRequests,
    ApiQueryTeachingRequests,
    ApiRejectTeachingRequest,
    ApiSendNotificationToTeachingRequest,
} from "./decorators/swagger.decorator";
import {
    ApproveTeachingRequestDTO,
    CreateTeachingRequestDTO,
    GetTeachingRequestResponseDTO,
    NotifyTeachingRequestDTO,
    QueryTeachingRequestsPaginatedResponseDTO,
    RejectTeachingRequestDTO,
} from "./dto/teaching-request.dto";
import { TeachingRequestsService } from "./teaching-requests.service";

@ApiTags("Teaching Requests")
@Controller("teaching-requests")
export class TeachingRequestsController {
    private readonly logger = new Logger(TeachingRequestsController.name);

    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly teachingRequestsService: TeachingRequestsService) {}

    @ApiCreateTeachingRequest()
    @Roles({ roles: ["realm:teaching-requests-create"] })
    @Post()
    @UseInterceptors(FileInterceptor("file"))
    async create(
        @Body() createTeachingRequestDTO: CreateTeachingRequestDTO,
        @UploadedFile() file: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            const teachingRequest = await this.teachingRequestsService.create(
                createTeachingRequestDTO,
                file,
                req.user?.sub
            );

            return res
                .status(HttpStatus.CREATED)
                .json(GetTeachingRequestResponseDTO.fromTeachingRequestDetails(teachingRequest));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while creating teaching request";

            const loggerPrefix = `Error creating teaching request from ${createTeachingRequestDTO.email}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiQueryTeachingRequests()
    @Roles({ roles: ["realm:teaching-requests-retrieve"] })
    @Get()
    async queryTeachingRequests(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<void> {
        try {
            const paginationKeys = new Set(["page", "limit", "sort"]);
            const ignoredQueryKeys = new Set(["useClientToken"]);

            const filters = Object.entries(req.query)
                .filter(([key]) => !paginationKeys.has(key) && !ignoredQueryKeys.has(key))
                .reduce(
                    (acc, [key, value]) => ({ ...acc, [key]: value }),
                    {} as Record<string, any>
                );

            const [items, total] = await this.teachingRequestsService.queryTeachingRequests(
                filters,
                pagination
            );

            return res
                .status(HttpStatus.OK)
                .json(
                    QueryTeachingRequestsPaginatedResponseDTO.fromEntity(items, total, pagination)
                );
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while querying teaching requests";

            this.handleError(error, genericErrorMessage, "Error querying teaching requests");
        }
    }

    @ApiQueryMyTeachingRequests()
    @Roles({ roles: ["realm:teaching-requests-retrieve-own"] })
    @Get("my-applications")
    async queryMyTeachingRequests(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<void> {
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

            const [items, total] = await this.teachingRequestsService.queryMyTeachingRequests(
                profileId,
                userEmail,
                filters,
                pagination
            );

            return res
                .status(HttpStatus.OK)
                .json(
                    QueryTeachingRequestsPaginatedResponseDTO.fromEntity(items, total, pagination)
                );
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while querying your teaching requests";

            this.handleError(error, genericErrorMessage, "Error querying my teaching requests");
        }
    }

    @ApiQueryMyTeachingRequests()
    @Roles({ roles: ["realm:teaching-requests-retrieve-own"] })
    @Get("own")
    async getOwnTeachingRequests(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<void> {
        return this.queryMyTeachingRequests(req, res, pagination);
    }

    @ApiDownloadMyTeachingRequestFile()
    @Roles({ roles: ["realm:teaching-requests-retrieve-own"] })
    @Get("my-applications/:id/file")
    async downloadMyTeachingRequestFile(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            const profileId = req.user.sub as string;
            const userEmail = req.user.email as string | undefined;

            const { buffer, filename, contentType } =
                await this.teachingRequestsService.downloadMyTeachingRequestFile(
                    id,
                    profileId,
                    userEmail
                );

            res.setHeader("Content-Type", contentType);
            res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

            return res.status(HttpStatus.OK).send(buffer);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while downloading your teaching request attachment";

            this.handleError(
                error,
                genericErrorMessage,
                `Error downloading my teaching file ${id}`
            );
        }
    }

    @ApiGetMyTeachingRequest()
    @Roles({ roles: ["realm:teaching-requests-retrieve-own"] })
    @Get("my-applications/:id")
    async getMyTeachingRequest(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            const profileId = req.user.sub as string;
            const userEmail = req.user.email as string | undefined;

            const teachingRequest = await this.teachingRequestsService.getMyTeachingRequest(
                id,
                profileId,
                userEmail
            );

            return res
                .status(HttpStatus.OK)
                .json(GetTeachingRequestResponseDTO.fromTeachingRequestDetails(teachingRequest));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while getting your teaching request";

            this.handleError(error, genericErrorMessage, `Error getting my teaching request ${id}`);
        }
    }

    @ApiDownloadTeachingRequestFile()
    @Roles({ roles: ["realm:teaching-requests-retrieve"] })
    @Get(":id/file")
    async downloadTeachingRequestFile(@Param("id") id: string, @Res() res: any): Promise<void> {
        try {
            const { buffer, filename, contentType } =
                await this.teachingRequestsService.downloadTeachingRequestFile(id);

            res.setHeader("Content-Type", contentType);
            res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

            return res.status(HttpStatus.OK).send(buffer);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while downloading teaching request attachment";

            this.handleError(error, genericErrorMessage, `Error downloading teaching file ${id}`);
        }
    }

    @ApiGetTeachingRequest()
    @Roles({ roles: ["realm:teaching-requests-retrieve"] })
    @Get(":id")
    async getTeachingRequest(@Param("id") id: string, @Res() res: any): Promise<void> {
        try {
            const teachingRequest = await this.teachingRequestsService.getTeachingRequest(id);

            return res
                .status(HttpStatus.OK)
                .json(GetTeachingRequestResponseDTO.fromTeachingRequestDetails(teachingRequest));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while getting teaching request";

            this.handleError(error, genericErrorMessage, `Error getting teaching request ${id}`);
        }
    }

    @ApiApproveTeachingRequest()
    @Roles({ roles: ["realm:teaching-requests-approve"] })
    @Patch(":id/approve")
    async approveTeachingRequest(
        @Param("id") id: string,
        @Body() approveTeachingRequestDTO: ApproveTeachingRequestDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            const adminId = req.user.sub;

            const teachingRequest = await this.teachingRequestsService.approveTeachingRequest(
                id,
                adminId,
                approveTeachingRequestDTO
            );

            return res
                .status(HttpStatus.OK)
                .json(GetTeachingRequestResponseDTO.fromTeachingRequestDetails(teachingRequest));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while approving teaching request";

            this.handleError(error, genericErrorMessage, `Error approving teaching request ${id}`);
        }
    }

    @ApiRejectTeachingRequest()
    @Roles({ roles: ["realm:teaching-requests-reject"] })
    @Patch(":id/reject")
    async rejectTeachingRequest(
        @Param("id") id: string,
        @Body() rejectTeachingRequestDTO: RejectTeachingRequestDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            const adminId = req.user.sub;

            const teachingRequest = await this.teachingRequestsService.rejectTeachingRequest(
                id,
                adminId,
                rejectTeachingRequestDTO
            );

            return res
                .status(HttpStatus.OK)
                .json(GetTeachingRequestResponseDTO.fromTeachingRequestDetails(teachingRequest));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while rejecting teaching request";

            this.handleError(error, genericErrorMessage, `Error rejecting teaching request ${id}`);
        }
    }

    @ApiSendNotificationToTeachingRequest()
    @Roles({ roles: ["realm:teaching-requests-notify"] })
    @Post(":id/notify")
    async sendNotificationToTeachingRequest(
        @Param("id") id: string,
        @Body() body: NotifyTeachingRequestDTO,
        @Res() res: any
    ): Promise<void> {
        try {
            await this.teachingRequestsService.notifyTeachingRequestByStatus(id, body);

            return res
                .status(HttpStatus.OK)
                .json({ message: "Notification email sent successfully" });
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while sending notification to teaching request";

            this.handleError(error, genericErrorMessage, `Error notifying teaching request ${id}`);
        }
    }
}
