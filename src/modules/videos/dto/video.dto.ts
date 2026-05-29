import {
    IsArray,
    IsDateString,
    IsNotEmpty,
    IsNumber,
    IsObject,
    IsOptional,
    IsString,
    IsUrl,
    IsUUID,
    Matches,
    MaxLength,
} from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { parseMultipartJsonField } from "src/helpers/parse-multipart-json";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { VideoDetails } from "../mappers/video.mapper";

function transformJsonArrayOrUndefined(value: unknown): unknown {
    if (value == null || value === "") {
        return undefined;
    }
    if (typeof value === "string") {
        try {
            return JSON.parse(value);
        } catch {
            return value;
        }
    }
    return value;
}

const SPOTIFY_OPEN_URL_RE =
    /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{0,5}\/)?(episode|show|track)\/[a-zA-Z0-9]+(?:\?.*)?$/i;

export class CreateVideoDTO {
    @ApiProperty({
        example: "https://youtube.com/watch?v=...",
        nullable: true,
        required: false,
        description:
            'YouTube URL. Mutually exclusive with `spotifyUrl`, the uploaded file in "file", and `driveFileId`.',
    })
    @IsOptional()
    @IsUrl()
    youtubeUrl?: string;

    @ApiProperty({
        example: "https://open.spotify.com/episode/...",
        nullable: true,
        required: false,
        description:
            "Spotify open URL (episode, show, or track). Mutually exclusive with `youtubeUrl`, `file`, and `driveFileId`.",
    })
    @IsOptional()
    @Transform(({ value }) => {
        if (value == null || value === "") return undefined;
        return typeof value === "string" ? value.trim() : value;
    })
    @IsString()
    @MaxLength(2048)
    @Matches(SPOTIFY_OPEN_URL_RE, {
        message: "spotifyUrl must be a valid open.spotify.com link (episode, show, or track)",
    })
    spotifyUrl?: string;

    @ApiProperty({
        type: "string",
        format: "binary",
        description:
            "Video file (multipart). Mutually exclusive with youtubeUrl, spotifyUrl, and driveFileId.",
        required: false,
    })
    file?: any;

    @ApiProperty({
        required: false,
        description:
            "Google Drive file id after completing PUT to `POST /files/google-drive/resumable-session`. Mutually exclusive with `file`, `youtubeUrl`, and `spotifyUrl`. Only when storage is Google Drive.",
    })
    @IsOptional()
    @IsString()
    @MaxLength(128)
    @Matches(/^[a-zA-Z0-9_-]+$/, { message: "driveFileId has invalid characters" })
    driveFileId?: string;

