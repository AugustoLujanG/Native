import {
    ArrayMinSize,
    IsArray,
    IsDate,
    IsEmail,
    IsEnum,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    IsUUID,
    Length,
    Matches,
    MinLength,
} from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { UserGroup } from "../../keycloak/enums/groups.enum";
import { Profile } from "../entities/profile.entity";
import { ProfileStatus, TaxIdentityType } from "../enums/profile.enum";
import { ProfileDetails } from "../mappers/profile.mapper";

export class CreateProfileDTO {
    @ApiProperty({ example: "John" })
    @IsNotEmpty()
    @IsString()
    firstName: string;

    @ApiProperty({ example: "Doe" })
    @IsNotEmpty()
    @IsString()
    lastName: string;

    @ApiProperty({ example: "john.doe@example.com" })
    @IsNotEmpty()
    @IsEmail()
    mail: string;

    @ApiProperty({ example: "123456789", nullable: true, required: false })
    @IsOptional()
    @IsString()
    @Length(11, 11)
    @Matches(/^\d+$/)
    taxIdentityNumber?: string;

    @ApiProperty({ example: "CUIL", enum: TaxIdentityType, nullable: true, required: false })
    @IsOptional()
    @IsEnum(TaxIdentityType)
    taxIdentityType?: TaxIdentityType;
}

export class CreateProfileResponseDTO {
    @ApiProperty({ example: "be694174-08ce-410c-b1a2-f73d93536ea9" })
    @IsNotEmpty()
    @IsUUID()
    id: string;

    @ApiProperty({ example: "John" })
    @IsNotEmpty()
    @IsString()
    firstName: string;

    @ApiProperty({ example: "Doe" })
    @IsNotEmpty()
    @IsString()
    lastName: string;

    @ApiProperty({ example: "john.doe@example.com" })
    @IsNotEmpty()
    @IsEmail()
    mail: string;

    @ApiProperty({ example: ProfileStatus.ACTIVE, enum: ProfileStatus })
    @IsNotEmpty()
    @IsEnum(ProfileStatus)
    status: ProfileStatus;

    @ApiProperty({ example: "123456789", nullable: true, required: false })
    @IsOptional()
    @IsString()
    @Length(11, 11)
    @Matches(/^\d+$/)
    taxIdentityNumber?: string;

    @ApiProperty({ example: "CUIL", enum: TaxIdentityType, nullable: true, required: false })
    @IsOptional()
    @IsEnum(TaxIdentityType)
    taxIdentityType?: TaxIdentityType;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    @IsDate()
    created_at: Date;

    @ApiProperty({ example: "2025-02-10T16:13:46.143Z" })
    @IsNotEmpty()
    @IsDate()
    updated_at: Date;

    static fromEntity(profile: Profile): CreateProfileResponseDTO {
        const dto = new CreateProfileResponseDTO();
        dto.id = profile.id;
        dto.firstName = profile.first_name;
        dto.lastName = profile.last_name;
        dto.mail = profile.mail;
        dto.status = profile.status;
        dto.taxIdentityNumber = profile.tax_identity_number;
        dto.taxIdentityType = profile.tax_identity_type;
        dto.created_at = profile.created_at;
        dto.updated_at = profile.updated_at;
        return dto;
    }
}

export class GetProfileResponseDTO {
    @ApiProperty({ example: "123e4567-e89b-12d3-a456-426614174000" })
    @IsUUID()
    id: string;

    @ApiProperty({ example: "John", nullable: true })
    @IsNotEmpty()
    @IsString()
    firstName: string | null;

    @ApiProperty({ example: "Doe" })
    @IsNotEmpty()
    @IsString()
    lastName: string;

    @ApiProperty({ example: "john.doe@example.com" })
    @IsEmail()
    mail: string;

    @ApiProperty({ example: ProfileStatus.ACTIVE, enum: ProfileStatus })
    @IsNotEmpty()
    @IsEnum(ProfileStatus)
    status: ProfileStatus;

