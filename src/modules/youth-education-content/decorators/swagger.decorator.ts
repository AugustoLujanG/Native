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
    ApiProduces,
    ApiQuery,
    ApiResponse,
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
    CreateYouthEducationContentDTO,
    GetYouthEducationContentResponseDTO,
    QueryYouthEducationContentPaginatedResponseDTO,
    SubsectionListItemDTO,
    UpdateYouthEducationContentDTO,
} from "../dto/youth-education-content.dto";

function commonApiErrorResponses() {
    return [
        ApiBadRequestResponse({ description: "Bad Request", type: BadRequestErrorResponse }),
        ApiUnauthorizedResponse({ description: "Unauthorized", type: UnauthorizedErrorResponse }),
        ApiForbiddenResponse({ description: "Forbidden", type: ForbiddenErrorResponse }),
        ApiNotFoundResponse({ description: "Not Found", type: NotFoundErrorResponse }),
        ApiConflictResponse({ description: "Conflict", type: ConflictErrorResponse }),
        ApiInternalServerErrorResponse({
            description: "Internal Server Error",
            type: InternalServerErrorResponse,
        }),
    ];
}

export function ApiCreateYouthEducationContent() {
    return applyDecorators(
        ApiOperation({
            summary: "Create youth & education content",
            description:
                "`contentType`: IMAGE | VIDEO_FILE | YOUTUBE | SPOTIFY. For SPOTIFY, send `spotifyUrl` (open.spotify.com episode/show/track). For VIDEO_FILE, send multipart `file` **or** `driveFileId` after `POST /files/google-drive/resumable-session` (same as videos; category VIDEOS), not both. Subsections (optional JSON array `subsections`) are ensured in the DB first (normalized name), then the content is created and linked. Omit or `[]` for no subsections. Response: `fileUrl` only for IMAGE; VIDEO_FILE uses `GET .../:id/media` and `GET .../:id/thumbnail`.",
        }),
        ApiBody({ type: CreateYouthEducationContentDTO }),
        ApiCreatedResponse({
            description: "Created",
            type: GetYouthEducationContentResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiListYouthEducationSubsections() {
    return applyDecorators(
        ApiOperation({
            summary: "List all subsections",
            description: "Unpaginated; for dropdowns and `subsection` filter on the list endpoint.",
        }),
        ApiExtraModels(SubsectionListItemDTO),
        ApiOkResponse({
            description: "Subsections with id and name only (not translatable)",
            type: SubsectionListItemDTO,
            isArray: true,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetYouthEducationContentThumbnail() {
    return applyDecorators(
        ApiOperation({
            summary: "Redirect to Drive thumbnail (VIDEO_FILE only)",
            description:
                "302 to Google Drive `thumbnailLink` when `contentType` is VIDEO_FILE and a file exists. 404 otherwise. Same semantics as `GET /videos/:id/thumbnail`.",
        }),
        ApiProduces("image/jpeg", "image/png", "image/webp"),
        ApiResponse({
            status: 302,
            description: "Redirect to thumbnail image URL (Location header).",
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetYouthEducationContentMedia() {
    return applyDecorators(
        ApiOperation({
            summary: "Stream uploaded video file (VIDEO_FILE only)",
            description:
                "Returns file bytes for `contentType` VIDEO_FILE (e.g. `<video src>` via BFF). Not used for IMAGE, YOUTUBE, or SPOTIFY.",
        }),
        ApiProduces("video/mp4"),
        ApiOkResponse({
            description: "Video binary",
            schema: { type: "string", format: "binary" },
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetYouthEducationContent() {
    return applyDecorators(
        ApiOperation({
            summary: "Get content by id",
            description:
                "`fileUrl` is set only for IMAGE (base64 data URL). For VIDEO_FILE, omit `fileUrl` and stream `GET .../:id/media`; thumbnail via `GET .../:id/thumbnail`. SPOTIFY uses `spotify_url` for embed / deep link.",
        }),
        ApiExtraModels(GetYouthEducationContentResponseDTO),
        ApiOkResponse({ description: "OK", type: GetYouthEducationContentResponseDTO }),
        ...commonApiErrorResponses()
    );
}

export function ApiQueryYouthEducationContent() {
    return applyDecorators(
        ApiOperation({
            summary: "Query youth & education content",
            description:
                "`q`: matches translation `title` or `subtitle`, or `youtube_url`, or `spotify_url`. `subsection`: repeated or CSV, OR on stored subsection `name` (normalized). Combined with AND. With no `q` or `subsection`, all items are returned (each with `subsections`, possibly empty). For VIDEO_FILE, `fileUrl` is omitted; use `GET .../:id/media` and `GET .../:id/thumbnail`.",
        }),
        ApiQuery({
            name: "q",
            required: false,
            description: "Search in title, subtitle (translations), YouTube URL, or Spotify URL.",
        }),
        ApiQuery({
            name: "subsection",
            required: false,
            isArray: true,
            description:
                "Subsection `name` (same normalization as on create). Same semantics as video `label` filter.",
        }),
        ApiQuery({ name: "page", required: false, type: Number }),
        ApiQuery({ name: "limit", required: false, type: Number }),
        ApiQuery({ name: "sort", required: false, type: String }),
        ApiOkResponse({
            description: "Paginated list",
            type: QueryYouthEducationContentPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiUpdateYouthEducationContent() {
    return applyDecorators(
        ApiOperation({
            summary: "Update content",
            description:
                "multipart: optional `file`, `driveFileId` (Drive resumable flow, video only; mutually exclusive with `file`), `youtubeUrl`, `spotifyUrl`, `translations`. Optional `subsections` (JSON array): if sent (including `[]`), replaces all subsections; omit to keep current. New names create subsections first, then associate.",
        }),
        ApiBody({ type: UpdateYouthEducationContentDTO }),
        ApiOkResponse({ description: "OK", type: GetYouthEducationContentResponseDTO }),
        ...commonApiErrorResponses()
    );
}

export function ApiDeleteYouthEducationContent() {
    return applyDecorators(
        ApiOperation({ summary: "Delete content, translations, and stored file if any" }),
        ApiNoContentResponse({ description: "Deleted" }),
        ...commonApiErrorResponses()
    );
}
