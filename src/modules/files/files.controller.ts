import {
    Body,
    Controller,
    HttpStatus,
    Logger,
    Post,
    Req,
    Res,
    UploadedFile,
    UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiTags } from "@nestjs/swagger";
import { randomUUID } from "crypto";
import { unlink } from "fs/promises";
import { diskStorage } from "multer";
import { Roles } from "nest-keycloak-connect";
import { tmpdir } from "os";
import { extname } from "path";
import { ValidationError } from "src/errors/domain.error";
import { createErrorHandler } from "src/errors/error-handler.factory";
import {
    ApiCreateDriveResumableSession,
    ApiDriveResumableUpload,
} from "./decorators/swagger.decorator";
import { DriveResumableUploadFormDTO } from "./dto/drive-resumable-upload-form.dto";
import {
    CreateDriveResumableSessionDTO,
    CreateDriveResumableSessionResponseDTO,
} from "./dto/drive-resumable-upload.dto";
import { getMaxVideoUploadSizeBytes } from "./file-upload-limits";
import { FilesService } from "./files.service";

@ApiTags("Files")
@Controller("files")
export class FilesController {
    private readonly logger = new Logger(FilesController.name);
    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly filesService: FilesService) {}

    @ApiCreateDriveResumableSession()
    @Roles({
        roles: [
            "realm:videos-create",
            "realm:videos-update",
            "realm:youth-education-content-create",
            "realm:youth-education-content-update",
        ],
    })
    @Post("google-drive/resumable-session")
    async createResumableSession(
        @Body() body: CreateDriveResumableSessionDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            const { uploadUrl } = await this.filesService.createResumableUploadSession(
                body.filename,
                body.mimeType,
                body.category,
                body.contentLength
            );

            const dto: CreateDriveResumableSessionResponseDTO = { uploadUrl };

            return res.status(HttpStatus.OK).json(dto);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while creating Drive resumable upload session";

            const loggerPrefix = `Error creating Drive resumable session for ${body.filename} (${body.mimeType}, category ${body.category})`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDriveResumableUpload()
    @Roles({
        roles: [
            "realm:videos-create",
            "realm:videos-update",
            "realm:youth-education-content-create",
            "realm:youth-education-content-update",
        ],
    })
    @Post("google-drive/resumable-upload")
    @UseInterceptors(
        FileInterceptor("file", {
            storage: diskStorage({
                destination: tmpdir(),
                filename: (_req, f, cb) => {
                    const ext = extname(f.originalname) || ".bin";
                    cb(null, `${randomUUID()}${ext}`);
                },
            }),
            limits: { fileSize: getMaxVideoUploadSizeBytes() },
        })
    )
    async completeResumableUpload(
        @UploadedFile() file: Express.Multer.File,
        @Body() body: DriveResumableUploadFormDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        const tempPath = file?.path;
        try {
            if (!tempPath) {
                throw new ValidationError("file is required");
            }

            const { id } = await this.filesService.completeDriveResumableUploadFromPath(
                tempPath,
                file.originalname,
                file.mimetype,
                body.category
            );

            return res.status(HttpStatus.OK).json({ id });
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while uploading to Google Drive (resumable)";

            const loggerPrefix = `Error Drive resumable upload for ${file?.originalname ?? "unknown"}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        } finally {
            if (tempPath) {
                await unlink(tempPath).catch(() => undefined);
            }
        }
    }
}
