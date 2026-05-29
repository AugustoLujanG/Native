import { Module, forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FilesModule } from "../files/files.module";
import { NewsletterModule } from "../newsletter/newsletter.module";
import { Translation } from "../translations/entities/translation.entity";
import { TranslationsModule } from "../translations/translations.module";
import { VideoLabel } from "./entities/video-label.entity";
import { Video } from "./entities/video.entity";
import { VideosController } from "./videos.controller";
import { VideosService } from "./videos.service";

@Module({
    imports: [
        TypeOrmModule.forFeature([Video, VideoLabel, Translation]),
        TranslationsModule,
        FilesModule,
        forwardRef(() => NewsletterModule),
    ],
    controllers: [VideosController],
    providers: [VideosService],
    exports: [VideosService],
})
export class VideosModule {}
