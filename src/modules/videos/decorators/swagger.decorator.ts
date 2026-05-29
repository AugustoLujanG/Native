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
    CreateVideoDTO,
    GetVideoResponseDTO,
    QueryVideosPaginatedResponseDTO,
    UpdateVideoDTO,
    VideoLabelListItemDTO,
} from "../dto/video.dto";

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

export function ApiCreateVideo() {
    return applyDecorators(
        ApiOperation({
            summary: "Create video",
            description:
                "Exactly one source: YouTube (`youtubeUrl`), Spotify (`spotifyUrl` open.spotify.com episode/show/track), multipart `file`, or `driveFileId`. `translations` must include `title` per language. Optional `labels` (JSON array of strings): normalized names; missing labels are created first, then associated. Omit or `[]` for no labels.",
        }),

        ApiBody({ type: CreateVideoDTO }),
        ApiCreatedResponse({
            description: "Video created successfully",
            type: GetVideoResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetAllVideoLabels() {
    return applyDecorators(
        ApiOperation({
            summary: "List all video labels",
            description:
                "Unpaginated. `id` and `name` only (not translatable). Use for dropdowns and the `label` query filter.",
        }),
        ApiExtraModels(VideoLabelListItemDTO),
        ApiOkResponse({
            description: "List of labels with id and name",
            type: VideoLabelListItemDTO,
            isArray: true,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetVideo() {
    return applyDecorators(
        ApiOperation({
            summary: "Get video",
            description:
                "Metadata and translations only. For file-backed videos, stream bytes with `GET .../videos/:id/media` (do not embed base64 in JSON).",
        }),
        ApiExtraModels(GetVideoResponseDTO),
        ApiOkResponse({
            description: "Video retrieved successfully",
            type: GetVideoResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetVideoMedia() {
    return applyDecorators(
        ApiOperation({
            summary: "Stream uploaded video file",
            description:
                "Returns the stored file bytes (e.g. for `<video src>` through a BFF). Not used for YouTube-only videos.",
        }),
        ApiProduces("video/mp4"),
        ApiOkResponse({
            description: "Video binary",
            schema: { type: "string", format: "binary" },
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetVideoThumbnail() {
    return applyDecorators(
        ApiOperation({
            summary: "Redirect to Drive-generated thumbnail",
            description:
                "302 to Google Drive’s `thumbnailLink` (short-lived). 404 if the video has no file, the file is missing, or Drive has not produced a preview yet. Storage must be Google Drive.",
        }),
        ApiProduces("image/jpeg", "image/png", "image/webp"),
        ApiResponse({
            status: 302,
            description: "Redirect to the thumbnail image URL (Location header).",
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetAllVideos() {
    return applyDecorators(
        ApiOperation({
            summary: "Query videos",
            description:
                "`q`: title (translation key `title`) OR `youtube_url` (ILIKE). `label` repeated or CSV: OR on stored label `name` (normalized). `label` and `q` are combined with AND. With no `q` or `label`, all videos are returned (each with its `labels` array, possibly empty).",
        }),
        ApiQuery({
            name: "q",
            required: false,
            description: "Search: video title (translation key `title`) or YouTube URL.",
        }),
        ApiQuery({
            name: "label",
            required: false,
            isArray: true,
            description:
                "Label `name` (same normalization as on create). `label=a&label=b` or `label=a,b`: videos with at least one of those labels.",
        }),
        ApiQuery({
            name: "youtubeUrl",
            type: String,
            required: false,
            description: "Structured filter on YouTube (parseQuery, e.g. youtubeUrl_ilike).",
        }),
        ApiQuery({
            name: "createdAt_gte",
            type: String,
            required: false,
            description: "Created after date (ISO format)",
        }),
        ApiQuery({
            name: "createdAt_lte",
            type: String,
            required: false,
            description: "Created before date (ISO format)",
        }),
        ApiQuery({
            name: "publishedAt_gte",
            type: String,
            required: false,
            description: "Published after date (ISO format)",
        }),
        ApiQuery({
            name: "publishedAt_lte",
            type: String,
            required: false,
            description: "Published before date (ISO format)",
        }),
        ApiQuery({
            name: "catalogSection",
            type: String,
            required: false,
            description:
                "`video`: YouTube or file-backed entries (excludes Spotify-only rows). `spotify`: Spotify-only (no YouTube URL and no file).",
        }),
        ApiQuery({
            name: "page",
            type: Number,
            required: false,
            description: "Page number for pagination",
        }),
        ApiQuery({ name: "limit", type: Number, required: false, description: "Items per page" }),
        ApiQuery({
            name: "sort",
            type: String,
            required: false,
            description: "Sort field:direction (e.g., publishedAt:DESC, createdAt:DESC)",
        }),
        ApiOkResponse({
            description: "List of videos matching the query with pagination metadata",
            type: QueryVideosPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiUpdateVideo() {
    return applyDecorators(
        ApiOperation({
            summary: "Update video",
            description:
                "multipart: optional `file` / `youtubeUrl` / `spotifyUrl`, `translations`. Optional `labels` (JSON array): if sent (including `[]`), replaces all labels; omit to keep current. New names create labels first, then associate.",
        }),

        ApiBody({ type: UpdateVideoDTO }),
        ApiOkResponse({
            description: "Video updated successfully",
            type: GetVideoResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiDeleteVideo() {
    return applyDecorators(
        ApiOperation({
            summary: "Delete video",
            description: "Deletes translations, stored file (if any), and the record.",
        }),
        ApiNoContentResponse({
            description: "Video deleted successfully",
        }),
        ...commonApiErrorResponses()
    );
}
