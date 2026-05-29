import {
    IsDate,
    IsEnum,
    IsInt,
    IsNotEmpty,
    IsNumber,
    IsObject,
    IsOptional,
    IsString,
    IsUUID,
    Min,
} from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { parseMultipartJsonField } from "src/helpers/parse-multipart-json";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { MeetingStatus } from "../enums/meeting-status.enum";
import { MeetingType } from "../enums/meeting-type.enum";
import { MeetingDetails } from "../mappers/meeting.mapper";

export class CreateMeetingDTO {
    @ApiProperty({
        example: "2026-03-01T15:05:00.000Z",
        description:
            "Date and time of the meeting (ISO 8601). Sent as string from the front, transformed to Date.",
    })
    @IsNotEmpty()
    @IsDate()
    @Transform(({ value }) => (value ? new Date(value) : value))
    date: Date;

    @ApiProperty({
        example: "America/Argentina/Buenos_Aires",
        description:
            "IANA timezone of the meeting (e.g. America/Argentina/Buenos_Aires). Used to interpret and display the date in the correct zone.",
    })
    @IsNotEmpty()
    @IsString()
    timezone: string;

    @ApiProperty({ example: "https://meet.google.com/abc-defg-hij" })
    @IsNotEmpty()
    @IsString()
    location: string;

    @ApiProperty({ example: 60 })
    @IsNotEmpty()
    @IsInt()
    @Min(1)
    duration: number;

    @ApiProperty({ example: 50, nullable: true, required: false })
    @IsOptional()
    @IsInt()
    @Min(1)
    maxAttendees?: number;

