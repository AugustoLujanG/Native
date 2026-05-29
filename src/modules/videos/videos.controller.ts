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
    ApiCreateVideo,
    ApiDeleteVideo,
    ApiGetAllVideoLabels,
    ApiGetAllVideos,
    ApiGetVideo,
    ApiGetVideoMedia,
    ApiGetVideoThumbnail,
    ApiUpdateVideo,
} from "./decorators/swagger.decorator";
import {
    CreateVideoDTO,
    GetVideoResponseDTO,
    QueryVideosPaginatedResponseDTO,
    UpdateVideoDTO,
    VideoLabelListItemDTO,
} from "./dto/video.dto";
import { VideosService } from "./videos.service";

@ApiTags("Videos")
@Controller("videos")
export class VideosController {
    private readonly logger = new Logger(VideosController.name);
    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly videosService: VideosService) {}

    @ApiCreateVideo()
    @Roles({ roles: ["realm:videos-create"] })
    @Post()
    @UseInterceptors(
        FileInterceptor("file", { limits: { fileSize: getMaxVideoUploadSizeBytes() } })
    )
    async create(
        @Body() createVideoDTO: CreateVideoDTO,
        @UploadedFile() file: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetVideoResponseDTO> {
        try {
            const video = await this.videosService.create(createVideoDTO, file);

            return res.status(HttpStatus.CREATED).json(GetVideoResponseDTO.fromVideoDetails(video));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while creating video";

            const loggerPrefix = `Error creating video`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetAllVideos()
    @Roles({ roles: ["realm:videos-retrieve"] })
    @Get()
    async getAllVideos(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<QueryVideosPaginatedResponseDTO> {
        try {
            const paginationKeys = new Set(["page", "limit", "sort"]);

            const ignoredQueryKeys = new Set(["useClientToken"]);

            const filters = Object.entries(req.query)
                .filter(([key]) => !paginationKeys.has(key) && !ignoredQueryKeys.has(key))
                .reduce(
                    (acc, [key, value]) => ({ ...acc, [key]: value }),
                    {} as Record<string, any>
                );

            const [videos, total] = await this.videosService.queryVideos(filters, pagination);

            return res
                .status(HttpStatus.OK)
                .json(QueryVideosPaginatedResponseDTO.fromEntity(videos, total, pagination));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while querying videos";

            const loggerPrefix = "Error querying videos";

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetAllVideoLabels()
    @Roles({ roles: ["realm:videos-retrieve"] })
    @Get("labels")
    async getAllVideoLabels(@Req() req: any, @Res() res: any): Promise<VideoLabelListItemDTO[]> {
        try {
            const labels = await this.videosService.findAllVideoLabels();

            return res.status(HttpStatus.OK).json(labels);
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while listing video labels";

            const loggerPrefix = "Error listing video labels";

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetVideoThumbnail()
    @Roles({ roles: ["realm:videos-retrieve"] })
    @Get(":id/thumbnail")
    async getVideoThumbnail(@Param("id") id: string, @Res() res: Response): Promise<void> {
        try {
            const url = await this.videosService.getVideoThumbnailTargetUrl(id);

            if (!url) {
                res.status(HttpStatus.NOT_FOUND).end();

                return;
            }

            res.redirect(HttpStatus.FOUND, url);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while resolving video thumbnail";

            const loggerPrefix = `Error resolving video thumbnail for id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetVideoMedia()
    @Roles({ roles: ["realm:videos-retrieve"] })
    @Get(":id/media")
    async getVideoMedia(@Param("id") id: string, @Res() res: Response): Promise<void> {
        try {
            const { buffer, contentType } = await this.videosService.getVideoFilePayload(id);

            res.setHeader("Content-Type", contentType);
            res.setHeader("Content-Length", String(buffer.length));
            res.status(HttpStatus.OK).send(buffer);
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while streaming video file";

            const loggerPrefix = `Error streaming video file for id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetVideo()
    @Roles({ roles: ["realm:videos-retrieve"] })
    @Get(":id")
    async getVideo(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetVideoResponseDTO> {
        try {
            const video = await this.videosService.getVideo(id);

            return res.status(HttpStatus.OK).json(GetVideoResponseDTO.fromVideoDetails(video));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while getting video";

            const loggerPrefix = `Error getting video with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUpdateVideo()
    @Roles({ roles: ["realm:videos-update"] })
    @Patch(":id")
    @UseInterceptors(
        FileInterceptor("file", { limits: { fileSize: getMaxVideoUploadSizeBytes() } })
    )
    async updateVideo(
        @Param("id") id: string,
        @Body() updateVideoDTO: UpdateVideoDTO,
        @UploadedFile() file: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetVideoResponseDTO> {
        try {
            const video = await this.videosService.updateVideo(id, updateVideoDTO, file);

            return res.status(HttpStatus.OK).json(GetVideoResponseDTO.fromVideoDetails(video));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while updating video";

            const loggerPrefix = `Error updating video with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDeleteVideo()
    @Roles({ roles: ["realm:videos-delete"] })
    @Delete(":id")
    async deleteVideo(@Param("id") id: string, @Req() req: any, @Res() res: any): Promise<void> {
        try {
            await this.videosService.deleteVideo(id);

            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while deleting video";

            const loggerPrefix = `Error deleting video with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }
}