    @ApiProperty({ example: "12345678901", nullable: true })
    @IsNotEmpty()
    @IsString()
    @Length(11, 11)
    @Matches(/^\d+$/)
    taxIdentityNumber: string | null;

    @ApiProperty({ example: "CUIL", enum: TaxIdentityType, nullable: true })
    @IsNotEmpty()
    @IsEnum(TaxIdentityType)
    taxIdentityType: TaxIdentityType | null;

    @ApiProperty({
        example: "/profiles/me/avatar",
        nullable: true,
        required: false,
        description: "Relative path to fetch avatar when set",
    })
    @IsOptional()
    @IsString()
    avatarUrl?: string | null;

    static fromProfileDetails(profileDetails: ProfileDetails): GetProfileResponseDTO {
        const getProfileResponseDTO = new GetProfileResponseDTO();

        getProfileResponseDTO.id = profileDetails.id;
        getProfileResponseDTO.firstName = profileDetails.firstName;
        getProfileResponseDTO.lastName = profileDetails.lastName;
        getProfileResponseDTO.mail = profileDetails.mail;
        getProfileResponseDTO.status = profileDetails.status;
        getProfileResponseDTO.taxIdentityNumber = profileDetails.taxIdentityNumber;
        getProfileResponseDTO.taxIdentityType = profileDetails.taxIdentityType;
        getProfileResponseDTO.avatarUrl = profileDetails.avatarFileId
            ? "/profiles/me/avatar"
            : null;

        return getProfileResponseDTO;
    }
}

export class ForgotPasswordDTO {
    @ApiProperty({ example: "john.doe@example.com" })
    @IsNotEmpty()
    @IsEmail()
    mail: string;
}

export class ChangePasswordDTO {
    @ApiProperty({ example: "currentSecret1" })
    @IsNotEmpty()
    @IsString()
    currentPassword: string;

    @ApiProperty({ example: "newSecret2!" })
    @IsNotEmpty()
    @IsString()
    @MinLength(8)
    newPassword: string;
}

export class UpdateProfileDTO {
    @ApiProperty({ example: "John", nullable: true, required: false })
    @IsOptional()
    @IsString()
    firstName?: string;

    @ApiProperty({ example: "Doe", nullable: true, required: false })
    @IsOptional()
    @IsString()
    lastName?: string;

    @ApiProperty({ example: ProfileStatus.ACTIVE, enum: ProfileStatus, required: false })
    @IsOptional()
    @IsEnum(ProfileStatus)
    status?: ProfileStatus;

    @ApiProperty({ example: "123456789", nullable: true, required: false })
    @IsOptional()
    @IsString()
    @Length(8, 11)
    @Matches(/^\d+$/)
    taxIdentityNumber?: string;

    @ApiProperty({ example: "CUIL", enum: TaxIdentityType, nullable: true, required: false })
    @IsOptional()
    @IsEnum(TaxIdentityType)
    taxIdentityType?: TaxIdentityType;

    private static readonly fieldMapping = {
        accountNumber: "account_number",
        firstName: "first_name",
        lastName: "last_name",
        taxIdentityNumber: "tax_identity_number",
        taxIdentityType: "tax_identity_type",
    };

    static toEntity(dto: UpdateProfileDTO): Partial<Profile> {
        const entityData: Partial<Profile> = {};

        Object.entries(dto).forEach(([key, value]) => {
            if (value && this.fieldMapping[key]) {
                entityData[this.fieldMapping[key]] = value;
            }
        });

        return entityData;
    }
}

export class QueryProfilesResponseDTO {
    @ApiProperty({ example: "123e4567-e89b-12d3-a456-426614174000" })
    @IsUUID()
    id: string;

    @ApiProperty({ example: "John" })
    @IsNotEmpty()
    @IsString()
    firstName: string;

    @ApiProperty({ example: "Doe" })
    @IsNotEmpty()
    @IsString()
    lastName: string;

