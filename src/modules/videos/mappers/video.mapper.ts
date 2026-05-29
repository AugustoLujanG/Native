import { Translation } from "../../translations/entities/translation.entity";
import { Video } from "../entities/video.entity";

export interface VideoDetails {
    readonly id: string;
    readonly youtube_url: string | null;
    readonly spotify_url: string | null;
    readonly fileId: string | null;
    fileUrl?: string;
    readonly translations: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };
    readonly labels: {
        id: string;
        name: string;
    }[];
    readonly published_at: Date | null;
    readonly created_at: Date;
    readonly updated_at: Date;
}

export class VideoMapper {
    static toVideoDetails(video: Video, videoTranslations?: Translation[]): VideoDetails {
        const translationsMap: {
            [languageCode: string]: {
                [key: string]: string;
            };
        } = {};

        if (videoTranslations) {
            videoTranslations.forEach(translation => {
                const langCode = translation.language_code;
                const key = translation.key;

                if (!translationsMap[langCode]) {
                    translationsMap[langCode] = {};
                }

                translationsMap[langCode][key] = translation.value;
            });
        }

        const labels = (video.labels ?? []).map(l => ({
            id: l.id,
            name: l.name,
        }));

        return {
            id: video.id,
            fileId: video.file_id,
            labels,
            spotify_url: video.spotify_url,
            translations: translationsMap,
            youtube_url: video.youtube_url,
            published_at: video.published_at ?? null,
            created_at: video.created_at,
            updated_at: video.updated_at,
        };
    }
}
