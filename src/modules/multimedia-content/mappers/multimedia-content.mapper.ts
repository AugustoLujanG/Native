import { Translation } from "../../translations/entities/translation.entity";
import { MultimediaContent } from "../entities/multimedia-content.entity";

export interface MultimediaContentDetails {
    readonly id: string;
    readonly externalUrl: string | null;
    readonly fileId: string | null;
    fileUrl?: string;
    readonly type: string;
    readonly translations: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };
    readonly published_at: Date | null;
    readonly created_at: Date;
    readonly updated_at: Date;
}

export class MultimediaContentMapper {
    static toMultimediaContentDetails(
        multimediaContent: MultimediaContent,
        translations?: Translation[]
    ): MultimediaContentDetails {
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
            id: multimediaContent.id,
            externalUrl: multimediaContent.external_url ?? null,
            fileId: multimediaContent.file_id,
            translations: translationsMap,
            type: multimediaContent.type,
            published_at: multimediaContent.published_at ?? null,
            created_at: multimediaContent.created_at,
            updated_at: multimediaContent.updated_at,
        };
    }
}
