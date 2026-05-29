import {
    IsEmail,
    IsEnum,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    IsUUID,
} from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { Currency } from "../../shared/enums/currency.enum";
import { DonationDetails } from "../mappers/donation.mapper";

export class CreateDonationDTO {
    @ApiProperty({ example: 100.5 })
    @IsNotEmpty()
    @IsNumber()
    amount: number;

    @ApiProperty({ example: Currency.USD, enum: Currency })
    @IsNotEmpty()
    @IsEnum(Currency)
    currency: Currency;

    @ApiProperty({ example: "John Doe" })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ example: "john.doe@example.com" })
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @ApiProperty({ example: "Thank you for your work", nullable: true, required: false })
    @IsOptional()
    @IsString()
    message?: string;
}

export class CreateDonationResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: 100.5 })
    @IsNotEmpty()
    @IsNumber()
    amount: number;

    @ApiProperty({ example: Currency.USD, enum: Currency })
    @IsNotEmpty()
    @IsEnum(Currency)
    currency: Currency;

    @ApiProperty({ example: "John Doe" })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ example: "john.doe@example.com" })
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @ApiProperty({ example: "Thank you for your work", nullable: true })
    @IsOptional()
    @IsString()
    message: string | null;

    @ApiProperty({ example: "uuid-of-profile", nullable: true })
    @IsOptional()
    @IsUUID()
    profile_id: string | null;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    created_at: Date;

    static fromDonationDetails(donationDetails: DonationDetails): CreateDonationResponseDTO {
        const dto = new CreateDonationResponseDTO();
        dto.id = donationDetails.id;
        dto.amount = donationDetails.amount;
        dto.currency = donationDetails.currency as Currency;
        dto.name = donationDetails.name;
        dto.email = donationDetails.email;
        dto.message = donationDetails.message;
        dto.profile_id = donationDetails.profile_id;
        dto.created_at = donationDetails.created_at;
        return dto;
    }
}

export class QueryDonationsPaginatedResponseDTO {
    @ApiProperty({ type: [CreateDonationResponseDTO] })
    data: CreateDonationResponseDTO[];

    @ApiProperty({ example: 100 })
    total: number;

    @ApiProperty({ example: 1 })
    page: number;

    @ApiProperty({ example: 10 })
    limit: number;

    static fromEntity(
        donations: DonationDetails[],
        total: number,
        pagination: PaginationQueryDTO
    ): QueryDonationsPaginatedResponseDTO {
        const dto = new QueryDonationsPaginatedResponseDTO();
        dto.data = donations.map(donation =>
            CreateDonationResponseDTO.fromDonationDetails(donation)
        );
        dto.total = total;
        dto.page = pagination.page;
        dto.limit = pagination.limit;
        return dto;
    }
}
