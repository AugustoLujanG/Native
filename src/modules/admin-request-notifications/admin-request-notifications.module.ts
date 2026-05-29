import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { NotificationsModule } from "../notifications/notifications.module";
import { ProfileModule } from "../profile/profile.module";
import { AdminRequestNotificationsController } from "./admin-request-notifications.controller";
import { AdminRequestNotificationsService } from "./admin-request-notifications.service";
import { AdminRequestNotificationRecipient } from "./entities/admin-request-notification-recipient.entity";

@Module({
    imports: [
        TypeOrmModule.forFeature([AdminRequestNotificationRecipient]),
        ProfileModule,
        NotificationsModule,
    ],
    controllers: [AdminRequestNotificationsController],
    providers: [AdminRequestNotificationsService],
    exports: [AdminRequestNotificationsService],
})
export class AdminRequestNotificationsModule {}
