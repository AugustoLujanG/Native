import { Module, forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FilesModule } from "../files/files.module";
import { NewsletterModule } from "../newsletter/newsletter.module";
import { Translation } from "../translations/entities/translation.entity";
import { TranslationsModule } from "../translations/translations.module";
import { YouthEducationContent } from "./entities/youth-education-content.entity";
import { YouthEducationSubsection } from "./entities/youth-education-subsection.entity";
import { YouthEducationContentController } from "./youth-education-content.controller";
import { YouthEducationContentService } from "./youth-education-content.service";

@Module({
    imports: [
        TypeOrmModule.forFeature([YouthEducationContent, YouthEducationSubsection, Translation]),
        TranslationsModule,
        FilesModule,
        forwardRef(() => NewsletterModule),
    ],
    controllers: [YouthEducationContentController],
    providers: [YouthEducationContentService],
    exports: [YouthEducationContentService],
})
export class YouthEducationContentModule {}
