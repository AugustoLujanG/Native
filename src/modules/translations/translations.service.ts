import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
    DatabaseError,
    DomainError,
    NotFoundError,
    ValidationError,
} from "src/errors/domain.error";
import { QueryFailedError, Repository } from "typeorm";
import { Translation } from "./entities/translation.entity";
import { EntityType } from "./enums/entity-type.enum";
import { LanguageCode } from "./enums/language-code.enum";
import { TranslationKey } from "./enums/translation-key.enum";

@Injectable()
export class TranslationsService {
    private readonly logger = new Logger(TranslationsService.name);

    constructor(
        @InjectRepository(Translation)
        private readonly translationRepository: Repository<Translation>
    ) {}

    async createTranslation(
        entityType: EntityType,
        entityId: string,
        languageCode: LanguageCode,
        key: TranslationKey,
        value: string
    ): Promise<Translation> {
        try {
            this.validateTranslationData(entityType, entityId, languageCode, key, value);

            const translation = this.translationRepository.create({
                entity_type: entityType,
                entity_id: entityId,
                language_code: languageCode,
                key,
                value,
            });

            return await this.translationRepository.save(translation);
        } catch (error) {
            return this.handleError(error, "Error creating translation");
        }
    }

    async getTranslationsByEntity(
        entityType: EntityType,
        entityId: string
    ): Promise<Translation[]> {
        try {
            return await this.translationRepository.find({
                where: {
                    entity_type: entityType,
                    entity_id: entityId,
                },
            });
        } catch (error) {
            return this.handleError(error, "Error getting translations by entity");
        }
    }

    async getTranslation(
        entityType: EntityType,
        entityId: string,
        languageCode: LanguageCode,
        key: TranslationKey
    ): Promise<Translation | null> {
        try {
            return await this.translationRepository.findOne({
                where: {
                    entity_type: entityType,
                    entity_id: entityId,
                    language_code: languageCode,
                    key,
                },
            });
        } catch (error) {
            return this.handleError(error, "Error getting translation");
        }
    }

    async updateTranslation(
        entityType: EntityType,
        entityId: string,
        languageCode: LanguageCode,
        key: TranslationKey,
        value: string
    ): Promise<Translation> {
        try {
            this.validateValue(value);

            const translation = await this.getTranslation(entityType, entityId, languageCode, key);

            if (!translation) {
                return await this.createTranslation(entityType, entityId, languageCode, key, value);
            }

            translation.value = value;
            return await this.translationRepository.save(translation);
        } catch (error) {
            return this.handleError(error, "Error updating translation");
        }
    }

    async deleteTranslation(
        entityType: EntityType,
        entityId: string,
        languageCode: LanguageCode,
        key: TranslationKey
    ): Promise<void> {
        try {
            const translation = await this.getTranslation(entityType, entityId, languageCode, key);

            if (!translation) {
                throw new NotFoundError("Translation");
            }

            await this.translationRepository.remove(translation);
        } catch (error) {
            return this.handleError(error, "Error deleting translation");
        }
    }

    async deleteTranslationsByEntity(entityType: EntityType, entityId: string): Promise<void> {
        try {
            await this.translationRepository.delete({
                entity_type: entityType,
                entity_id: entityId,
            });
        } catch (error) {
            return this.handleError(error, "Error deleting translations by entity");
        }
    }

    private validateTranslationData(
        entityType: EntityType,
        entityId: string,
        languageCode: LanguageCode,
        key: TranslationKey,
        value: string
    ): void {
        if (!entityType) {
            throw new ValidationError("Entity type is required");
        }

        if (!entityId) {
            throw new ValidationError("Entity ID is required");
        }

        if (!languageCode) {
            throw new ValidationError("Language code is required");
        }

        if (!key) {
            throw new ValidationError("Translation key is required");
        }

        this.validateValue(value);
    }

    private validateValue(value: string): void {
        if (!value || value.trim().length === 0) {
            throw new ValidationError("Translation value is required");
        }
    }

    private handleError(error: any, message: string): never {
        if (error instanceof QueryFailedError) {
            throw new DatabaseError(`${message}: ${error.message}`);
        }

        if (error instanceof DomainError) {
            throw error;
        }

        throw new Error(error.message);
    }
}
