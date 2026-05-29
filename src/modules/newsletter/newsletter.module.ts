import { Module, forwardRef } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { NotificationsModule } from "../notifications/notifications.module";
import { ProfileModule } from "../profile/profile.module";
import { NewsletterSubscriber } from "./entities/newsletter-subscriber.entity";
import { NewsletterBroadcastService } from "./newsletter-broadcast.service";
import { NewsletterController } from "./newsletter.controller";
import { NewsletterService } from "./newsletter.service";

@Module({
    imports: [
        TypeOrmModule.forFeature([NewsletterSubscriber]),
        forwardRef(() => NotificationsModule),
        ProfileModule,
        ConfigModule,
    ],
    controllers: [NewsletterController],
    providers: [NewsletterService, NewsletterBroadcastService],
    exports: [NewsletterService, NewsletterBroadcastService],
})
export class NewsletterModule {}
