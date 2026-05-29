import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TranslationsModule } from "../translations/translations.module";
import { Plan } from "./entities/plan.entity";
import { PlanIncludedItem } from "./entities/plan-included-item.entity";
import { PlansController } from "./plans.controller";
import { PlansService } from "./plans.service";

@Module({
    imports: [TypeOrmModule.forFeature([Plan, PlanIncludedItem]), TranslationsModule],
    controllers: [PlansController],
    providers: [PlansService],
    exports: [PlansService],
})
export class PlansModule {}
