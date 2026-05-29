import { Volunteer } from "../entities/volunteer.entity";

function reviewedByDisplay(volunteer: Volunteer): string | null {
    if (!volunteer.reviewed_by) {
        return null;
    }

    const mail = volunteer.reviewer?.mail?.trim();

    if (mail) {
        return mail;
    }

    return volunteer.reviewed_by;
}

export interface VolunteerDetails {
    readonly id: string;
    readonly name: string;
    readonly lastname: string;
    readonly email: string;
    readonly phone: string;
    readonly description: string;
    readonly profile_id: string | null;
    readonly fileId: string | null;
    readonly hasFile: boolean;
    readonly status: string;
    readonly reviewed_by: string | null;
    /** Profile `mail` when the reviewer exists; otherwise the stored profile id. */
    readonly reviewed_by_display: string | null;
    readonly reviewed_at: Date | null;
    readonly created_at: Date;
    readonly updated_at: Date;
}

/** List view: no file id or binary payload; use hasFile + GET :id/file to download. */
export interface VolunteerApplicationListItem {
    readonly id: string;
    readonly name: string;
    readonly lastname: string;
    readonly email: string;
    readonly phone: string;
    readonly description: string;
    readonly profile_id: string | null;
    readonly hasFile: boolean;
    readonly status: string;
    readonly reviewed_by: string | null;
    readonly reviewed_by_display: string | null;
    readonly reviewed_at: Date | null;
    readonly created_at: Date;
    readonly updated_at: Date;
}

export class VolunteerMapper {
    static toVolunteerDetails(volunteer: Volunteer): VolunteerDetails {
        return {
            id: volunteer.id,
            name: volunteer.name,
            lastname: volunteer.lastname,
            email: volunteer.email,
            phone: volunteer.phone,
            description: volunteer.description,
            profile_id: volunteer.profile_id,
            fileId: volunteer.file_id,
            hasFile: !!volunteer.file_id,
            status: volunteer.status,
            reviewed_by: volunteer.reviewed_by,
            reviewed_by_display: reviewedByDisplay(volunteer),
            reviewed_at: volunteer.reviewed_at,
            created_at: volunteer.created_at,
            updated_at: volunteer.updated_at,
        };
    }

    static toListItem(volunteer: Volunteer): VolunteerApplicationListItem {
        const d = this.toVolunteerDetails(volunteer);
        return {
            id: d.id,
            name: d.name,
            lastname: d.lastname,
            email: d.email,
            phone: d.phone,
            description: d.description,
            profile_id: d.profile_id,
            hasFile: d.hasFile,
            status: d.status,
            reviewed_by: d.reviewed_by,
            reviewed_by_display: d.reviewed_by_display,
            reviewed_at: d.reviewed_at,
            created_at: d.created_at,
            updated_at: d.updated_at,
        };
    }
}
