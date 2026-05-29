import { Translation } from "../../translations/entities/translation.entity";
import { Plan } from "../entities/plan.entity";

export interface PlanDetails {
    readonly id: string;
    readonly amount: number;
    readonly translations: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };
    readonly included_items: {
        id: string;
        translations: {
            [languageCode: string]: {
                [key: string]: string;
            };
        };
    }[];
    readonly created_at: Date;
    readonly updated_at: Date;
}

export class PlanMapper {
    static async toPlanDetails(
        plan: Plan,
        planTranslations?: Translation[],
        itemTranslationsMap?: Map<string, Translation[]>
    ): Promise<PlanDetails> {
        const translationsMap: {
            [languageCode: string]: {
                [key: string]: string;
            };
        } = {};

        if (planTranslations) {
            planTranslations.forEach(translation => {
                const langCode = translation.language_code;
                const key = translation.key;

                if (!translationsMap[langCode]) {
                    translationsMap[langCode] = {};
                }

                translationsMap[langCode][key] = translation.value;
            });
        }

        const includedItems = plan.included_items
            ? await Promise.all(
                  plan.included_items.map(async item => {
                      const itemTranslations = itemTranslationsMap?.get(item.id) || [];
                      const itemTranslationsObj: {
                          [languageCode: string]: {
                              [key: string]: string;
                          };
                      } = {};

                      itemTranslations.forEach(translation => {
                          const langCode = translation.language_code;
                          const key = translation.key;

                          if (!itemTranslationsObj[langCode]) {
                              itemTranslationsObj[langCode] = {};
                          }

                          itemTranslationsObj[langCode][key] = translation.value;
                      });

                      return {
                          id: item.id,
                          translations: itemTranslationsObj,
                      };
                  })
              )
            : [];

        return {
            id: plan.id,
            amount: plan.amount,
            translations: translationsMap,
            included_items: includedItems,
            created_at: plan.created_at,
            updated_at: plan.updated_at,
        };
    }
}
