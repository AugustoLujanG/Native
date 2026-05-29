import { Module, forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { NewsletterModule } from "../newsletter/newsletter.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { Profile } from "../profile/entities/profile.entity";
import { TranslationsModule } from "../translations/translations.module";
import { MeetingNotification } from "./entities/meeting-notification.entity";
import { MeetingSubscription } from "./entities/meeting-subscription.entity";
import { Meeting } from "./entities/meeting.entity";
import { GoogleCalendarService } from "./google-calendar.service";
import { MeetingsController } from "./meetings.controller";
import { MeetingsService } from "./meetings.service";

@Module({
    imports: [
        TypeOrmModule.forFeature([Meeting, MeetingSubscription, MeetingNotification, Profile]),
        TranslationsModule,
        forwardRef(() => NotificationsModule),
        forwardRef(() => NewsletterModule),
    ],
    controllers: [MeetingsController],
    providers: [MeetingsService, GoogleCalendarService],
    exports: [MeetingsService],
})
export class MeetingsModule {}
