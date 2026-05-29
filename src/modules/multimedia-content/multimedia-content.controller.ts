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
import { getMaxVideoUploadSizeBytes } from "src/modules/files/file-upload-limits";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import {
    ApiCreateMultimediaContent,
    ApiDeleteMultimediaContent,
    ApiGetAllMultimediaContent,
    ApiGetMultimediaContent,
    ApiUpdateMultimediaContent,
} from "./decorators/swagger.decorator";
import {
    CreateMultimediaContentDTO,
    GetMultimediaContentResponseDTO,
    QueryMultimediaContentPaginatedResponseDTO,
    UpdateMultimediaContentDTO,
} from "./dto/multimedia-content.dto";
import { MultimediaContentService } from "./multimedia-content.service";

@ApiTags("Multimedia Content")
@Controller("multimedia-content")
export class MultimediaContentController {
    private readonly logger = new Logger(MultimediaContentController.name);
    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly multimediaContentService: MultimediaContentService) {}

    @ApiCreateMultimediaContent()
    @Roles({ roles: ["realm:multimedia-create"] })
    @Post()
    @UseInterceptors(
        FileInterceptor("file", { limits: { fileSize: getMaxVideoUploadSizeBytes() } })
    )
    async create(
        @Body() createMultimediaContentDTO: CreateMultimediaContentDTO,
        @UploadedFile() file: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetMultimediaContentResponseDTO> {
        try {
            const multimediaContent = await this.multimediaContentService.create(
                createMultimediaContentDTO,
                file
            );
            return res
                .status(HttpStatus.CREATED)
                .json(
                    GetMultimediaContentResponseDTO.fromMultimediaContentDetails(multimediaContent)
                );
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while creating multimedia content";
            const loggerPrefix = `Error creating multimedia content with type ${createMultimediaContentDTO.type}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetMultimediaContent()
    @Roles({ roles: ["realm:multimedia-retrieve"] })
    @Get(":id")
    async getMultimediaContent(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetMultimediaContentResponseDTO> {
        try {
            const multimediaContent = await this.multimediaContentService.getMultimediaContent(id);
            return res
                .status(HttpStatus.OK)
                .json(
                    GetMultimediaContentResponseDTO.fromMultimediaContentDetails(multimediaContent)
                );
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while getting multimedia content";
            const loggerPrefix = `Error getting multimedia content with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetAllMultimediaContent()
    @Roles({ roles: ["realm:multimedia-retrieve"] })
    @Get()
    async getAllMultimediaContent(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<QueryMultimediaContentPaginatedResponseDTO> {
        try {
            const paginationKeys = new Set(["page", "limit", "sort"]);

            const filters = Object.entries(req.query)
                .filter(([key]) => !paginationKeys.has(key))
                .reduce(
                    (acc, [key, value]) => ({ ...acc, [key]: value }),
                    {} as Record<string, any>
                );

            const [multimediaContent, total] =
                await this.multimediaContentService.queryMultimediaContent(filters, pagination);

            return res
                .status(HttpStatus.OK)
                .json(
                    QueryMultimediaContentPaginatedResponseDTO.fromEntity(
                        multimediaContent,
                        total,
                        pagination
                    )
                );
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while querying multimedia content";

            const loggerPrefix = "Error querying multimedia content";

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUpdateMultimediaContent()
    @Roles({ roles: ["realm:multimedia-update"] })
    @Patch(":id")
    @UseInterceptors(
        FileInterceptor("file", { limits: { fileSize: getMaxVideoUploadSizeBytes() } })
    )
    async updateMultimediaContent(
        @Param("id") id: string,
        @Body() updateMultimediaContentDTO: UpdateMultimediaContentDTO,
        @UploadedFile() file: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetMultimediaContentResponseDTO> {
        try {
            const multimediaContent = await this.multimediaContentService.updateMultimediaContent(
                id,
                updateMultimediaContentDTO,
                file
            );
            return res
                .status(HttpStatus.OK)
                .json(
                    GetMultimediaContentResponseDTO.fromMultimediaContentDetails(multimediaContent)
                );
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while updating multimedia content";
            const loggerPrefix = `Error updating multimedia content with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDeleteMultimediaContent()
    @Roles({ roles: ["realm:multimedia-delete"] })
    @Delete(":id")
    async deleteMultimediaContent(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            await this.multimediaContentService.deleteMultimediaContent(id);
            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while deleting multimedia content";
            const loggerPrefix = `Error deleting multimedia content with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }
}
