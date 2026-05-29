import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty } from "class-validator";
import { AdminRequestNotificationRecipient } from "../entities/admin-request-notification-recipient.entity";

export class AddAdminNotificationRecipientDTO {
    @ApiProperty({ example: "admin@example.com" })
    @IsEmail()
    @IsNotEmpty()
    email: string;
}

export class AdminNotificationRecipientResponseDTO {
    @ApiProperty()
    id: string;

    @ApiProperty()
    email: string;

    @ApiProperty()
    profileId: string;

    @ApiProperty({ nullable: true })
    firstName: string | null;

    @ApiProperty({ nullable: true })
    lastName: string | null;

    @ApiProperty()
    createdAt: string;

    static fromEntity(
        row: AdminRequestNotificationRecipient
    ): AdminNotificationRecipientResponseDTO {
        const dto = new AdminNotificationRecipientResponseDTO();

        dto.id = row.id;
        dto.email = row.email;
        dto.profileId = row.profile_id;
        dto.firstName = row.profile?.first_name ?? null;
        dto.lastName = row.profile?.last_name ?? null;
        dto.createdAt = row.created_at.toISOString();

        return dto;
    }
}
