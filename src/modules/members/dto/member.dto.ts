import {
    IsArray,
    IsEnum,
    IsNotEmpty,
    IsNumber,
    IsObject,
    IsOptional,
    IsString,
    IsUUID,
    ValidateNested,
} from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { parseMultipartJsonField } from "src/helpers/parse-multipart-json";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { MemberType } from "../enums/member-type.enum";
import { MemberDetails } from "../mappers/member.mapper";

export class CreateMemberDTO {
    @ApiProperty({ example: MemberType.STAFF, enum: MemberType })
    @IsNotEmpty()
    @IsEnum(MemberType)
    type: MemberType;

    @ApiProperty({ example: "John Doe" })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({
        type: "string",
        format: "binary",
        description: "Member image file - Use the file picker to upload an image",
        required: false,
    })
    image?: any;

    @ApiProperty({
        example: {
            en: { position: "President", description: "Description in English" },
            es: {
                position: "President (Spanish locale)",
                description: "Description (Spanish locale)",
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

    @ApiProperty({
        example: 1,
        required: false,
        description:
            "Display order (lower numbers appear first). Must be unique. If not provided, will be assigned automatically as max(order) + 1.",
    })
    @IsOptional()
    @IsNumber()
    @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
    order?: number;
}

export class UpdateMemberDTO {
    @ApiProperty({ example: MemberType.STAFF, enum: MemberType, required: false })
    @IsOptional()
    @IsEnum(MemberType)
    type?: MemberType;

    @ApiProperty({ example: "John Doe", required: false })
    @IsOptional()
    @IsString()
    name?: string;

    @ApiProperty({
        type: "string",
        format: "binary",
        description: "Member image file - Use the file picker to upload an image (optional)",
        required: false,
    })
    image?: any;

    @ApiProperty({
        example: {
            en: { position: "President", description: "Description in English" },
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

    @ApiProperty({
        example: 1,
        required: false,
        description: "Display order (lower numbers appear first). Must be unique.",
    })
    @IsOptional()
    @IsNumber()
    @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
    order?: number;
}

export class CreateMemberResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: MemberType.STAFF, enum: MemberType })
    @IsNotEmpty()
    @IsEnum(MemberType)
    type: MemberType;

    @ApiProperty({ example: "John Doe" })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ example: "13CvN7rmCcdcl63h-NSIOrAT95HoIHvE7", nullable: true })
    @IsOptional()
    @IsString()
    imageFileId: string | null;

    @ApiProperty({ example: "data:image/jpeg;base64,...", nullable: true, required: false })
    @IsOptional()
    @IsString()
    imageUrl?: string;

    @ApiProperty({
        example: 1,
        required: false,
        description: "Display order (lower numbers appear first). Must be unique.",
    })
    @IsOptional()
    @IsNumber()
    @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
    order?: number;

    @ApiProperty({
        example: {
            en: { position: "President", description: "Description in English" },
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

    static fromMemberDetails(memberDetails: MemberDetails): CreateMemberResponseDTO {
        const dto = new CreateMemberResponseDTO();

        dto.id = memberDetails.id;
        dto.type = memberDetails.type as MemberType;
        dto.name = memberDetails.name;
        dto.imageFileId = memberDetails.imageFileId;
        dto.imageUrl = memberDetails.imageUrl;
        dto.translations = memberDetails.translations;
        dto.order = memberDetails.order;
        dto.created_at = memberDetails.created_at;
        dto.updated_at = memberDetails.updated_at;

        return dto;
    }
}

export class GetMemberResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: MemberType.STAFF, enum: MemberType })
    @IsNotEmpty()
    @IsEnum(MemberType)
    type: MemberType;

    @ApiProperty({ example: "John Doe" })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ example: "13CvN7rmCcdcl63h-NSIOrAT95HoIHvE7", nullable: true })
    @IsOptional()
    @IsString()
    imageFileId: string | null;

    @ApiProperty({ example: "data:image/jpeg;base64,...", nullable: true, required: false })
    @IsOptional()
    @IsString()
    imageUrl?: string;

    @ApiProperty({ example: 1, required: false })
    @IsOptional()
    @IsNumber()
    order?: number;

    @ApiProperty({
        example: {
            en: { position: "President", description: "Description in English" },
        },
    })
    @IsNotEmpty()
    @IsObject()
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

    static fromMemberDetails(memberDetails: MemberDetails): GetMemberResponseDTO {
        const dto = new GetMemberResponseDTO();
        dto.id = memberDetails.id;
        dto.type = memberDetails.type as MemberType;
        dto.name = memberDetails.name;
        dto.imageFileId = memberDetails.imageFileId;
        dto.imageUrl = memberDetails.imageUrl;
        dto.order = memberDetails.order;
        dto.translations = memberDetails.translations;
        dto.created_at = memberDetails.created_at;
        dto.updated_at = memberDetails.updated_at;
        return dto;
    }
}

class MembersPaginationMetaDTO {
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

    static fromParams(total: number, pagination: PaginationQueryDTO): MembersPaginationMetaDTO {
        const paginationMetaDTO = new MembersPaginationMetaDTO();
        paginationMetaDTO.total = total;
        paginationMetaDTO.page = pagination.page;
        paginationMetaDTO.limit = pagination.limit;
        paginationMetaDTO.totalPages = Math.ceil(total / pagination.limit);
        return paginationMetaDTO;
    }
}

export class QueryMembersPaginatedResponseDTO {
    @ApiProperty({ type: [GetMemberResponseDTO] })
    data: GetMemberResponseDTO[];

    @ApiProperty({ type: MembersPaginationMetaDTO })
    meta: MembersPaginationMetaDTO;

    static fromEntity(
        members: MemberDetails[],
        total: number,
        pagination: PaginationQueryDTO
    ): QueryMembersPaginatedResponseDTO {
        const dto = new QueryMembersPaginatedResponseDTO();
        dto.data = members.map(member => GetMemberResponseDTO.fromMemberDetails(member));
        dto.meta = MembersPaginationMetaDTO.fromParams(total, pagination);
        return dto;
    }
}

export class BulkUpdateMemberOrderItemDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: 1, description: "Display order (lower numbers appear first)" })
    @IsNotEmpty()
    @IsNumber()
    order: number;
}

export class BulkUpdateMemberOrderDTO {
    @ApiProperty({
        type: [BulkUpdateMemberOrderItemDTO],
        example: [
            { id: "be694174-08ce-410c-b1a2-f73d93536ea9", order: 1 },
            { id: "a1b2c3d4-e5f6-7890-abcd-ef1234567890", order: 2 },
        ],
    })
    @IsNotEmpty()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => BulkUpdateMemberOrderItemDTO)
    updates: BulkUpdateMemberOrderItemDTO[];
}
