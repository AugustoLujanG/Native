import {
    IsArray,
    IsEnum,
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
import { YouthEducationContentType } from "../enums/youth-education-content-type.enum";
import { YouthEducationContentDetails } from "../mappers/youth-education-content.mapper";

const SPOTIFY_OPEN_URL_RE =
    /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{0,5}\/)?(episode|show|track)\/[a-zA-Z0-9]+(?:\?.*)?$/i;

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

export class CreateYouthEducationContentDTO {
    @ApiProperty({
        enum: YouthEducationContentType,
        example: YouthEducationContentType.IMAGE,
        description:
            "IMAGE, VIDEO_FILE, YOUTUBE, or SPOTIFY (open.spotify.com episode/show/track).",
    })
    @IsNotEmpty()
    @IsEnum(YouthEducationContentType)
    contentType: YouthEducationContentType;

    @ApiProperty({
        example: "https://youtube.com/watch?v=...",
        nullable: true,
        required: false,
        description:
            "Required when contentType is YOUTUBE. Mutually exclusive with `spotifyUrl` and `file`.",
    })
    @IsOptional()
    @IsUrl()
    youtubeUrl?: string;

    @ApiProperty({
        example: "https://open.spotify.com/episode/...",
        nullable: true,
        required: false,
        description:
            "Required when contentType is SPOTIFY. Mutually exclusive with `youtubeUrl` and `file`.",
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
            "Required for IMAGE. For VIDEO_FILE, use this or `driveFileId` (not both). Mutually exclusive with `youtubeUrl` / `spotifyUrl` when contentType is YOUTUBE or SPOTIFY.",
        required: false,
    })
    file?: any;

    @ApiProperty({
        required: false,
        description:
            "Google Drive file id after `POST /files/google-drive/resumable-session` (same as videos). Only when `contentType` is VIDEO_FILE. Mutually exclusive with multipart `file`. Not for YOUTUBE or SPOTIFY.",
    })
    @IsOptional()
    @IsString()
    @MaxLength(128)
    @Matches(/^[a-zA-Z0-9_-]+$/, { message: "driveFileId has invalid characters" })
    driveFileId?: string;

    @ApiProperty({
        example: {
            en: {
                title: "Title",
                subtitle: "Optional subtitle",
                content: "Body text…",
            },
        },
        description:
            "Per language: `title`, optional `subtitle`, and `content` (translation keys).",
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
        example: ["School projects", "Student publications"],
        required: false,
        description:
            "Optional subsection names. Normalized (first letter uppercase, rest lowercase). Created before the content if missing. Omit or empty = none.",
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @MaxLength(200, { each: true })
    @Transform(({ value }) => transformJsonArrayOrUndefined(value))
    subsections?: string[];
}

export class UpdateYouthEducationContentDTO {
    @ApiProperty({ enum: YouthEducationContentType, required: false })
    @IsOptional()
    @IsEnum(YouthEducationContentType)
    contentType?: YouthEducationContentType;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsUrl()
    youtubeUrl?: string;

    @ApiProperty({
        example: "https://open.spotify.com/episode/...",
        required: false,
        description: "When set, switches content to SPOTIFY and clears stored file / YouTube URL.",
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

    @ApiProperty({ type: "string", format: "binary", required: false })
    file?: any;

    @ApiProperty({
        required: false,
        description:
            "Replacement video from Google Drive (same resumable flow as videos). Mutually exclusive with multipart `file`. Only for video file content.",
    })
    @IsOptional()
    @IsString()
    @MaxLength(128)
    @Matches(/^[a-zA-Z0-9_-]+$/, { message: "driveFileId has invalid characters" })
    driveFileId?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsObject()
    @Transform(({ value }) => parseMultipartJsonField(value))
    translations?: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };

    @ApiProperty({
        example: ["Art gallery"],
        required: false,
        description:
            "If sent (including `[]`), replaces all subsections. Same normalization and get-or-create as on create. Omit to leave unchanged.",
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @MaxLength(200, { each: true })
    @Transform(({ value }) => transformJsonArrayOrUndefined(value))
    subsections?: string[];
}

/** Item from GET /youth-education-content/subsections — not translatable. */
export class SubsectionListItemDTO {
    @ApiProperty()
    id: string;

    @ApiProperty({ example: "School projects" })
    name: string;
}

export class GetYouthEducationContentResponseDTO {
    @ApiProperty()
    @IsUUID()
    id: string;

    @ApiProperty({ enum: YouthEducationContentType })
    contentType: YouthEducationContentType;

    @ApiProperty({ nullable: true })
    youtube_url: string | null;

    @ApiProperty({ nullable: true })
    spotify_url: string | null;

    @ApiProperty({ nullable: true })
    fileId: string | null;

    @ApiProperty({
        required: false,
        description:
            "Present only for IMAGE (base64 data URL). Omitted for VIDEO_FILE — use GET `.../:id/media` and `.../:id/thumbnail`.",
    })
    fileUrl?: string;

    @ApiProperty()
    translations: Record<string, Record<string, string>>;

    @ApiProperty({ type: [SubsectionListItemDTO], description: "May be empty." })
    subsections: SubsectionListItemDTO[];

    @ApiProperty()
    created_at: Date;

    @ApiProperty()
    updated_at: Date;

    static fromDetails(d: YouthEducationContentDetails): GetYouthEducationContentResponseDTO {
        const dto = new GetYouthEducationContentResponseDTO();

        dto.id = d.id;
        dto.contentType = d.contentType;
        dto.fileId = d.fileId;
        dto.fileUrl = d.fileUrl;
        dto.spotify_url = d.spotify_url;
        dto.subsections = d.subsections;
        dto.translations = d.translations;
        dto.youtube_url = d.youtube_url;
        dto.created_at = d.created_at;
        dto.updated_at = d.updated_at;

        return dto;
    }
}

class YouthEducationPaginationMetaDTO {
    @ApiProperty()
    @IsNumber()
    total: number;

    @ApiProperty()
    @IsNumber()
    page: number;

    @ApiProperty()
    @IsNumber()
    limit: number;

    @ApiProperty()
    @IsNumber()
    totalPages: number;

    static fromParams(
        total: number,
        pagination: PaginationQueryDTO
    ): YouthEducationPaginationMetaDTO {
        const m = new YouthEducationPaginationMetaDTO();

        m.total = total;
        m.page = pagination.page;
        m.limit = pagination.limit;
        m.totalPages = Math.ceil(total / pagination.limit);

        return m;
    }
}

export class QueryYouthEducationContentPaginatedResponseDTO {
    @ApiProperty({ type: [GetYouthEducationContentResponseDTO] })
    data: GetYouthEducationContentResponseDTO[];

    @ApiProperty({ type: YouthEducationPaginationMetaDTO })
    meta: YouthEducationPaginationMetaDTO;

    static fromEntity(
        items: YouthEducationContentDetails[],
        total: number,
        pagination: PaginationQueryDTO
    ): QueryYouthEducationContentPaginatedResponseDTO {
        const dto = new QueryYouthEducationContentPaginatedResponseDTO();

        dto.data = items.map(GetYouthEducationContentResponseDTO.fromDetails);
        dto.meta = YouthEducationPaginationMetaDTO.fromParams(total, pagination);

        return dto;
    }
}