    @ApiProperty({
        example: {
            en: {
                title: "Monthly Meeting",
                description: "Monthly team meeting",
            },
            es: {
                title: "Monthly meeting (Spanish locale)",
                description: "Monthly team meeting (Spanish locale)",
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

    @ApiProperty({ example: MeetingType.EVENT, enum: MeetingType })
    @IsNotEmpty()
    @IsEnum(MeetingType)
    type: MeetingType;
}

/** Meeting field values before an update; used to build change text in email notifications. */
export interface MeetingPreviousValuesDTO {
    date: Date;
    timezone: string;
    location: string;
    duration: number;
    max_attendees: number | null;
    status: MeetingStatus;
    type: MeetingType;
}

export class UpdateMeetingDTO {
    @ApiProperty({
        example: "2026-03-01T15:05:00.000Z",
        required: false,
        description:
            "Date and time of the meeting (ISO 8601). Sent as string from the front, transformed to Date.",
    })
    @IsOptional()
    @IsDate()
    @Transform(({ value }) => (value ? new Date(value) : value))
    date?: Date;

    @ApiProperty({
        example: "America/Argentina/Buenos_Aires",
        required: false,
        description: "IANA timezone of the meeting.",
    })
    @IsOptional()
    @IsString()
    timezone?: string;

    @ApiProperty({ example: "https://meet.google.com/abc-defg-hij", required: false })
    @IsOptional()
    @IsString()
    location?: string;

    @ApiProperty({ example: 60, required: false })
    @IsOptional()
    @IsInt()
    @Min(1)
    duration?: number;

    @ApiProperty({ example: 50, nullable: true, required: false })
    @IsOptional()
    @IsInt()
    @Min(1)
    maxAttendees?: number;

    @ApiProperty({ example: MeetingStatus.CANCELLED, enum: MeetingStatus, required: false })
    @IsOptional()
    @IsEnum(MeetingStatus)
    status?: MeetingStatus;

    @ApiProperty({
        example: {
            en: {
                title: "Monthly Meeting",
                description: "Monthly team meeting",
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

    @ApiProperty({ example: MeetingType.VOLUNTEER, enum: MeetingType, required: false })
    @IsOptional()
    @IsEnum(MeetingType)
    type?: MeetingType;
}

export class SubscribeToMeetingDTO {
    @ApiProperty({
        example: "user@example.com",
        description:
            "Required when not logged in. When logged in, defaults to the user's email from the token.",
        required: false,
    })
    @IsOptional()
    @IsString()
    email?: string;
}

export class GetMeetingResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: "2025-03-15T10:00:00-03:00" })
    @IsNotEmpty()
    @IsDate()
    date: Date;

    @ApiProperty({
        example: "America/Argentina/Buenos_Aires",
        description: "IANA timezone of the meeting.",
    })
    @IsNotEmpty()
    @IsString()
    timezone: string;

    @ApiProperty({ example: "https://meet.google.com/abc-defg-hij" })
    @IsNotEmpty()
    @IsString()
    location: string;

    @ApiProperty({ example: 60 })
    @IsNotEmpty()
    @IsInt()
    duration: number;

    @ApiProperty({ example: 50, nullable: true })
    @IsOptional()
    @IsInt()
    max_attendees: number | null;

    @ApiProperty({ example: MeetingStatus.SCHEDULED, enum: MeetingStatus })
    @IsNotEmpty()
    @IsEnum(MeetingStatus)
    status: MeetingStatus;

    @ApiProperty({
        example: {
            en: {
                title: "Monthly Meeting",
                description: "Monthly team meeting",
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

    @ApiProperty({ example: MeetingType.EVENT, enum: MeetingType })
    @IsNotEmpty()
    @IsEnum(MeetingType)
    type: MeetingType;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    created_at: Date;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    updated_at: Date;

    static fromMeetingDetails(meetingDetails: MeetingDetails): GetMeetingResponseDTO {
        const dto = new GetMeetingResponseDTO();
        dto.id = meetingDetails.id;
        dto.date = meetingDetails.date;
        dto.timezone = meetingDetails.timezone;
        dto.location = meetingDetails.location;
        dto.duration = meetingDetails.duration;
        dto.max_attendees = meetingDetails.max_attendees;
        dto.status = meetingDetails.status as MeetingStatus;
        dto.translations = meetingDetails.translations;
        dto.type = meetingDetails.type as MeetingType;
        dto.created_at = meetingDetails.created_at;
        dto.updated_at = meetingDetails.updated_at;
        return dto;
    }
}

/** Subscription item in admin GET :id/subscriptions response (`id` is used for POST :id/subscriptions/:subscriptionId). */
export class MeetingSubscriptionItemDTO {
    @ApiProperty({ example: "a1b2c3d4-e5f6-7890-abcd-ef1234567890" })
    @IsUUID()
    id: string;

    @ApiProperty({ example: "user@example.com" })
    @IsString()
    email: string;

    @ApiProperty({ nullable: true, required: false })
    @IsOptional()
    @IsUUID()
    profile_id: string | null;

    @ApiProperty({ example: true })
    notifications_enabled: boolean;

    @ApiProperty({ example: "2026-03-02T00:01:13.959Z" })
    created_at: Date;

    static fromSubscription(subscription: {
        id: string;
        email: string;
        profile_id: string | null;
        notifications_enabled: boolean;
        created_at: Date;
    }): MeetingSubscriptionItemDTO {
        const dto = new MeetingSubscriptionItemDTO();
        dto.id = subscription.id;
        dto.email = subscription.email;
        dto.profile_id = subscription.profile_id;
        dto.notifications_enabled = subscription.notifications_enabled;
        dto.created_at = subscription.created_at;
        return dto;
    }
}

/** Respuesta de GET :id/subscriptions (admin): meeting una sola vez + array de subscriptions */
export class GetMeetingSubscriptionsAdminResponseDTO {
    @ApiProperty({ type: () => GetMeetingResponseDTO })
    meeting: GetMeetingResponseDTO;

    @ApiProperty({ type: [MeetingSubscriptionItemDTO] })
    subscriptions: MeetingSubscriptionItemDTO[];
}

export class GetMeetingSubscriptionResponseDTO {
    @ApiProperty()
    @IsUUID()
    id: string;

    @ApiProperty()
    @IsUUID()
    meeting_id: string;

    @ApiProperty({ type: () => GetMeetingResponseDTO })
    meeting: GetMeetingResponseDTO;

    @ApiProperty({ example: "user@example.com" })
    @IsString()
    email: string;

    @ApiProperty({ nullable: true, required: false })
    @IsOptional()
    @IsUUID()
    profile_id: string | null;

    @ApiProperty({ example: true })
    notifications_enabled: boolean;

    @ApiProperty()
    created_at: Date;

    static fromSubscription(
        subscription: {
            id: string;
            meeting_id: string;
            email: string;
            profile_id: string | null;
            notifications_enabled: boolean;
            created_at: Date;
        },
        meeting: GetMeetingResponseDTO
    ): GetMeetingSubscriptionResponseDTO {
        const dto = new GetMeetingSubscriptionResponseDTO();
        dto.id = subscription.id;
        dto.meeting_id = subscription.meeting_id;
        dto.meeting = meeting;
        dto.email = subscription.email;
        dto.profile_id = subscription.profile_id;
        dto.notifications_enabled = subscription.notifications_enabled;
        dto.created_at = subscription.created_at;
        return dto;
    }
}

class MeetingsPaginationMetaDTO {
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

    static fromParams(total: number, pagination: PaginationQueryDTO): MeetingsPaginationMetaDTO {
        const paginationMetaDTO = new MeetingsPaginationMetaDTO();
        paginationMetaDTO.total = total;
        paginationMetaDTO.page = pagination.page;
        paginationMetaDTO.limit = pagination.limit;
        paginationMetaDTO.totalPages = Math.ceil(total / pagination.limit);
        return paginationMetaDTO;
    }
}

export class QueryMeetingsPaginatedResponseDTO {
    @ApiProperty({ type: [GetMeetingResponseDTO] })
    data: GetMeetingResponseDTO[];

    @ApiProperty({ type: MeetingsPaginationMetaDTO })
    meta: MeetingsPaginationMetaDTO;

    static fromEntity(
        meetings: MeetingDetails[],
        total: number,
        pagination: PaginationQueryDTO
    ): QueryMeetingsPaginatedResponseDTO {
        const dto = new QueryMeetingsPaginatedResponseDTO();
        dto.data = meetings.map(meeting => GetMeetingResponseDTO.fromMeetingDetails(meeting));
        dto.meta = MeetingsPaginationMetaDTO.fromParams(total, pagination);
        return dto;
    }
}
