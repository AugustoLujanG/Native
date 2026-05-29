import { Module, forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FilesModule } from "../files/files.module";
import { KeycloakModule } from "../keycloak/keycloak.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { Profile } from "./entities/profile.entity";
import { ProfilesController } from "./profile.controller";
import { ProfilesService } from "./profile.service";

@Module({
    imports: [
        TypeOrmModule.forFeature([Profile]),
        KeycloakModule,
        FilesModule,
        forwardRef(() => NotificationsModule),
    ],
    controllers: [ProfilesController],
    providers: [ProfilesService],
    exports: [ProfilesService],
})
export class ProfileModule {}
