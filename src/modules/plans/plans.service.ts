import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
    DatabaseError,
    DomainError,
    NotFoundError,
    ValidationError,
} from "src/errors/domain.error";
import { QueryFailedError, Repository } from "typeorm";
import { Translation } from "../translations/entities/translation.entity";
import { EntityType } from "../translations/enums/entity-type.enum";
import { TranslationFactory } from "../translations/factories/translation.factory";
import { TranslationsService } from "../translations/translations.service";
import { CreatePlanDTO, CreatePlanIncludedItemDTO, UpdatePlanDTO } from "./dto/plan.dto";
import { PlanIncludedItem } from "./entities/plan-included-item.entity";
import { Plan } from "./entities/plan.entity";
import { PlanDetails, PlanMapper } from "./mappers/plan.mapper";

@Injectable()
export class PlansService {
    private readonly logger = new Logger(PlansService.name);

    constructor(
        @InjectRepository(Plan)
        private readonly planRepository: Repository<Plan>,
        @InjectRepository(PlanIncludedItem)
        private readonly planIncludedItemRepository: Repository<PlanIncludedItem>,
        private readonly translationsService: TranslationsService,
        private readonly translationFactory: TranslationFactory
    ) {}

    async create(createPlanDTO: CreatePlanDTO): Promise<PlanDetails> {
        try {
            const plan = await this.createPlan(createPlanDTO);
            await this.createPlanTranslations(plan.id, createPlanDTO.translations);
            if (createPlanDTO.includedItemIds && createPlanDTO.includedItemIds.length > 0) {
                await this.associateItemsToPlan(plan.id, createPlanDTO.includedItemIds);
            }
            return await this.getPlanWithTranslations(plan.id);
        } catch (error) {
            return this.handleError(error, "Error creating plan");
        }
    }

    async createPlanIncludedItem(
        createPlanIncludedItemDTO: CreatePlanIncludedItemDTO
    ): Promise<PlanIncludedItem> {
        try {
            const planIncludedItem = this.planIncludedItemRepository.create({});
            const savedItem = await this.planIncludedItemRepository.save(planIncludedItem);
            await this.translationFactory.createEntityWithTranslations(
                savedItem,
                EntityType.PLAN_INCLUDED_ITEM,
                createPlanIncludedItemDTO.translations
            );
            return savedItem;
        } catch (error) {
            return this.handleError(error, "Error creating plan included item");
        }
    }

    async getPlan(id: string): Promise<PlanDetails> {
        try {
            return await this.getPlanWithTranslations(id);
        } catch (error) {
            return this.handleError(error, "Error getting plan");
        }
    }

    async getAllPlans(
        page: number,
        limit: number
    ): Promise<{ plans: PlanDetails[]; total: number }> {
        try {
            this.validatePagination(page, limit);

            const skip = (page - 1) * limit;
            const [plans, total] = await this.planRepository.findAndCount({
                skip,
                take: limit,
                relations: ["included_items"],
                order: {
                    created_at: "DESC",
                },
            });

            const plansWithTranslations = await Promise.all(
                plans.map(plan => this.getPlanWithTranslations(plan.id))
            );

            return { plans: plansWithTranslations, total };
        } catch (error) {
            return this.handleError(error, "Error getting all plans");
        }
    }

    async updatePlan(id: string, updatePlanDTO: UpdatePlanDTO): Promise<PlanDetails> {
        try {
            const plan = await this.getPlanById(id);

            if (updatePlanDTO.amount) {
                plan.amount = updatePlanDTO.amount;
            }

            await this.planRepository.save(plan);

            if (updatePlanDTO.translations) {
                await this.translationFactory.updateEntityTranslations(
                    plan.id,
                    EntityType.PLAN,
                    updatePlanDTO.translations
                );
            }

            if (updatePlanDTO.includedItemIds) {
                await this.updatePlanItems(plan.id, updatePlanDTO.includedItemIds);
            }

            return await this.getPlanWithTranslations(plan.id);
        } catch (error) {
            return this.handleError(error, "Error updating plan");
        }
    }

    async deletePlan(id: string): Promise<void> {
        try {
            const plan = await this.getPlanById(id);
            await this.translationsService.deleteTranslationsByEntity(EntityType.PLAN, plan.id);
            await this.planRepository.remove(plan);
        } catch (error) {
            return this.handleError(error, "Error deleting plan");
        }
    }

    private async createPlan(createPlanDTO: CreatePlanDTO): Promise<Plan> {
        const plan = this.planRepository.create({
            amount: createPlanDTO.amount,
        });

        return await this.planRepository.save(plan);
    }

    private async createPlanTranslations(
        planId: string,
        translations: {
            [languageCode: string]: {
                [key: string]: string;
            };
        }
    ): Promise<void> {
        const plan = { id: planId } as Plan;
        await this.translationFactory.createEntityWithTranslations(
            plan,
            EntityType.PLAN,
            translations
        );
    }

    private async associateItemsToPlan(planId: string, itemIds: string[]): Promise<void> {
        const plan = await this.planRepository.findOne({
            where: { id: planId },
            relations: ["included_items"],
        });

        if (!plan) {
            throw new NotFoundError("Plan", planId);
        }

        const items = await this.planIncludedItemRepository.find({
            where: itemIds.map(id => ({ id })),
        });

        plan.included_items = items;
        await this.planRepository.save(plan);
    }

    private async updatePlanItems(planId: string, itemIds: string[]): Promise<void> {
        const plan = await this.planRepository.findOne({
            where: { id: planId },
            relations: ["included_items"],
        });

        if (!plan) {
            throw new NotFoundError("Plan", planId);
        }

        const items =
            itemIds.length > 0
                ? await this.planIncludedItemRepository.find({
                      where: itemIds.map(id => ({ id })),
                  })
                : [];

        plan.included_items = items;
        await this.planRepository.save(plan);
    }

    private async getPlanWithTranslations(planId: string): Promise<PlanDetails> {
        const plan = await this.planRepository.findOne({
            where: { id: planId },
            relations: ["included_items"],
        });

        if (!plan) {
            throw new NotFoundError("Plan", planId);
        }

        const planTranslations = await this.translationsService.getTranslationsByEntity(
            EntityType.PLAN,
            plan.id
        );

        const itemTranslationsMap = new Map<string, Translation[]>();
        if (plan.included_items && plan.included_items.length > 0) {
            await Promise.all(
                plan.included_items.map(async item => {
                    const translations = await this.translationsService.getTranslationsByEntity(
                        EntityType.PLAN_INCLUDED_ITEM,
                        item.id
                    );
                    itemTranslationsMap.set(item.id, translations);
                })
            );
        }

        return await PlanMapper.toPlanDetails(plan, planTranslations, itemTranslationsMap);
    }

    private async getPlanById(id: string): Promise<Plan> {
        const plan = await this.planRepository.findOne({
            where: { id },
        });

        if (!plan) {
            throw new NotFoundError("Plan", id);
        }

        return plan;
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
