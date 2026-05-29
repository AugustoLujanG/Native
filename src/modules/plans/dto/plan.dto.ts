import {
    IsArray,
    IsNotEmpty,
    IsNumber,
    IsObject,
    IsOptional,
    IsUUID,
} from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { parseMultipartJsonField } from "src/helpers/parse-multipart-json";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { PlanDetails } from "../mappers/plan.mapper";

export class CreatePlanDTO {
    @ApiProperty({ example: 29.99 })
    @IsNotEmpty()
    @IsNumber()
    amount: number;

    @ApiProperty({
        example: {
            en: {
                title: "Basic Plan",
                description: "Basic plan description",
            },
            es: {
                title: "Basic plan (Spanish locale)",
                description: "Basic plan description (Spanish locale)",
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
        example: ["item-id-1", "item-id-2"],
        required: false,
    })
    @IsOptional()
    @IsArray()
    @IsUUID(undefined, { each: true })
    includedItemIds?: string[];
}

export class CreatePlanIncludedItemDTO {
    @ApiProperty({
        example: {
            en: { item_name: "Feature 1" },
            es: { item_name: "Feature 1 (Spanish locale)" },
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

export class UpdatePlanDTO {
    @ApiProperty({ example: 29.99, required: false })
    @IsOptional()
    @IsNumber()
    amount?: number;

    @ApiProperty({
        example: {
            en: {
                title: "Basic Plan",
                description: "Basic plan description",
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

    @ApiProperty({
        example: ["item-id-1", "item-id-2"],
        required: false,
    })
    @IsOptional()
    @IsArray()
    @IsUUID(undefined, { each: true })
    includedItemIds?: string[];
}

export class GetPlanResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: 29.99 })
    @IsNotEmpty()
    @IsNumber()
    amount: number;

    @ApiProperty({
        example: {
            en: {
                title: "Basic Plan",
                description: "Basic plan description",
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
        example: [
            {
                id: "item-id-1",
                translations: {
                    en: { item_name: "Feature 1" },
                    es: { item_name: "Feature 1 (Spanish locale)" },
                },
            },
        ],
    })
    @IsNotEmpty()
    @IsArray()
    included_items: {
        id: string;
        translations: {
            [languageCode: string]: {
                [key: string]: string;
            };
        };
    }[];

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    created_at: Date;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    updated_at: Date;

    static fromPlanDetails(planDetails: PlanDetails): GetPlanResponseDTO {
        const dto = new GetPlanResponseDTO();
        dto.id = planDetails.id;
        dto.amount = planDetails.amount;
        dto.translations = planDetails.translations;
        dto.included_items = planDetails.included_items;
        dto.created_at = planDetails.created_at;
        dto.updated_at = planDetails.updated_at;
        return dto;
    }
}

export class QueryPlansPaginatedResponseDTO {
    @ApiProperty({ type: [GetPlanResponseDTO] })
    data: GetPlanResponseDTO[];

    @ApiProperty({ example: 100 })
    total: number;

    @ApiProperty({ example: 1 })
    page: number;

    @ApiProperty({ example: 10 })
    limit: number;

    static fromEntity(
        plans: PlanDetails[],
        total: number,
        pagination: PaginationQueryDTO
    ): QueryPlansPaginatedResponseDTO {
        const dto = new QueryPlansPaginatedResponseDTO();
        dto.data = plans.map(plan => GetPlanResponseDTO.fromPlanDetails(plan));
        dto.total = total;
        dto.page = pagination.page;
        dto.limit = pagination.limit;
        return dto;
    }
}
