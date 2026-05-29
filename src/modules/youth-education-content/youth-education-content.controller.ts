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
import type { Response } from "express";
import { Roles } from "nest-keycloak-connect";
import { createErrorHandler } from "src/errors/error-handler.factory";
import { getMaxVideoUploadSizeBytes } from "src/modules/files/file-upload-limits";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import {
    ApiCreateYouthEducationContent,
    ApiDeleteYouthEducationContent,
    ApiGetYouthEducationContent,
    ApiGetYouthEducationContentMedia,
    ApiGetYouthEducationContentThumbnail,
    ApiListYouthEducationSubsections,
    ApiQueryYouthEducationContent,
    ApiUpdateYouthEducationContent,
} from "./decorators/swagger.decorator";
import {
    CreateYouthEducationContentDTO,
    GetYouthEducationContentResponseDTO,
    QueryYouthEducationContentPaginatedResponseDTO,
    SubsectionListItemDTO,
    UpdateYouthEducationContentDTO,
} from "./dto/youth-education-content.dto";
import { YouthEducationContentService } from "./youth-education-content.service";

@ApiTags("Youth education content")
@Controller("youth-education-content")
export class YouthEducationContentController {
    private readonly logger = new Logger(YouthEducationContentController.name);
    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly service: YouthEducationContentService) {}

    @ApiListYouthEducationSubsections()
    @Roles({ roles: ["realm:youth-education-content-retrieve"] })
    @Get("subsections")
    async listSubsections(@Req() req: any, @Res() res: any): Promise<SubsectionListItemDTO[]> {
        try {
            const list = await this.service.findAllSubsections();
            return res.status(HttpStatus.OK).json(list);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while listing youth education subsections";

            const loggerPrefix = "Error listing youth education subsections";

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiCreateYouthEducationContent()
    @Roles({ roles: ["realm:youth-education-content-create"] })
    @Post()
    @UseInterceptors(
        FileInterceptor("file", { limits: { fileSize: getMaxVideoUploadSizeBytes() } })
    )
    async create(
        @Body() dto: CreateYouthEducationContentDTO,
        @UploadedFile() file: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetYouthEducationContentResponseDTO> {
        try {
            const details = await this.service.create(dto, file);

            return res
                .status(HttpStatus.CREATED)
                .json(GetYouthEducationContentResponseDTO.fromDetails(details));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while creating youth education content";

            const loggerPrefix = `Error creating youth education content`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiQueryYouthEducationContent()
    @Roles({ roles: ["realm:youth-education-content-retrieve"] })
    @Get()
    async query(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<QueryYouthEducationContentPaginatedResponseDTO> {
        try {
            const paginationKeys = new Set(["page", "limit", "sort"]);

            const ignoredQueryKeys = new Set(["useClientToken"]);

            const filters = Object.entries(req.query)
                .filter(([key]) => !paginationKeys.has(key) && !ignoredQueryKeys.has(key))
                .reduce(
                    (acc, [key, value]) => ({ ...acc, [key]: value }),
                    {} as Record<string, any>
                );

            const [data, total] = await this.service.queryContent(filters, pagination);

            return res
                .status(HttpStatus.OK)
                .json(
                    QueryYouthEducationContentPaginatedResponseDTO.fromEntity(
                        data,
                        total,
                        pagination
                    )
                );
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while querying youth education content";

            const loggerPrefix = "Error querying youth education content";

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetYouthEducationContentThumbnail()
    @Roles({ roles: ["realm:youth-education-content-retrieve"] })
    @Get(":id/thumbnail")
    async getThumbnail(@Param("id") id: string, @Res() res: Response): Promise<void> {
        try {
            const url = await this.service.getYouthEducationVideoThumbnailTargetUrl(id);

            if (!url) {
                res.status(HttpStatus.NOT_FOUND).end();
                return;
            }

            res.redirect(HttpStatus.FOUND, url);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while resolving youth education video thumbnail";

            const loggerPrefix = `Error resolving youth education thumbnail for id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetYouthEducationContentMedia()
    @Roles({ roles: ["realm:youth-education-content-retrieve"] })
    @Get(":id/media")
    async getMedia(@Param("id") id: string, @Res() res: Response): Promise<void> {
        try {
            const { buffer, contentType } =
                await this.service.getYouthEducationVideoFilePayload(id);

            res.setHeader("Content-Type", contentType);
            res.setHeader("Content-Length", String(buffer.length));
            res.status(HttpStatus.OK).send(buffer);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while streaming youth education video file";

            const loggerPrefix = `Error streaming youth education video file for id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetYouthEducationContent()
    @Roles({ roles: ["realm:youth-education-content-retrieve"] })
    @Get(":id")
    async getOne(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetYouthEducationContentResponseDTO> {
        try {
            const details = await this.service.getContent(id);

            return res
                .status(HttpStatus.OK)
                .json(GetYouthEducationContentResponseDTO.fromDetails(details));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while getting youth education content";

            const loggerPrefix = `Error getting youth education content with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUpdateYouthEducationContent()
    @Roles({ roles: ["realm:youth-education-content-update"] })
    @Patch(":id")
    @UseInterceptors(
        FileInterceptor("file", { limits: { fileSize: getMaxVideoUploadSizeBytes() } })
    )
    async update(
        @Param("id") id: string,
        @Body() dto: UpdateYouthEducationContentDTO,
        @UploadedFile() file: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetYouthEducationContentResponseDTO> {
        try {
            const details = await this.service.updateContent(id, dto, file);

            return res
                .status(HttpStatus.OK)
                .json(GetYouthEducationContentResponseDTO.fromDetails(details));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while updating youth education content";

            const loggerPrefix = `Error updating youth education content with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDeleteYouthEducationContent()
    @Roles({ roles: ["realm:youth-education-content-delete"] })
    @Delete(":id")
    async remove(@Param("id") id: string, @Req() req: any, @Res() res: any): Promise<void> {
        try {
            await this.service.deleteContent(id);

            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while deleting youth education content";

            const loggerPrefix = `Error deleting youth education content with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }
}
