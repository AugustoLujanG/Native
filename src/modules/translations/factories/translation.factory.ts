import { Injectable } from "@nestjs/common";
import { Translation } from "../entities/translation.entity";
import { EntityType } from "../enums/entity-type.enum";
import { LanguageCode } from "../enums/language-code.enum";
import { TranslationKey } from "../enums/translation-key.enum";
import { TranslationsService } from "../translations.service";

export interface TranslationMap {
    [languageCode: string]: {
        [key: string]: string;
    };
}

@Injectable()
export class TranslationFactory {
    constructor(private readonly translationsService: TranslationsService) {}

    async createEntityWithTranslations<T extends { id: string }>(
        entity: T,
        entityType: EntityType,
        translations: TranslationMap
    ): Promise<void> {
        const translationPromises: Promise<Translation>[] = [];

        for (const languageCode in translations) {
            const languageTranslations = translations[languageCode];

            for (const key in languageTranslations) {
                const value = languageTranslations[key];
                if (!value || String(value).trim() === "") {
                    continue;
                }
                const langCode = languageCode as LanguageCode;
                const translationKey = key as TranslationKey;

                const promise = this.translationsService.createTranslation(
                    entityType,
                    entity.id,
                    langCode,
                    translationKey,
                    value
                );

                translationPromises.push(promise);
            }
        }

        await Promise.all(translationPromises);
    }

    async updateEntityTranslations(
        entityId: string,
        entityType: EntityType,
        translations: TranslationMap
    ): Promise<void> {
        const updatePromises: Promise<Translation>[] = [];

        for (const languageCode in translations) {
            const languageTranslations = translations[languageCode];

            for (const key in languageTranslations) {
                const value = languageTranslations[key];
                if (!value || String(value).trim() === "") {
                    continue;
                }
                const langCode = languageCode as LanguageCode;
                const translationKey = key as TranslationKey;

                const promise = this.translationsService.updateTranslation(
                    entityType,
                    entityId,
                    langCode,
                    translationKey,
                    value
                );

                updatePromises.push(promise);
            }
        }

        await Promise.all(updatePromises);
    }
}
