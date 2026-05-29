import {
    IsEnum,
    IsInt,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    IsUrl,
    IsUUID,
} from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { ValidateIf } from "class-validator";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { Currency } from "../../shared/enums/currency.enum";
import { CoverType } from "../enums/cover-type.enum";
import { BibliographyDetails } from "../mappers/bibliography.mapper";

export class CreateBibliographyDTO {
    @ApiProperty({ example: "Antarctic Research Guide" })
    @IsNotEmpty()
    @IsString()
    title: string;

    @ApiProperty({ example: "John Smith" })
    @IsNotEmpty()
    @IsString()
    author: string;

    @ApiProperty({
        example: "A comprehensive guide to Antarctic research",
        nullable: true,
        required: false,
    })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({
        type: "string",
        format: "binary",
        description: "Book cover image file",
        required: false,
    })
    bookCover?: any;

    @ApiProperty({
        example: "https://example.com/cover.jpg or data:image/jpeg;base64,...",
        nullable: true,
        required: false,
    })
    @IsOptional()
    @ValidateIf((_, v) => typeof v === "string" && !v.startsWith("data:"))
    @IsUrl()
    bookCoverUrl?: string;

    @ApiProperty({ example: CoverType.FILE, enum: CoverType, nullable: true, required: false })
    @IsOptional()
    @IsEnum(CoverType)
    coverType?: CoverType;

    @ApiProperty({ example: "https://mercadolibre.com.ar/item/123" })
    @IsNotEmpty()
    @IsUrl()
    link: string;

    @ApiProperty({ example: 29.99 })
    @IsNotEmpty()
    @IsNumber()
    @Transform(({ value }) => parseFloat(value))
    price: number;

    @ApiProperty({ example: Currency.USD, enum: Currency })
    @IsNotEmpty()
    @IsEnum(Currency)
    currency: Currency;

    @ApiProperty({ example: "978-0-123456-78-9", nullable: true, required: false })
    @IsOptional()
    @IsString()
    isbn?: string;

    @ApiProperty({ example: 2024, nullable: true, required: false })
    @IsOptional()
    @IsInt()
    @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
    year?: number;

    @ApiProperty({ example: 350, nullable: true, required: false })
    @IsOptional()
    @IsInt()
    @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
    pages?: number;
}

export class UpdateBibliographyDTO {
    @ApiProperty({ example: "Antarctic Research Guide", required: false })
    @IsOptional()
    @IsString()
    title?: string;

    @ApiProperty({ example: "John Smith", required: false })
    @IsOptional()
    @IsString()
    author?: string;

    @ApiProperty({
        example: "A comprehensive guide to Antarctic research",
        nullable: true,
        required: false,
    })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({
        type: "string",
        format: "binary",
        description: "Book cover image file",
        required: false,
    })
    bookCover?: any;

    @ApiProperty({
        example: "https://example.com/cover.jpg or data:image/jpeg;base64,...",
        nullable: true,
        required: false,
    })
    @IsOptional()
    @ValidateIf((_, v) => typeof v === "string" && !v.startsWith("data:"))
    @IsUrl()
    bookCoverUrl?: string;

    @ApiProperty({ example: CoverType.FILE, enum: CoverType, nullable: true, required: false })
    @IsOptional()
    @IsEnum(CoverType)
    coverType?: CoverType;

    @ApiProperty({ example: "https://mercadolibre.com.ar/item/123", required: false })
    @IsOptional()
    @IsUrl()
    link?: string;

    @ApiProperty({ example: 29.99, required: false })
    @IsOptional()
    @IsNumber()
    @Transform(({ value }) =>
        value === undefined || value === ""
            ? undefined
            : typeof value === "number"
              ? value
              : parseFloat(String(value))
    )
    price?: number;

    @ApiProperty({ example: Currency.USD, enum: Currency, required: false })
    @IsOptional()
    @IsEnum(Currency)
    currency?: Currency;

    @ApiProperty({ example: "978-0-123456-78-9", nullable: true, required: false })
    @IsOptional()
    @IsString()
    isbn?: string;

    @ApiProperty({ example: 2024, nullable: true, required: false })
    @IsOptional()
    @IsInt()
    @Transform(({ value }) =>
        value === undefined || value === ""
            ? undefined
            : typeof value === "number"
              ? value
              : parseInt(String(value), 10)
    )
    year?: number;

