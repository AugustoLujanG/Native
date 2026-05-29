import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
    DatabaseError,
    DomainError,
    NotFoundError,
    ValidationError,
} from "src/errors/domain.error";
import { QueryFailedError, Repository } from "typeorm";
import { EntityType } from "../translations/enums/entity-type.enum";
import { TranslationFactory } from "../translations/factories/translation.factory";
import { TranslationsService } from "../translations/translations.service";
import { CreateSocialNetworkDTO, UpdateSocialNetworkDTO } from "./dto/social-network.dto";
import { SocialNetwork } from "./entities/social-network.entity";
import { SocialNetworkDetails, SocialNetworkMapper } from "./mappers/social-network.mapper";

@Injectable()
export class SocialNetworksService {
    private readonly logger = new Logger(SocialNetworksService.name);

    constructor(
        @InjectRepository(SocialNetwork)
        private readonly socialNetworkRepository: Repository<SocialNetwork>,
        private readonly translationsService: TranslationsService,
        private readonly translationFactory: TranslationFactory
    ) {}

    async create(createSocialNetworkDTO: CreateSocialNetworkDTO): Promise<SocialNetworkDetails> {
        try {
            const socialNetwork = await this.createSocialNetwork(createSocialNetworkDTO);
            await this.createSocialNetworkTranslations(
                socialNetwork.id,
                createSocialNetworkDTO.translations
            );
            return await this.getSocialNetworkWithTranslations(socialNetwork.id);
        } catch (error) {
            return this.handleError(error, "Error creating social network");
        }
    }

    async getSocialNetwork(id: string): Promise<SocialNetworkDetails> {
        try {
            return await this.getSocialNetworkWithTranslations(id);
        } catch (error) {
            return this.handleError(error, "Error getting social network");
        }
    }

    async getAllSocialNetworks(
        page: number,
        limit: number
    ): Promise<{ socialNetworks: SocialNetworkDetails[]; total: number }> {
        try {
            this.validatePagination(page, limit);

            const skip = (page - 1) * limit;
            const [socialNetworks, total] = await this.socialNetworkRepository.findAndCount({
                skip,
                take: limit,
                order: {
                    created_at: "DESC",
                },
            });

            const socialNetworksWithTranslations = await Promise.all(
                socialNetworks.map(socialNetwork =>
                    this.getSocialNetworkWithTranslations(socialNetwork.id)
                )
            );

            return { socialNetworks: socialNetworksWithTranslations, total };
        } catch (error) {
            return this.handleError(error, "Error getting all social networks");
        }
    }

    async updateSocialNetwork(
        id: string,
        updateSocialNetworkDTO: UpdateSocialNetworkDTO
    ): Promise<SocialNetworkDetails> {
        try {
            const socialNetwork = await this.getSocialNetworkById(id);

            if (updateSocialNetworkDTO.name) {
                socialNetwork.name = updateSocialNetworkDTO.name;
            }

            if (updateSocialNetworkDTO.url) {
                socialNetwork.url = updateSocialNetworkDTO.url;
            }

            if (updateSocialNetworkDTO.color) {
                socialNetwork.color = updateSocialNetworkDTO.color;
            }

            if (updateSocialNetworkDTO.visibility !== undefined) {
                socialNetwork.visibility = updateSocialNetworkDTO.visibility;
            }

            if (updateSocialNetworkDTO.comingSoon !== undefined) {
                socialNetwork.coming_soon = updateSocialNetworkDTO.comingSoon;
            }

            await this.socialNetworkRepository.save(socialNetwork);

            if (updateSocialNetworkDTO.translations) {
                await this.translationFactory.updateEntityTranslations(
                    socialNetwork.id,
                    EntityType.SOCIAL_NETWORK,
                    updateSocialNetworkDTO.translations
                );
            }

            return await this.getSocialNetworkWithTranslations(socialNetwork.id);
        } catch (error) {
            return this.handleError(error, "Error updating social network");
        }
    }

    async deleteSocialNetwork(id: string): Promise<void> {
        try {
            const socialNetwork = await this.getSocialNetworkById(id);
            await this.translationsService.deleteTranslationsByEntity(
                EntityType.SOCIAL_NETWORK,
                socialNetwork.id
            );
            await this.socialNetworkRepository.remove(socialNetwork);
        } catch (error) {
            return this.handleError(error, "Error deleting social network");
        }
    }

    private async createSocialNetwork(
        createSocialNetworkDTO: CreateSocialNetworkDTO
    ): Promise<SocialNetwork> {
        const socialNetwork = this.socialNetworkRepository.create({
            name: createSocialNetworkDTO.name,
            url: createSocialNetworkDTO.url,
            color: createSocialNetworkDTO.color,
            visibility: createSocialNetworkDTO.visibility ?? true,
            coming_soon: createSocialNetworkDTO.comingSoon ?? false,
        });

        return await this.socialNetworkRepository.save(socialNetwork);
    }

    private async createSocialNetworkTranslations(
        socialNetworkId: string,
        translations: {
            [languageCode: string]: {
                [key: string]: string;
            };
        }
    ): Promise<void> {
        const socialNetwork = { id: socialNetworkId } as SocialNetwork;
        await this.translationFactory.createEntityWithTranslations(
            socialNetwork,
            EntityType.SOCIAL_NETWORK,
            translations
        );
    }

    private async getSocialNetworkWithTranslations(
        socialNetworkId: string
    ): Promise<SocialNetworkDetails> {
        const socialNetwork = await this.getSocialNetworkById(socialNetworkId);
        const translations = await this.translationsService.getTranslationsByEntity(
            EntityType.SOCIAL_NETWORK,
            socialNetwork.id
        );

        return SocialNetworkMapper.toSocialNetworkDetails(socialNetwork, translations);
    }

    private async getSocialNetworkById(id: string): Promise<SocialNetwork> {
        const socialNetwork = await this.socialNetworkRepository.findOne({
            where: { id },
        });

        if (!socialNetwork) {
            throw new NotFoundError("SocialNetwork", id);
        }

        return socialNetwork;
    }

    private validatePagination(page: number, limit: number): void {
        if (limit < 10 || limit > 100) {
            throw new ValidationError("Limit must be between 10 and 100");
        }

        if (page < 1) {
            throw new ValidationError("Page must be greater than 0");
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
