import { applyDecorators } from "@nestjs/common";
import {
    ApiBadRequestResponse,
    ApiBody,
    ApiConflictResponse,
    ApiConsumes,
    ApiForbiddenResponse,
    ApiInternalServerErrorResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
    ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import {
    BadRequestErrorResponse,
    ConflictErrorResponse,
    ForbiddenErrorResponse,
    InternalServerErrorResponse,
    NotFoundErrorResponse,
    UnauthorizedErrorResponse,
} from "../../profile/swagger/classes.swagger";
import {
    CreateDriveResumableSessionDTO,
    CreateDriveResumableSessionResponseDTO,
    DriveResumableUploadMultipartApiDTO,
    DriveResumableUploadResponseDTO,
} from "../dto/drive-resumable-upload.dto";

function commonApiErrorResponses() {
    return [
        ApiBadRequestResponse({
            description: "Bad Request",
            type: BadRequestErrorResponse,
        }),
        ApiUnauthorizedResponse({
            description: "Unauthorized",
            type: UnauthorizedErrorResponse,
        }),
        ApiForbiddenResponse({
            description: "Forbidden",
            type: ForbiddenErrorResponse,
        }),
        ApiNotFoundResponse({
            description: "Not Found",
            type: NotFoundErrorResponse,
        }),
        ApiConflictResponse({
            description: "Conflict",
            type: ConflictErrorResponse,
        }),
        ApiInternalServerErrorResponse({
            description: "Internal Server Error",
            type: InternalServerErrorResponse,
        }),
    ];
}

export function ApiCreateDriveResumableSession() {
    return applyDecorators(
        ApiOperation({
            summary: "Start direct Google Drive upload (resumable)",
            description:
                "Only when configured storage is Google Drive. Returns `uploadUrl`: the client PUTs the full file body. Then send the file `id` as `driveFileId` when creating/updating a video entity or youth education content with `contentType` VIDEO_FILE (use category VIDEOS for video uploads). GET responses still use `fileId` from the DB and the backend downloads from Drive.",
        }),
        ApiBody({ type: CreateDriveResumableSessionDTO }),
        ApiOkResponse({
            description: "Resumable session URL",
            type: CreateDriveResumableSessionResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiDriveResumableUpload() {
    return applyDecorators(
        ApiOperation({
            summary: "Upload file via Drive resumable flow (server-side)",
            description:
                "Multipart: field `file` plus `category` (FileCategory enum string). Creates a resumable session and completes the PUT from this server so browsers are not blocked by CORS on googleapis.com. Returns `{ id }` for use as `driveFileId` on video / youth VIDEO_FILE.",
        }),
        ApiConsumes("multipart/form-data"),
        ApiBody({ type: DriveResumableUploadMultipartApiDTO }),
        ApiOkResponse({
            description: "Drive file created",
            type: DriveResumableUploadResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}
