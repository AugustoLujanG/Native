import {
    IsBoolean,
    IsHexColor,
    IsNotEmpty,
    IsObject,
    IsOptional,
    IsString,
    IsUrl,
    IsUUID,
} from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { parseMultipartJsonField } from "src/helpers/parse-multipart-json";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { SocialNetworkDetails } from "../mappers/social-network.mapper";

export class CreateSocialNetworkDTO {
    @ApiProperty({ example: "Facebook" })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ example: "https://facebook.com/nativeantarcticans" })
    @IsNotEmpty()
    @IsUrl()
    url: string;

    @ApiProperty({ example: "#1877F2" })
    @IsNotEmpty()
    @IsHexColor()
    color: string;

    @ApiProperty({ example: true, required: false })
    @IsOptional()
    @IsBoolean()
    visibility?: boolean;

    @ApiProperty({ example: false, required: false })
    @IsOptional()
    @IsBoolean()
    comingSoon?: boolean;

    @ApiProperty({
        example: {
            en: { description: "Follow us on Facebook" },
            es: { description: "Follow us on Facebook (Spanish locale)" },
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

export class UpdateSocialNetworkDTO {
    @ApiProperty({ example: "Facebook", required: false })
    @IsOptional()
    @IsString()
    name?: string;

    @ApiProperty({ example: "https://facebook.com/nativeantarcticans", required: false })
    @IsOptional()
    @IsUrl()
    url?: string;

    @ApiProperty({ example: "#1877F2", required: false })
    @IsOptional()
    @IsHexColor()
    color?: string;

    @ApiProperty({ example: true, required: false })
    @IsOptional()
    @IsBoolean()
    visibility?: boolean;

    @ApiProperty({ example: false, required: false })
    @IsOptional()
    @IsBoolean()
    comingSoon?: boolean;

    @ApiProperty({
        example: {
            en: { description: "Follow us on Facebook" },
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

export class GetSocialNetworkResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: "Facebook" })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ example: "https://facebook.com/nativeantarcticans" })
    @IsNotEmpty()
    @IsUrl()
    url: string;

    @ApiProperty({ example: "#1877F2" })
    @IsNotEmpty()
    @IsHexColor()
    color: string;

    @ApiProperty({ example: true })
    @IsNotEmpty()
    @IsBoolean()
    visibility: boolean;

    @ApiProperty({ example: false })
    @IsNotEmpty()
    @IsBoolean()
    coming_soon: boolean;

    @ApiProperty({
        example: {
            en: { description: "Follow us on Facebook" },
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

    static fromSocialNetworkDetails(
        socialNetworkDetails: SocialNetworkDetails
    ): GetSocialNetworkResponseDTO {
        const dto = new GetSocialNetworkResponseDTO();
        dto.id = socialNetworkDetails.id;
        dto.name = socialNetworkDetails.name;
        dto.url = socialNetworkDetails.url;
        dto.color = socialNetworkDetails.color;
        dto.visibility = socialNetworkDetails.visibility;
        dto.coming_soon = socialNetworkDetails.coming_soon;
        dto.translations = socialNetworkDetails.translations;
        dto.created_at = socialNetworkDetails.created_at;
        dto.updated_at = socialNetworkDetails.updated_at;
        return dto;
    }
}

export class QuerySocialNetworksPaginatedResponseDTO {
    @ApiProperty({ type: [GetSocialNetworkResponseDTO] })
    data: GetSocialNetworkResponseDTO[];

    @ApiProperty({ example: 100 })
    total: number;

    @ApiProperty({ example: 1 })
    page: number;

    @ApiProperty({ example: 10 })
    limit: number;

    static fromEntity(
        socialNetworks: SocialNetworkDetails[],
        total: number,
        pagination: PaginationQueryDTO
    ): QuerySocialNetworksPaginatedResponseDTO {
        const dto = new QuerySocialNetworksPaginatedResponseDTO();
        dto.data = socialNetworks.map(socialNetwork =>
            GetSocialNetworkResponseDTO.fromSocialNetworkDetails(socialNetwork)
        );
        dto.total = total;
        dto.page = pagination.page;
        dto.limit = pagination.limit;
        return dto;
    }
}
