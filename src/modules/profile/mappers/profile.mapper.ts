import { UserGroup } from "../../keycloak/enums/groups.enum";
import { Profile } from "../entities/profile.entity";
import { ProfileStatus, TaxIdentityType } from "../enums/profile.enum";

export interface ProfileDetails {
    readonly id: string;
    readonly firstName: string | null;
    readonly lastName: string;
    readonly mail: string;
    readonly status: ProfileStatus;
    readonly role: UserGroup;
    readonly taxIdentityNumber: string | null;
    readonly taxIdentityType: TaxIdentityType | null;
    readonly avatarFileId: string | null;
}

export class ProfileMapper {
    static toProfileDetails(profile: Profile): ProfileDetails {
        return {
            id: profile.id,
            avatarFileId: profile.avatar_file_id ?? null,
            firstName: profile.first_name,
            lastName: profile.last_name,
            mail: profile.mail,
            role: profile.role,
            status: profile.status,
            taxIdentityNumber: profile.tax_identity_number,
            taxIdentityType: profile.tax_identity_type,
        };
    }
}
