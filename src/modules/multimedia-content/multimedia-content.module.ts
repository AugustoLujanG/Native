import { Module, forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FilesModule } from "../files/files.module";
import { NewsletterModule } from "../newsletter/newsletter.module";
import { TranslationsModule } from "../translations/translations.module";
import { MultimediaContent } from "./entities/multimedia-content.entity";
import { MultimediaContentController } from "./multimedia-content.controller";
import { MultimediaContentService } from "./multimedia-content.service";

@Module({
    imports: [
        TypeOrmModule.forFeature([MultimediaContent]),
        TranslationsModule,
        FilesModule,
        forwardRef(() => NewsletterModule),
    ],
    controllers: [MultimediaContentController],
    providers: [MultimediaContentService],
    exports: [MultimediaContentService],
})
export class MultimediaContentModule {}
