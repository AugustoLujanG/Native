import {
    IsEmail,
    IsEnum,
    IsInt,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    IsUUID,
} from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { GradeLevel } from "../enums/grade-level.enum";
import { RequestType } from "../enums/request-type.enum";
import { TeachingRequestStatus } from "../enums/teaching-request-status.enum";
import {
    TeachingRequestDetails,
    TeachingRequestListItem,
} from "../mappers/teaching-request.mapper";

export class CreateTeachingRequestDTO {
    @ApiProperty({ example: "School Name" })
    @IsNotEmpty()
    @IsString()
    institutionName: string;

    @ApiProperty({ example: "Jane Doe" })
    @IsNotEmpty()
    @IsString()
    teacherName: string;

    @ApiProperty({ example: "teacher@school.com" })
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @ApiProperty({ example: "+5491123456789" })
    @IsNotEmpty()
    @IsString()
    phone: string;

    @ApiProperty({ example: GradeLevel.HIGH_SCHOOL, enum: GradeLevel })
    @IsNotEmpty()
    @IsEnum(GradeLevel)
    gradeLevel: GradeLevel;

    @ApiProperty({ example: 30, nullable: true, required: false })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    numberOfStudents?: number;

    @ApiProperty({ example: RequestType.REQUEST_MATERIAL, enum: RequestType })
    @IsNotEmpty()
    @IsEnum(RequestType)
    typeOfRequesting: RequestType;

    @ApiProperty({ example: "We need Antarctic wildlife materials for 3rd grade." })
    @IsNotEmpty()
    @IsString()
    description: string;

    @ApiProperty({
        type: "string",
        format: "binary",
        description: "Optional supporting document",
        required: false,
    })
    file?: any;
}

export class ApproveTeachingRequestDTO {
    @ApiProperty({ example: "Approved", nullable: true, required: false })
    @IsOptional()
    @IsString()
    message?: string;
}

export class RejectTeachingRequestDTO {
    @ApiProperty({
        example: "We cannot fulfill this request at this time.",
        nullable: true,
        required: false,
    })
    @IsOptional()
    @IsString()
    message?: string;
}

export class NotifyTeachingRequestDTO {
    @ApiProperty({
        description:
            "Optional extra message from staff (appended to the standard email body in Spanish)",
        required: false,
    })
    @IsOptional()
    @IsString()
    message?: string;
}

export class GetTeachingRequestResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: "School Name" })
    @IsNotEmpty()
    @IsString()
    institution_name: string;

    @ApiProperty({ example: "Jane Doe" })
    @IsNotEmpty()
    @IsString()
    teacher_name: string;

    @ApiProperty({ example: "teacher@school.com" })
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @ApiProperty({ example: "+5491123456789" })
    @IsNotEmpty()
    @IsString()
    phone: string;

    @ApiProperty({ example: GradeLevel.HIGH_SCHOOL, enum: GradeLevel })
    @IsNotEmpty()
    @IsEnum(GradeLevel)
    grade_level: GradeLevel;

    @ApiProperty({ example: 30, nullable: true })
    @IsOptional()
    @IsInt()
    number_of_students: number | null;

    @ApiProperty({ example: RequestType.REQUEST_MATERIAL, enum: RequestType })
    @IsNotEmpty()
    @IsEnum(RequestType)
    type_of_requesting: RequestType;

    @ApiProperty({ example: "Details about the request" })
    @IsNotEmpty()
    @IsString()
    description: string;

    @ApiProperty({ nullable: true })
    @IsOptional()
    @IsUUID()
    profile_id: string | null;

    @ApiProperty({ nullable: true })
    @IsOptional()
    @IsUUID()
    fileId: string | null;

    @ApiProperty()
    @IsNotEmpty()
    hasFile: boolean;

    @ApiProperty({ example: TeachingRequestStatus.PENDING, enum: TeachingRequestStatus })
    @IsNotEmpty()
    @IsEnum(TeachingRequestStatus)
    status: TeachingRequestStatus;

    @ApiProperty({ example: "uuid-of-admin", nullable: true })
    @IsOptional()
    @IsUUID()
    reviewed_by: string | null;

    @ApiProperty({ nullable: true })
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

    static fromTeachingRequestDetails(
        details: TeachingRequestDetails
    ): GetTeachingRequestResponseDTO {
        const dto = new GetTeachingRequestResponseDTO();
        dto.id = details.id;
        dto.institution_name = details.institution_name;
        dto.teacher_name = details.teacher_name;
        dto.email = details.email;
        dto.phone = details.phone;
        dto.grade_level = details.grade_level as GradeLevel;
        dto.number_of_students = details.number_of_students;
        dto.type_of_requesting = details.type_of_requesting as RequestType;
        dto.description = details.description;
        dto.profile_id = details.profile_id;
        dto.fileId = details.fileId;
        dto.hasFile = details.hasFile;
        dto.status = details.status as TeachingRequestStatus;
        dto.reviewed_by = details.reviewed_by;
        dto.reviewed_by_display = details.reviewed_by_display;
        dto.reviewed_at = details.reviewed_at;
        dto.created_at = details.created_at;
        dto.updated_at = details.updated_at;
        return dto;
    }
}