    @ApiProperty({
        example: {
            en: { title: "Video title", description: "Video description in English" },
            es: {
                title: "Video title (Spanish locale)",
                description: "Video description (Spanish locale)",
            },
        },
        description: "Include at least `title` (and optionally `description`, etc.) per language.",
    })
    @IsNotEmpty()
    @IsObject()
    @Transform(({ value }) => parseMultipartJsonField(value))
    translations: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };

    @ApiProperty({
        example: ["Documentary", "School project"],
        required: false,
        description:
            "Optional label names. Normalized (first letter uppercase, rest lowercase). Non-existent labels are created before the video. Omit or empty = no labels.",
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @MaxLength(200, { each: true })
    @Transform(({ value }) => transformJsonArrayOrUndefined(value))
    labels?: string[];

    @ApiProperty({
        example: "2026-05-15",
        description:
            "Publication date (YYYY-MM-DD or ISO). Stored as calendar date in Argentina (UTC+3 offset).",
    })
    @IsNotEmpty()
    @IsDateString()
    @Transform(({ value }) => {
        if (!value) {
            return undefined;
        }
        const s = String(value).trim();
        return s === "" ? undefined : s;
    })
    publishedAt: string;
}

export class UpdateVideoDTO {
    @ApiProperty({ example: "https://youtube.com/watch?v=...", nullable: true, required: false })
    @IsOptional()
    @IsUrl()
    youtubeUrl?: string;

    @ApiProperty({
        example: "https://open.spotify.com/episode/...",
        nullable: true,
        required: false,
        description:
            "Spotify open URL. If set, replaces YouTube URL and clears any stored video file. Mutually exclusive with `file` and `driveFileId` in the same request.",
    })
    @IsOptional()
    @Transform(({ value }) => {
        if (value == null || value === "") return undefined;
        return typeof value === "string" ? value.trim() : value;
    })
    @IsString()
    @MaxLength(2048)
    @Matches(SPOTIFY_OPEN_URL_RE, {
        message: "spotifyUrl must be a valid open.spotify.com link (episode, show, or track)",
    })
    spotifyUrl?: string;

    @ApiProperty({
        type: "string",
        format: "binary",
        description: "New video file. If sent, any previous YouTube or Spotify URL is cleared.",
        required: false,
    })
    file?: any;

    @ApiProperty({
        required: false,
        description:
            "Replacement video already uploaded to Google Drive (same resumable flow as create). Mutually exclusive with multipart `file`.",
    })
    @IsOptional()
    @IsString()
    @MaxLength(128)
    @Matches(/^[a-zA-Z0-9_-]+$/, { message: "driveFileId has invalid characters" })
    driveFileId?: string;

    @ApiProperty({
        example: {
            en: { title: "Title", description: "Video description in English" },
        },
        required: false,
        description: "Updates title/description per language (same keys as on create).",
    })
    @IsOptional()
    @IsObject()
    @Transform(({ value }) => parseMultipartJsonField(value))
    translations?: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };

    @ApiProperty({
        example: ["Documentary"],
        required: false,
        description:
            "If sent (including `[]`), replaces all labels. Same normalization and get-or-create as on create. Omit to leave labels unchanged.",
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @MaxLength(200, { each: true })
    @Transform(({ value }) => transformJsonArrayOrUndefined(value))
    labels?: string[];

    @ApiProperty({
        example: "2026-05-15",
        required: false,
        description: "Publication date (YYYY-MM-DD or ISO).",
    })
    @IsOptional()
    @IsDateString()
    @Transform(({ value }) => {
        if (!value) {
            return undefined;
        }
        const s = String(value).trim();
        return s === "" ? undefined : s;
    })
    publishedAt?: string;
}

/** Item returned by GET /videos/labels (unpaginated; for selects / filters). Not translatable. */
export class VideoLabelListItemDTO {
    @ApiProperty()
    id: string;

    @ApiProperty({ example: "Documentary" })
    name: string;
}

export class GetVideoResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: "https://youtube.com/watch?v=...", nullable: true })
    @IsOptional()
    @IsUrl()
    youtube_url: string | null;

    @ApiProperty({
        example: "https://open.spotify.com/episode/...",
        nullable: true,
        description: "Spotify open URL when the item is audio from Spotify (episode/show/track).",
    })
    @IsOptional()
    @IsString()
    spotify_url: string | null;

    @ApiProperty({ example: "13CvN7rmCcdcl63h-NSIOrAT95HoIHvE7", nullable: true })
    @IsOptional()
    @IsString()
    fileId: string | null;

    @ApiProperty({
        nullable: true,
        required: false,
        deprecated: true,
        description: "No longer populated. Use `GET /videos/:id/media` for file-backed playback.",
    })
    @IsOptional()
    @IsString()
    fileUrl?: string;

    @ApiProperty({
        example: {
            en: { description: "Video description in English" },
        },
    })
    @IsNotEmpty()
    @IsObject()
    @Transform(({ value }) => parseMultipartJsonField(value))
    translations: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };

    @ApiProperty({
        example: [{ id: "label-id-1", name: "Documentary" }],
        description: "May be empty if the video has no labels.",
    })
    @IsArray()
    labels: { id: string; name: string }[];

    @ApiProperty({ example: "2026-05-15T03:00:00.000Z", nullable: true })
    published_at: Date | null;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    created_at: Date;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    updated_at: Date;

    static fromVideoDetails(videoDetails: VideoDetails): GetVideoResponseDTO {
        const dto = new GetVideoResponseDTO();
        dto.id = videoDetails.id;
        dto.youtube_url = videoDetails.youtube_url;
        dto.spotify_url = videoDetails.spotify_url;
        dto.fileId = videoDetails.fileId;
        dto.fileUrl = videoDetails.fileUrl ?? null;
        dto.translations = videoDetails.translations;
        dto.labels = videoDetails.labels;
        dto.published_at = videoDetails.published_at ?? null;
        dto.created_at = videoDetails.created_at;
        dto.updated_at = videoDetails.updated_at;
        return dto;
    }
}

class VideosPaginationMetaDTO {
    @ApiProperty({ example: 7, description: "Total number of items" })
    @IsNumber()
    total: number;

    @ApiProperty({ example: 1, description: "Current page number" })
    @IsNumber()
    page: number;

    @ApiProperty({ example: 10, description: "Items per page" })
    @IsNumber()
    limit: number;

    @ApiProperty({ example: 2, description: "Total number of pages" })
    @IsNumber()
    totalPages: number;

    static fromParams(total: number, pagination: PaginationQueryDTO): VideosPaginationMetaDTO {
        const paginationMetaDTO = new VideosPaginationMetaDTO();
        paginationMetaDTO.total = total;
        paginationMetaDTO.page = pagination.page;
        paginationMetaDTO.limit = pagination.limit;
        paginationMetaDTO.totalPages = Math.ceil(total / pagination.limit);
        return paginationMetaDTO;
    }
}

export class QueryVideosPaginatedResponseDTO {
    @ApiProperty({ type: [GetVideoResponseDTO] })
    data: GetVideoResponseDTO[];

    @ApiProperty({ type: VideosPaginationMetaDTO })
    meta: VideosPaginationMetaDTO;

    static fromEntity(
        videos: VideoDetails[],
        total: number,
        pagination: PaginationQueryDTO
    ): QueryVideosPaginatedResponseDTO {
        const dto = new QueryVideosPaginatedResponseDTO();
        dto.data = videos.map(video => GetVideoResponseDTO.fromVideoDetails(video));
        dto.meta = VideosPaginationMetaDTO.fromParams(total, pagination);
        return dto;
    }
}
