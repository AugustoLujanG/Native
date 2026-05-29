import { applyDecorators } from "@nestjs/common";
import {
    ApiBadRequestResponse,
    ApiBody,
    ApiConflictResponse,
    ApiCreatedResponse,
    ApiExtraModels,
    ApiForbiddenResponse,
    ApiInternalServerErrorResponse,
    ApiNoContentResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
    ApiQuery,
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
    CreateMultimediaContentDTO,
    GetMultimediaContentResponseDTO,
    QueryMultimediaContentPaginatedResponseDTO,
    UpdateMultimediaContentDTO,
} from "../dto/multimedia-content.dto";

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

export function ApiCreateMultimediaContent() {
    return applyDecorators(
        ApiOperation({
            summary: "Create multimedia content",
            description:
                'Multipart: "type" (IMAGE | VIDEO), "translations" (JSON string). Either "file" (image/video) OR "externalUrl" (https link to an article hosted elsewhere), not both.',
        }),

        ApiBody({ type: CreateMultimediaContentDTO }),
        ApiCreatedResponse({
            description: "Multimedia content created successfully",
            type: GetMultimediaContentResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetMultimediaContent() {
    return applyDecorators(
        ApiOperation({
            summary: "Get multimedia content",
            description:
                "Gets a multimedia content by ID. Returns fileUrl (base64) if a file is associated.",
        }),
        ApiExtraModels(GetMultimediaContentResponseDTO),
        ApiOkResponse({
            description: "Multimedia content retrieved successfully",
            type: GetMultimediaContentResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetAllMultimediaContent() {
    return applyDecorators(
        ApiOperation({
            summary: "Get all multimedia content",
            description: "Gets all multimedia content with pagination",
        }),
        ApiQuery({
            name: "q",
            required: false,
            description: `
Case-insensitive search (ILIKE) on the entity \`type\` field (e.g. IMAGE, VIDEO).
`,
        }),
        ApiQuery({
            name: "page",
            type: Number,
            required: false,
            description: "Page number for pagination",
        }),
        ApiQuery({
            name: "limit",
            type: Number,
            required: false,
            description: "Items per page",
        }),
        ApiQuery({
            name: "sort",
            type: String,
            required: false,
            description: "Sort field:direction (e.g., created_at:DESC)",
        }),
        ApiQuery({
            name: "contentScope",
            type: String,
            required: false,
            description:
                "`hosted`: only items without external URL (on-site). `external`: only link-out items (`external_url` set).",
        }),
        ApiOkResponse({
            description: "List of multimedia content with pagination metadata",
            type: QueryMultimediaContentPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiUpdateMultimediaContent() {
    return applyDecorators(
        ApiOperation({
            summary: "Update multimedia content",
            description:
                'Updates multimedia content. multipart/form-data: optional "file" (replaces file), optional "type" and "translations".',
        }),

        ApiBody({ type: UpdateMultimediaContentDTO }),
        ApiOkResponse({
            description: "Multimedia content updated successfully",
            type: GetMultimediaContentResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiDeleteMultimediaContent() {
    return applyDecorators(
        ApiOperation({
            summary: "Delete multimedia content",
            description:
                "Deletes the record, its translations, and the associated stored file (if any).",
        }),
        ApiNoContentResponse({
            description: "Multimedia content deleted successfully",
        }),
        ...commonApiErrorResponses()
    );
}