    @ApiProperty({ example: "john.doe@example.com" })
    @IsNotEmpty()
    @IsString()
    mail: string;

    @ApiProperty({ example: ProfileStatus.ACTIVE, enum: ProfileStatus })
    @IsNotEmpty()
    @IsEnum(ProfileStatus)
    status: ProfileStatus;

    @ApiProperty({ example: UserGroup.USER, enum: UserGroup })
    @IsNotEmpty()
    @IsEnum(UserGroup)
    role: UserGroup;

    @ApiProperty({ example: "12345678901", nullable: true })
    @IsNotEmpty()
    @IsString()
    @Length(11, 11)
    @Matches(/^\d+$/)
    taxIdentityNumber: string | null;

    @ApiProperty({ example: "CUIL", enum: TaxIdentityType, nullable: true })
    @IsNotEmpty()
    @IsEnum(TaxIdentityType)
    taxIdentityType: TaxIdentityType | null;

    static fromProfile(profileDetails: ProfileDetails): QueryProfilesResponseDTO {
        const getProfileResponseDTO = new QueryProfilesResponseDTO();

        getProfileResponseDTO.id = profileDetails.id;
        getProfileResponseDTO.firstName = profileDetails.firstName;
        getProfileResponseDTO.lastName = profileDetails.lastName;
        getProfileResponseDTO.mail = profileDetails.mail;
        getProfileResponseDTO.status = profileDetails.status;
        getProfileResponseDTO.role = profileDetails.role;
        getProfileResponseDTO.taxIdentityNumber = profileDetails.taxIdentityNumber;
        getProfileResponseDTO.taxIdentityType = profileDetails.taxIdentityType;

        return getProfileResponseDTO;
    }

    static fromProfileList(profiles: ProfileDetails[]): QueryProfilesResponseDTO[] {
        return profiles.map(profile => QueryProfilesResponseDTO.fromProfile(profile));
    }
}

class ProfilesPaginationMetaDTO {
    @ApiProperty({ example: 7, description: "Total number of items in page" })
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

    static fromParams(total: number, pagination: PaginationQueryDTO): ProfilesPaginationMetaDTO {
        const paginationMetaDTO = new ProfilesPaginationMetaDTO();
        paginationMetaDTO.total = total;
        paginationMetaDTO.page = pagination.page;
        paginationMetaDTO.limit = pagination.limit;
        paginationMetaDTO.totalPages = Math.ceil(total / pagination.limit);

        return paginationMetaDTO;
    }
}

export class QueryProfilesPaginatedResponseDTO {
    @ApiProperty({ type: [QueryProfilesResponseDTO] })
    @IsArray()
    data: QueryProfilesResponseDTO[];

    @ApiProperty({ type: ProfilesPaginationMetaDTO })
    meta: ProfilesPaginationMetaDTO;

    static fromEntity(
        profiles: ProfileDetails[],
        total: number,
        pagination: PaginationQueryDTO
    ): QueryProfilesPaginatedResponseDTO {
        const queryProfilesPaginatedResponseDTO = new QueryProfilesPaginatedResponseDTO();
        queryProfilesPaginatedResponseDTO.data = QueryProfilesResponseDTO.fromProfileList(profiles);
        queryProfilesPaginatedResponseDTO.meta = ProfilesPaginationMetaDTO.fromParams(
            total,
            pagination
        );

        return queryProfilesPaginatedResponseDTO;
    }
}

export class UpdateUserRoleDTO {
    @ApiProperty({
        example: ["user1@example.com", "user2@example.com"],
        description: "List of user emails to update",
        type: [String],
    })
    @IsArray()
    @ArrayMinSize(1)
    @IsEmail({}, { each: true })
    emails: string[];

    @ApiProperty({
        example: UserGroup.ADMIN,
        enum: UserGroup,
        description: "New role to assign to the users",
    })
    @IsNotEmpty()
    @IsEnum(UserGroup)
    role: UserGroup;
}
