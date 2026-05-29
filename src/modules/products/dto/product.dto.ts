import {
    IsNotEmpty,
    IsNumber,
    IsObject,
    IsOptional,
    IsString,
    IsUUID,
} from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { parseMultipartJsonField } from "src/helpers/parse-multipart-json";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { ProductDetails } from "../mappers/product.mapper";

export class CreateProductDTO {
    @ApiProperty({ example: 99.99 })
    @IsNotEmpty()
    @IsNumber()
    @Transform(({ value }) => parseFloat(value))
    price: number;

    @ApiProperty({ example: 100 })
    @IsNotEmpty()
    @IsNumber()
    @Transform(({ value }) => parseInt(value, 10))
    stock: number;

    @ApiProperty({
        type: "string",
        format: "binary",
        description: "Product image file",
        required: false,
    })
    image?: any;

    @ApiProperty({
        example: {
            en: { description: "Product description in English" },
            es: { description: "Product description (Spanish locale)" },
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

export class UpdateProductDTO {
    @ApiProperty({ example: 99.99, required: false })
    @IsOptional()
    @IsNumber()
    @Transform(({ value }) => (value ? parseFloat(value) : undefined))
    price?: number;

    @ApiProperty({ example: 100, required: false })
    @IsOptional()
    @IsNumber()
    @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
    stock?: number;

    @ApiProperty({
        type: "string",
        format: "binary",
        description: "Product image file",
        required: false,
    })
    image?: any;

    @ApiProperty({
        example: {
            en: { description: "Product description in English" },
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

export class GetProductResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: 99.99 })
    @IsNotEmpty()
    @IsNumber()
    price: number;

    @ApiProperty({ example: 100 })
    @IsNotEmpty()
    @IsNumber()
    stock: number;

    @ApiProperty({ example: "13CvN7rmCcdcl63h-NSIOrAT95HoIHvE7", nullable: true })
    @IsOptional()
    @IsString()
    imageFileId: string | null;

    @ApiProperty({ example: "data:image/jpeg;base64,...", nullable: true, required: false })
    @IsOptional()
    @IsString()
    imageUrl?: string;

    @ApiProperty({
        example: {
            en: { description: "Product description in English" },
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

    static fromProductDetails(productDetails: ProductDetails): GetProductResponseDTO {
        const dto = new GetProductResponseDTO();
        dto.id = productDetails.id;
        dto.price = productDetails.price;
        dto.stock = productDetails.stock;
        dto.imageFileId = productDetails.imageFileId;
        dto.imageUrl = productDetails.imageUrl;
        dto.translations = productDetails.translations;
        dto.created_at = productDetails.created_at;
        dto.updated_at = productDetails.updated_at;
        return dto;
    }
}

class ProductsPaginationMetaDTO {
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

    static fromParams(total: number, pagination: PaginationQueryDTO): ProductsPaginationMetaDTO {
        const paginationMetaDTO = new ProductsPaginationMetaDTO();
        paginationMetaDTO.total = total;
        paginationMetaDTO.page = pagination.page;
        paginationMetaDTO.limit = pagination.limit;
        paginationMetaDTO.totalPages = Math.ceil(total / pagination.limit);
        return paginationMetaDTO;
    }
}

export class QueryProductsPaginatedResponseDTO {
    @ApiProperty({ type: [GetProductResponseDTO] })
    data: GetProductResponseDTO[];

    @ApiProperty({ type: ProductsPaginationMetaDTO })
    meta: ProductsPaginationMetaDTO;

    static fromEntity(
        products: ProductDetails[],
        total: number,
        pagination: PaginationQueryDTO
    ): QueryProductsPaginatedResponseDTO {
        const dto = new QueryProductsPaginatedResponseDTO();
        dto.data = products.map(product => GetProductResponseDTO.fromProductDetails(product));
        dto.meta = ProductsPaginationMetaDTO.fromParams(total, pagination);
        return dto;
    }
}
