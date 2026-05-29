import { TeachingRequest } from "../entities/teaching-request.entity";

function reviewedByDisplay(row: TeachingRequest): string | null {
    if (!row.reviewed_by) {
        return null;
    }

    const mail = row.reviewer?.mail?.trim();

    if (mail) {
        return mail;
    }

    return row.reviewed_by;
}

export interface TeachingRequestDetails {
    readonly id: string;
    readonly description: string;
    readonly email: string;
    readonly fileId: string | null;
    readonly grade_level: string;
    readonly hasFile: boolean;
    readonly institution_name: string;
    readonly number_of_students: number | null;
    readonly phone: string;
    readonly profile_id: string | null;
    readonly reviewed_at: Date | null;
    readonly reviewed_by_display: string | null;
    readonly reviewed_by: string | null;
    readonly status: string;
    readonly teacher_name: string;
    readonly type_of_requesting: string;
    readonly created_at: Date;
    readonly updated_at: Date;
}

export interface TeachingRequestListItem {
    readonly id: string;
    readonly description: string;
    readonly email: string;
    readonly grade_level: string;
    readonly hasFile: boolean;
    readonly institution_name: string;
    readonly number_of_students: number | null;
    readonly phone: string;
    readonly profile_id: string | null;
    readonly reviewed_at: Date | null;
    readonly reviewed_by_display: string | null;
    readonly reviewed_by: string | null;
    readonly status: string;
    readonly teacher_name: string;
    readonly type_of_requesting: string;
    readonly created_at: Date;
    readonly updated_at: Date;
}

export class TeachingRequestMapper {
    static toTeachingRequestDetails(row: TeachingRequest): TeachingRequestDetails {
        return {
            id: row.id,
            description: row.description,
            email: row.email,
            fileId: row.file_id,
            grade_level: row.grade_level,
            hasFile: !!row.file_id,
            institution_name: row.institution_name,
            number_of_students: row.number_of_students,
            phone: row.phone,
            profile_id: row.profile_id,
            reviewed_at: row.reviewed_at,
            reviewed_by_display: reviewedByDisplay(row),
            reviewed_by: row.reviewed_by,
            status: row.status,
            teacher_name: row.teacher_name,
            type_of_requesting: row.type_of_requesting,
            created_at: row.created_at,
            updated_at: row.updated_at,
        };
    }

    static toListItem(row: TeachingRequest): TeachingRequestListItem {
        const d = this.toTeachingRequestDetails(row);

        return {
            id: d.id,
            description: d.description,
            email: d.email,
            grade_level: d.grade_level,
            hasFile: d.hasFile,
            institution_name: d.institution_name,
            number_of_students: d.number_of_students,
            phone: d.phone,
            profile_id: d.profile_id,
            reviewed_at: d.reviewed_at,
            reviewed_by_display: d.reviewed_by_display,
            reviewed_by: d.reviewed_by,
            status: d.status,
            teacher_name: d.teacher_name,
            type_of_requesting: d.type_of_requesting,
            created_at: d.created_at,
            updated_at: d.updated_at,
        };
    }
}
