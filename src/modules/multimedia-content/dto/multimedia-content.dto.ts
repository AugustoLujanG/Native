import {
    IsDateString,
    IsEnum,
    IsNotEmpty,
    IsNumber,
    IsObject,
    IsOptional,
    IsString,
    IsUrl,
    IsUUID,
    ValidateIf,
} from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { parseMultipartJsonField } from "src/helpers/parse-multipart-json";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { MultimediaType } from "../enums/multimedia-type.enum";
import { MultimediaContentDetails } from "../mappers/multimedia-content.mapper";

export class CreateMultimediaContentDTO {
    @ApiProperty({
        type: "string",
        format: "binary",
        description:
            'Multimedia file (image or video). Required unless "externalUrl" is set (link-only item).',
        required: false,
    })
    file?: any;

    @ApiProperty({
        example: "https://www.example.com/noticia",
        required: false,
        description:
            "When set, creates a link card without uploading a file (mutually exclusive with file in the same request).",
    })
    @IsOptional()
    @Transform(({ value }) => {
        if (!value) {
            return undefined;
        }
        const s = String(value).trim();
        return s === "" ? undefined : s;
    })
    @ValidateIf((_, v) => v && String(v).trim() !== "")
    @IsUrl({ require_protocol: true })
    externalUrl?: string;

    @ApiProperty({
        example: "2024-03-15",
        required: false,
        description:
            "Original publication date (YYYY-MM-DD or ISO). Recommended when externalUrl is set.",
    })
    @IsOptional()
    @Transform(({ value }) => {
        if (!value) {
            return undefined;
        }
        const s = String(value).trim();
        return s === "" ? undefined : s;
    })
    @ValidateIf((_, v) => v && String(v).trim() !== "")
    @IsDateString()
    publishedAt?: string;

    @ApiProperty({ example: MultimediaType.VIDEO, enum: MultimediaType })
    @IsNotEmpty()
    @IsEnum(MultimediaType)
    type: MultimediaType;

    @ApiProperty({
        example: {
            en: {
                title: "Title in English",
                subtitle: "Subtitle in English",
                content: "Content in English",
            },
            es: {
                title: "Title (Spanish locale)",
                subtitle: "Subtitle (Spanish locale)",
                content: "Content (Spanish locale)",
            },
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
}

export class UpdateMultimediaContentDTO {
    @ApiProperty({
        type: "string",
        format: "binary",
        description: "New file (image or video). Optional; if sent, replaces the previous one.",
        required: false,
    })
    file?: any;

    @ApiProperty({
        example: "https://www.example.com/noticia",
        required: false,
        description:
            'External article URL. Send "__clear__" to remove the link. Cannot be set while a file is still attached.',
    })
    @IsOptional()
    @IsString()
    @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
    externalUrl?: string;

    @ApiProperty({
        example: "2024-03-15",
        required: false,
        description: 'Publication date. Send "__clear__" to remove.',
    })
    @IsOptional()
    @IsString()
    @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
    publishedAt?: string;

    @ApiProperty({ example: MultimediaType.VIDEO, enum: MultimediaType, required: false })
    @IsOptional()
    @IsEnum(MultimediaType)
    type?: MultimediaType;

    @ApiProperty({
        example: {
            en: {
                title: "Title in English",
                subtitle: "Subtitle in English",
                content: "Content in English",
            },
        },
        required: false,
    })
    @IsOptional()
    @IsObject()
    @Transform(({ value }) => parseMultipartJsonField(value))
    translations?: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };
}

export class GetMultimediaContentResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: "13CvN7rmCcdcl63h-NSIOrAT95HoIHvE7", nullable: true })
    @IsOptional()
    @IsString()
    fileId: string | null;

    @ApiProperty({ example: "data:image/jpeg;base64,...", nullable: true, required: false })
    @IsOptional()
    @IsString()
    fileUrl?: string;

    @ApiProperty({ example: MultimediaType.VIDEO, enum: MultimediaType })
    @IsNotEmpty()
    @IsEnum(MultimediaType)
    type: MultimediaType;

    @ApiProperty({
        example: "https://partner.org/article",
        nullable: true,
        required: false,
        description: "Original publication URL when the item is a link card.",
    })
    @IsOptional()
    @IsString()
    externalUrl?: string | null;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z", nullable: true, required: false })
    @IsOptional()
    published_at: Date | null;

    @ApiProperty({
        example: {
            en: {
                title: "Title in English",
                subtitle: "Subtitle in English",
                content: "Content in English",
            },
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

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    created_at: Date;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    updated_at: Date;

    static fromMultimediaContentDetails(
        multimediaContentDetails: MultimediaContentDetails
    ): GetMultimediaContentResponseDTO {
        const dto = new GetMultimediaContentResponseDTO();

        dto.id = multimediaContentDetails.id;
        dto.externalUrl = multimediaContentDetails.externalUrl ?? null;
        dto.published_at = multimediaContentDetails.published_at ?? null;
        dto.fileId = multimediaContentDetails.fileId;
        dto.fileUrl = multimediaContentDetails.fileUrl;
        dto.translations = multimediaContentDetails.translations;
        dto.type = multimediaContentDetails.type as MultimediaType;
        dto.created_at = multimediaContentDetails.created_at;
        dto.updated_at = multimediaContentDetails.updated_at;

        return dto;
    }
}

class MultimediaContentPaginationMetaDTO {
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

    static fromParams(
        total: number,
        pagination: PaginationQueryDTO
    ): MultimediaContentPaginationMetaDTO {
        const paginationMetaDTO = new MultimediaContentPaginationMetaDTO();
        paginationMetaDTO.total = total;
        paginationMetaDTO.page = pagination.page;
        paginationMetaDTO.limit = pagination.limit;
        paginationMetaDTO.totalPages = Math.ceil(total / pagination.limit);
        return paginationMetaDTO;
    }
}

export class QueryMultimediaContentPaginatedResponseDTO {
    @ApiProperty({ type: [GetMultimediaContentResponseDTO] })
    data: GetMultimediaContentResponseDTO[];

    @ApiProperty({ type: MultimediaContentPaginationMetaDTO })
    meta: MultimediaContentPaginationMetaDTO;

    static fromEntity(
        multimediaContent: MultimediaContentDetails[],
        total: number,
        pagination: PaginationQueryDTO
    ): QueryMultimediaContentPaginatedResponseDTO {
        const dto = new QueryMultimediaContentPaginatedResponseDTO();
        dto.data = multimediaContent.map(content =>
            GetMultimediaContentResponseDTO.fromMultimediaContentDetails(content)
        );
        dto.meta = MultimediaContentPaginationMetaDTO.fromParams(total, pagination);
        return dto;
    }
}
