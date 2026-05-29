import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AdminRequestNotificationsModule } from "../admin-request-notifications/admin-request-notifications.module";
import { FilesModule } from "../files/files.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { ProfileModule } from "../profile/profile.module";
import { TeachingRequest } from "./entities/teaching-request.entity";
import { TeachingRequestsController } from "./teaching-requests.controller";
import { TeachingRequestsService } from "./teaching-requests.service";

@Module({
    imports: [
        TypeOrmModule.forFeature([TeachingRequest]),
        ProfileModule,
        NotificationsModule,
        FilesModule,
        AdminRequestNotificationsModule,
    ],
    controllers: [TeachingRequestsController],
    providers: [TeachingRequestsService],
    exports: [TeachingRequestsService],
})
export class TeachingRequestsModule {}
