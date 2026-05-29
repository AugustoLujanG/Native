import { Translation } from "../../translations/entities/translation.entity";
import { YouthEducationContent } from "../entities/youth-education-content.entity";
import { YouthEducationContentType } from "../enums/youth-education-content-type.enum";

export interface YouthEducationContentDetails {
    readonly id: string;
    readonly contentType: YouthEducationContentType;
    readonly youtube_url: string | null;
    readonly spotify_url: string | null;
    readonly fileId: string | null;
    fileUrl?: string;
    readonly translations: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };
    readonly subsections: {
        id: string;
        name: string;
    }[];
    readonly created_at: Date;
    readonly updated_at: Date;
}

export class YouthEducationContentMapper {
    static toDetails(
        content: YouthEducationContent,
        contentTranslations?: Translation[]
    ): YouthEducationContentDetails {
        const translationsMap: {
            [languageCode: string]: {
                [key: string]: string;
            };
        } = {};

        if (contentTranslations) {
            contentTranslations.forEach(translation => {
                const langCode = translation.language_code;

                const key = translation.key;

                if (!translationsMap[langCode]) {
                    translationsMap[langCode] = {};
                }

                translationsMap[langCode][key] = translation.value;
            });
        }

        const subsections = (content.subsections ?? []).map(sub => ({
            id: sub.id,
            name: sub.name,
        }));

        return {
            id: content.id,
            contentType: content.content_type,
            youtube_url: content.youtube_url,
            spotify_url: content.spotify_url,
            fileId: content.file_id,
            translations: translationsMap,
            subsections,
            created_at: content.created_at,
            updated_at: content.updated_at,
        };
    }
}
