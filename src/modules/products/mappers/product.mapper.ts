import { Translation } from "../../translations/entities/translation.entity";
import { Product } from "../entities/product.entity";

export interface ProductDetails {
    readonly id: string;
    readonly price: number;
    readonly stock: number;
    readonly imageFileId: string | null;
    imageUrl?: string;
    readonly translations: {
        [languageCode: string]: {
            [key: string]: string;
        };
    };
    readonly created_at: Date;
    readonly updated_at: Date;
}

export class ProductMapper {
    static toProductDetails(product: Product, translations?: Translation[]): ProductDetails {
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
            id: product.id,
            price: product.price,
            stock: product.stock,
            imageFileId: product.image_file_id,
            translations: translationsMap,
            created_at: product.created_at,
            updated_at: product.updated_at,
        };
    }
}
