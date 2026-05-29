import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Translation } from "./entities/translation.entity";
import { TranslationFactory } from "./factories/translation.factory";
import { TranslationsService } from "./translations.service";

@Module({
    imports: [TypeOrmModule.forFeature([Translation])],
    providers: [TranslationsService, TranslationFactory],
    exports: [TranslationsService, TranslationFactory],
})
export class TranslationsModule {}
