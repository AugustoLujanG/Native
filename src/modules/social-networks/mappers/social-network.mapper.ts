import { Translation } from "../../translations/entities/translation.entity";
import { SocialNetwork } from "../entities/social-network.entity";

export interface SocialNetworkDetails {
    readonly id: string;
    readonly name: string;
    readonly url: string;
    readonly color: string;
    readonly visibility: boolean;
    readonly coming_soon: boolean;
    readonly translations: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };
    readonly created_at: Date;
    readonly updated_at: Date;
}

export class SocialNetworkMapper {
    static toSocialNetworkDetails(
        socialNetwork: SocialNetwork,
        translations?: Translation[]
    ): SocialNetworkDetails {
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
            id: socialNetwork.id,
            name: socialNetwork.name,
            url: socialNetwork.url,
            color: socialNetwork.color,
            visibility: socialNetwork.visibility,
            coming_soon: socialNetwork.coming_soon,
            translations: translationsMap,
            created_at: socialNetwork.created_at,
            updated_at: socialNetwork.updated_at,
        };
    }
}
