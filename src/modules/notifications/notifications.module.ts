import { HttpModule } from "@nestjs/axios";
import { Module, forwardRef } from "@nestjs/common";
import { KeycloakModule } from "../keycloak/keycloak.module";
import { MeetingsModule } from "../meetings/meetings.module";
import { EmailStrategy } from "./interfaces/email-strategy.interface";
import { NotificationsService } from "./notifications.service";
import { MeetingReminderScheduler } from "./schedulers/meeting-reminder.scheduler";
import { KeycloakEmailStrategy } from "./strategies/keycloak-email.strategy";
import { NodemailerEmailStrategy } from "./strategies/nodemailer-email.strategy";

@Module({
    imports: [
        HttpModule.registerAsync({
            useFactory: () => ({
                timeout: parseInt(process.env.REQUEST_TIMEOUT),
            }),
        }),
        KeycloakModule,
        forwardRef(() => MeetingsModule),
    ],
    providers: [
        NotificationsService,
        MeetingReminderScheduler,
        {
            provide: EmailStrategy,
            useClass: NodemailerEmailStrategy,
        },
        KeycloakEmailStrategy,
    ],
    exports: [NotificationsService, KeycloakEmailStrategy],
})
export class NotificationsModule {}
