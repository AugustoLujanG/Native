import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AdminRequestNotificationsModule } from "../admin-request-notifications/admin-request-notifications.module";
import { FilesModule } from "../files/files.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { ProfileModule } from "../profile/profile.module";
import { Volunteer } from "./entities/volunteer.entity";
import { VolunteersController } from "./volunteers.controller";
import { VolunteersService } from "./volunteers.service";

@Module({
    imports: [
        TypeOrmModule.forFeature([Volunteer]),
        ProfileModule,
        NotificationsModule,
        FilesModule,
        AdminRequestNotificationsModule,
    ],
    controllers: [VolunteersController],
    providers: [VolunteersService],
    exports: [VolunteersService],
})
export class VolunteersModule {}