    @ApiProperty({ example: 350, nullable: true, required: false })
    @IsOptional()
    @IsInt()
    @Transform(({ value }) =>
        value === undefined || value === ""
            ? undefined
            : typeof value === "number"
              ? value
              : parseInt(String(value), 10)
    )
    pages?: number;
}

export class GetBibliographyResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: "Antarctic Research Guide" })
    @IsNotEmpty()
    @IsString()
    title: string;

    @ApiProperty({ example: "John Smith" })
    @IsNotEmpty()
    @IsString()
    author: string;

    @ApiProperty({ example: "A comprehensive guide to Antarctic research", nullable: true })
    @IsOptional()
    @IsString()
    description: string | null;

    @ApiProperty({ example: "13CvN7rmCcdcl63h-NSIOrAT95HoIHvE7", nullable: true })
    @IsOptional()
    @IsString()
    bookCoverFileId: string | null;

    @ApiProperty({ example: "https://example.com/cover.jpg", nullable: true })
    @IsOptional()
    @IsUrl()
    book_cover_url: string | null;

    @ApiProperty({ example: "data:image/jpeg;base64,...", nullable: true, required: false })
    @IsOptional()
    @IsString()
    bookCoverUrl?: string;

    @ApiProperty({ example: CoverType.FILE, enum: CoverType, nullable: true })
    @IsOptional()
    @IsEnum(CoverType)
    cover_type: CoverType | null;

    @ApiProperty({ example: "https://mercadolibre.com.ar/item/123" })
    @IsNotEmpty()
    @IsUrl()
    link: string;

    @ApiProperty({ example: 29.99 })
    @IsNotEmpty()
    @IsNumber()
    price: number;

    @ApiProperty({ example: Currency.USD, enum: Currency })
    @IsNotEmpty()
    @IsEnum(Currency)
    currency: Currency;

    @ApiProperty({ example: "978-0-123456-78-9", nullable: true })
    @IsOptional()
    @IsString()
    isbn: string | null;

    @ApiProperty({ example: 2024, nullable: true })
    @IsOptional()
    @IsInt()
    year: number | null;

    @ApiProperty({ example: 350, nullable: true })
    @IsOptional()
    @IsInt()
    pages: number | null;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    created_at: Date;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    updated_at: Date;

    static fromBibliographyDetails(
        bibliographyDetails: BibliographyDetails
    ): GetBibliographyResponseDTO {
        const dto = new GetBibliographyResponseDTO();
        dto.id = bibliographyDetails.id;
        dto.title = bibliographyDetails.title;
        dto.author = bibliographyDetails.author;
        dto.description = bibliographyDetails.description;
        dto.bookCoverFileId = bibliographyDetails.bookCoverFileId;
        dto.book_cover_url = bibliographyDetails.book_cover_url;
        dto.bookCoverUrl = bibliographyDetails.bookCoverUrl;
        dto.cover_type = bibliographyDetails.cover_type as CoverType | null;
        dto.link = bibliographyDetails.link;
        dto.price = bibliographyDetails.price;
        dto.currency = bibliographyDetails.currency as Currency;
        dto.isbn = bibliographyDetails.isbn;
        dto.year = bibliographyDetails.year;
        dto.pages = bibliographyDetails.pages;
        dto.created_at = bibliographyDetails.created_at;
        dto.updated_at = bibliographyDetails.updated_at;
        return dto;
    }
}

class BibliographyPaginationMetaDTO {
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
    ): BibliographyPaginationMetaDTO {
        const paginationMetaDTO = new BibliographyPaginationMetaDTO();
        paginationMetaDTO.total = total;
        paginationMetaDTO.page = pagination.page;
        paginationMetaDTO.limit = pagination.limit;
        paginationMetaDTO.totalPages = Math.ceil(total / pagination.limit);
        return paginationMetaDTO;
    }
}

export class QueryBibliographyPaginatedResponseDTO {
    @ApiProperty({ type: [GetBibliographyResponseDTO] })
    data: GetBibliographyResponseDTO[];

    @ApiProperty({ type: BibliographyPaginationMetaDTO })
    meta: BibliographyPaginationMetaDTO;

    static fromEntity(
        bibliography: BibliographyDetails[],
        total: number,
        pagination: PaginationQueryDTO
    ): QueryBibliographyPaginatedResponseDTO {
        const dto = new QueryBibliographyPaginatedResponseDTO();
        dto.data = bibliography.map(bib => GetBibliographyResponseDTO.fromBibliographyDetails(bib));
        dto.meta = BibliographyPaginationMetaDTO.fromParams(total, pagination);
        return dto;
    }
}
