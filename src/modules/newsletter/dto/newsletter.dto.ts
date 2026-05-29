import { IsEmail, IsOptional, IsString, MinLength, ValidateIf } from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class SubscribeNewsletterDTO {
    @ApiProperty({ required: false })
    @IsOptional()
    @IsEmail()
    email?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    @MinLength(1)
    firstName?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    @MinLength(1)
    lastName?: string;
}

export class UnsubscribeNewsletterDTO {
    @ApiProperty({
        required: false,
        description: "Opaque token from the newsletter email link",
    })
    @IsOptional()
    @ValidateIf((o: UnsubscribeNewsletterDTO) => Boolean(o.token?.trim()))
    @IsString()
    @MinLength(16)
    token?: string;

    @ApiProperty({
        required: false,
        description: "When there is no session, the email address to remove from the list",
    })
    @IsOptional()
    @IsEmail()
    email?: string;
}

export class SubscribeNewsletterResponseDTO {
    @ApiProperty({ example: "user@example.com" })
    email: string;

    @ApiProperty({
        description: "True if the email was already an active subscriber before this call",
    })
    alreadyActive: boolean;
}

export class NewsletterMeStatusResponseDTO {
    @ApiProperty()
    subscribed: boolean;

    @ApiProperty({ nullable: true, example: "user@example.com" })
    email: string | null;
}

export class OkResponseDTO {
    @ApiProperty({ example: true })
    ok: boolean;
}

export class NewsletterSubscriberListItemDTO {
    @ApiProperty({ format: "uuid" })
    id: string;

    @ApiProperty()
    email: string;

    @ApiProperty({ nullable: true })
    first_name: string | null;

    @ApiProperty({ nullable: true })
    last_name: string | null;

    @ApiProperty()
    active: boolean;

    @ApiProperty()
    created_at: Date;

    static fromEntity(row: {
        id: string;
        email: string;
        first_name: string | null;
        last_name: string | null;
        active: boolean;
        created_at: Date;
    }): NewsletterSubscriberListItemDTO {
        const dto = new NewsletterSubscriberListItemDTO();

        dto.id = row.id;
        dto.email = row.email;
        dto.first_name = row.first_name;
        dto.last_name = row.last_name;
        dto.active = row.active;
        dto.created_at = row.created_at;

        return dto;
    }
}

export class NewsletterAdminPaginatedResponseDTO {
    @ApiProperty({ type: [NewsletterSubscriberListItemDTO] })
    items: NewsletterSubscriberListItemDTO[];

    @ApiProperty({ example: 42 })
    total: number;

    @ApiProperty({ example: 1 })
    page: number;

    @ApiProperty({ example: 10 })
    limit: number;
}
