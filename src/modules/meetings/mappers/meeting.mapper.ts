import { Translation } from "../../translations/entities/translation.entity";
import { Meeting } from "../entities/meeting.entity";

export interface MeetingDetails {
    readonly id: string;
    readonly date: Date;
    readonly timezone: string;
    readonly location: string;
    readonly duration: number;
    readonly max_attendees: number | null;
    readonly status: string;
    readonly translations: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };
    readonly type: string;
    readonly created_at: Date;
    readonly updated_at: Date;
}

export class MeetingMapper {
    static toMeetingDetails(meeting: Meeting, translations?: Translation[]): MeetingDetails {
        const translationsMap: {
            [languageCode: string]: {
                [key: string]: string;
            };
        } = {};

        if (translations) {
            translations.forEach(translation => {
                const langCode = translation.language_code;
                const key = translation.key;

                if (!translationsMap[langCode]) {
                    translationsMap[langCode] = {};
                }

                translationsMap[langCode][key] = translation.value;
            });
        }

        return {
            id: meeting.id,
            date: meeting.date,
            timezone: meeting.timezone,
            duration: meeting.duration,
            location: meeting.location,
            max_attendees: meeting.max_attendees,
            status: meeting.status,
            translations: translationsMap,
            type: meeting.type,
            created_at: meeting.created_at,
            updated_at: meeting.updated_at,
        };
    }
}
