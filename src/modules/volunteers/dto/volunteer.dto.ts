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
import { VolunteerStatus } from "../enums/volunteer-status.enum";
import { VolunteerApplicationListItem, VolunteerDetails } from "../mappers/volunteer.mapper";

export class CreateVolunteerDTO {
    @ApiProperty({ example: "John" })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ example: "Doe" })
    @IsNotEmpty()
    @IsString()
    lastname: string;

    @ApiProperty({ example: "john.doe@example.com" })
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @ApiProperty({ example: "+5491123456789" })
    @IsNotEmpty()
    @IsString()
    phone: string;

    @ApiProperty({ example: "I want to volunteer for research projects" })
    @IsNotEmpty()
    @IsString()
    description: string;

    @ApiProperty({
        type: "string",
        format: "binary",
        description: "CV file (PDF)",
        required: false,
    })
    file?: any;
}

export class ApproveVolunteerDTO {
    @ApiProperty({ example: "Approved for research team", nullable: true, required: false })
    @IsOptional()
    @IsString()
    message?: string;
}

export class RejectVolunteerDTO {
    @ApiProperty({ example: "We appreciate your interest but...", nullable: true, required: false })
    @IsOptional()
    @IsString()
    message?: string;
}

export class NotifyVolunteerDTO {
    @ApiProperty({
        description:
            "Optional extra message from staff (appended to the standard email body in Spanish)",
        required: false,
    })
    @IsOptional()
    @IsString()
    message?: string;
}

export class GetVolunteerResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: "John" })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ example: "Doe" })
    @IsNotEmpty()
    @IsString()
    lastname: string;

    @ApiProperty({ example: "john.doe@example.com" })
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @ApiProperty({ example: "+5491123456789" })
    @IsNotEmpty()
    @IsString()
    phone: string;

    @ApiProperty({ example: "I want to volunteer for research projects" })
    @IsNotEmpty()
    @IsString()
    description: string;

    @ApiProperty({
        description:
            "Profile id of the submitter when logged in (matches Keycloak `sub`); null for anonymous submissions",
        nullable: true,
    })
    @IsOptional()
    @IsUUID()
    profile_id: string | null;

    @ApiProperty({ example: "13CvN7rmCcdcl63h-NSIOrAT95HoIHvE7", nullable: true })
    @IsOptional()
    @IsString()
    fileId: string | null;

    @ApiProperty({
        description: "True when a CV/attachment exists; download via GET /volunteers/:id/file",
    })
    @IsNotEmpty()
    hasFile: boolean;

    @ApiProperty({ example: VolunteerStatus.PENDING, enum: VolunteerStatus })
    @IsNotEmpty()
    @IsEnum(VolunteerStatus)
    status: VolunteerStatus;

    @ApiProperty({ example: "uuid-of-admin", nullable: true })
    @IsOptional()
    @IsUUID()
    reviewed_by: string | null;

    @ApiProperty({
        description:
            "Reviewer profile email (`mail`) when the profile exists; otherwise the same value as `reviewed_by` (uuid).",
        example: "admin@example.com",
        nullable: true,
    })
    @IsOptional()
    @IsString()
    reviewed_by_display: string | null;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z", nullable: true })
    @IsOptional()
    reviewed_at: Date | null;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    created_at: Date;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    updated_at: Date;

    static fromVolunteerDetails(volunteerDetails: VolunteerDetails): GetVolunteerResponseDTO {
        const dto = new GetVolunteerResponseDTO();
        dto.id = volunteerDetails.id;
        dto.name = volunteerDetails.name;
        dto.lastname = volunteerDetails.lastname;
        dto.email = volunteerDetails.email;
        dto.phone = volunteerDetails.phone;
        dto.description = volunteerDetails.description;
        dto.profile_id = volunteerDetails.profile_id;
        dto.fileId = volunteerDetails.fileId;
        dto.hasFile = volunteerDetails.hasFile;
        dto.status = volunteerDetails.status as VolunteerStatus;
        dto.reviewed_by = volunteerDetails.reviewed_by;
        dto.reviewed_by_display = volunteerDetails.reviewed_by_display;
        dto.reviewed_at = volunteerDetails.reviewed_at;
        dto.created_at = volunteerDetails.created_at;
        dto.updated_at = volunteerDetails.updated_at;
        return dto;
    }
}

export class VolunteerApplicationListItemDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: "John" })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ example: "Doe" })
    @IsNotEmpty()
    @IsString()
    lastname: string;

    @ApiProperty({ example: "john.doe@example.com" })
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @ApiProperty({ example: "+5491123456789" })
    @IsNotEmpty()
    @IsString()
    phone: string;

    @ApiProperty({ example: "I want to volunteer for research projects" })
    @IsNotEmpty()
    @IsString()
    description: string;

    @ApiProperty({
        description: "Submitter profile id when linked; null for anonymous applications",
        nullable: true,
    })
    @IsOptional()
    @IsUUID()
    profile_id: string | null;

    @ApiProperty({
        description: "Whether an attachment exists (no file payload in this list endpoint)",
    })
    @IsNotEmpty()
    hasFile: boolean;

    @ApiProperty({ example: VolunteerStatus.PENDING, enum: VolunteerStatus })
    @IsNotEmpty()
    @IsEnum(VolunteerStatus)
    status: VolunteerStatus;

    @ApiProperty({ example: "uuid-of-admin", nullable: true })
    @IsOptional()
    @IsUUID()
    reviewed_by: string | null;

    @ApiProperty({
        description:
            "Reviewer profile email when the profile exists; otherwise the uuid in `reviewed_by`.",
        example: "admin@example.com",
        nullable: true,
    })
    @IsOptional()
    @IsString()
    reviewed_by_display: string | null;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z", nullable: true })
    @IsOptional()
    reviewed_at: Date | null;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    created_at: Date;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    updated_at: Date;

    static fromListItem(item: VolunteerApplicationListItem): VolunteerApplicationListItemDTO {
        const dto = new VolunteerApplicationListItemDTO();

        dto.id = item.id;
        dto.name = item.name;
        dto.lastname = item.lastname;
        dto.email = item.email;
        dto.phone = item.phone;
        dto.description = item.description;
        dto.profile_id = item.profile_id;
        dto.hasFile = item.hasFile;
        dto.status = item.status as VolunteerStatus;
        dto.reviewed_by = item.reviewed_by;
        dto.reviewed_by_display = item.reviewed_by_display;
        dto.reviewed_at = item.reviewed_at;
        dto.created_at = item.created_at;
        dto.updated_at = item.updated_at;

        return dto;
    }
}

class VolunteersPaginationMetaDTO {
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

    static fromParams(total: number, pagination: PaginationQueryDTO): VolunteersPaginationMetaDTO {
        const paginationMetaDTO = new VolunteersPaginationMetaDTO();

        const page = Math.max(1, pagination.page ?? 1);
        const limit = Math.max(1, pagination.limit ?? 10);

        paginationMetaDTO.total = total;
        paginationMetaDTO.page = page;
        paginationMetaDTO.limit = limit;
        paginationMetaDTO.totalPages = total === 0 ? 0 : Math.ceil(total / limit);

        return paginationMetaDTO;
    }
}

export class QueryVolunteersPaginatedResponseDTO {
    @ApiProperty({ type: [VolunteerApplicationListItemDTO] })
    data: VolunteerApplicationListItemDTO[];

    @ApiProperty({ type: VolunteersPaginationMetaDTO })
    meta: VolunteersPaginationMetaDTO;

    static fromEntity(
        volunteers: VolunteerApplicationListItem[],
        total: number,
        pagination: PaginationQueryDTO
    ): QueryVolunteersPaginatedResponseDTO {
        const dto = new QueryVolunteersPaginatedResponseDTO();

        dto.data = volunteers.map(volunteer =>
            VolunteerApplicationListItemDTO.fromListItem(volunteer)
        );
        dto.meta = VolunteersPaginationMetaDTO.fromParams(total, pagination);

        return dto;
    }
}