export class TeachingRequestListItemDTO {
    @ApiProperty()
    @IsUUID()
    id: string;

    @ApiProperty()
    @IsString()
    institution_name: string;

    @ApiProperty()
    @IsString()
    teacher_name: string;

    @ApiProperty()
    @IsEmail()
    email: string;

    @ApiProperty()
    @IsString()
    phone: string;

    @ApiProperty({ enum: GradeLevel })
    @IsEnum(GradeLevel)
    grade_level: GradeLevel;

    @ApiProperty({ nullable: true })
    @IsOptional()
    @IsInt()
    number_of_students: number | null;

    @ApiProperty({ enum: RequestType })
    @IsEnum(RequestType)
    type_of_requesting: RequestType;

    @ApiProperty()
    @IsString()
    description: string;

    @ApiProperty({ nullable: true })
    @IsOptional()
    @IsUUID()
    profile_id: string | null;

    @ApiProperty()
    hasFile: boolean;

    @ApiProperty({ enum: TeachingRequestStatus })
    @IsEnum(TeachingRequestStatus)
    status: TeachingRequestStatus;

    @ApiProperty({ nullable: true })
    @IsOptional()
    @IsUUID()
    reviewed_by: string | null;

    @ApiProperty({ nullable: true })
    @IsOptional()
    @IsString()
    reviewed_by_display: string | null;

    @ApiProperty({ nullable: true })
    @IsOptional()
    reviewed_at: Date | null;

    @ApiProperty()
    created_at: Date;

    @ApiProperty()
    updated_at: Date;

    static fromListItem(item: TeachingRequestListItem): TeachingRequestListItemDTO {
        const dto = new TeachingRequestListItemDTO();
        dto.id = item.id;
        dto.institution_name = item.institution_name;
        dto.teacher_name = item.teacher_name;
        dto.email = item.email;
        dto.phone = item.phone;
        dto.grade_level = item.grade_level as GradeLevel;
        dto.number_of_students = item.number_of_students;
        dto.type_of_requesting = item.type_of_requesting as RequestType;
        dto.description = item.description;
        dto.profile_id = item.profile_id;
        dto.hasFile = item.hasFile;
        dto.status = item.status as TeachingRequestStatus;
        dto.reviewed_by = item.reviewed_by;
        dto.reviewed_by_display = item.reviewed_by_display;
        dto.reviewed_at = item.reviewed_at;
        dto.created_at = item.created_at;
        dto.updated_at = item.updated_at;
        return dto;
    }
}

class TeachingRequestsPaginationMetaDTO {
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
    ): TeachingRequestsPaginationMetaDTO {
        const dto = new TeachingRequestsPaginationMetaDTO();
        const page = Math.max(1, pagination.page ?? 1);
        const limit = Math.max(1, pagination.limit ?? 10);
        dto.total = total;
        dto.page = page;
        dto.limit = limit;
        dto.totalPages = total === 0 ? 0 : Math.ceil(total / limit);
        return dto;
    }
}

export class QueryTeachingRequestsPaginatedResponseDTO {
    @ApiProperty({ type: [TeachingRequestListItemDTO] })
    data: TeachingRequestListItemDTO[];

    @ApiProperty({ type: TeachingRequestsPaginationMetaDTO })
    meta: TeachingRequestsPaginationMetaDTO;

    static fromEntity(
        items: TeachingRequestListItem[],
        total: number,
        pagination: PaginationQueryDTO
    ): QueryTeachingRequestsPaginatedResponseDTO {
        const dto = new QueryTeachingRequestsPaginatedResponseDTO();
        dto.data = items.map(item => TeachingRequestListItemDTO.fromListItem(item));
        dto.meta = TeachingRequestsPaginationMetaDTO.fromParams(total, pagination);
        return dto;
    }
}
