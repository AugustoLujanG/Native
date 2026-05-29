import { Translation } from "../../translations/entities/translation.entity";
import { Member } from "../entities/member.entity";

export interface MemberDetails {
    readonly id: string;
    readonly type: string;
    readonly name: string;
    readonly imageFileId: string | null;
    imageUrl?: string;
    readonly order: number;
    readonly translations: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };
    readonly created_at: Date;
    readonly updated_at: Date;
}

export class MemberMapper {
    static toMemberDetails(member: Member, translations?: Translation[]): MemberDetails {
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
            id: member.id,
            type: member.type,
            name: member.name,
            imageFileId: member.image_file_id,
            order: member.order,
            translations: translationsMap,
            created_at: member.created_at,
            updated_at: member.updated_at,
        };
    }

    static fromEntity(member: Member): Member {
        return member;
    }
}
