import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ScheduleModule } from "@nestjs/schedule";
import { AuthGuard, KeycloakConnectModule, ResourceGuard, RoleGuard } from "nest-keycloak-connect";
import { LoggerModule } from "nestjs-pino";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { CorrelationIdMiddleware } from "./correlation_id/correlation_id.middleware";
import { getEnvPath } from "./envs/env.helpers";
import { AdminRequestNotificationsModule } from "./modules/admin-request-notifications/admin-request-notifications.module";
import { BibliographyModule } from "./modules/bibliography/bibliography.module";
import { DatabaseModule } from "./modules/database/database.module";
import { DonationsModule } from "./modules/donations/donations.module";
import { FilesModule } from "./modules/files/files.module";
import { KeycloakConfigService } from "./modules/keycloak/keycloak-config.service";
import { KeycloakModule } from "./modules/keycloak/keycloak.module";
import { MeetingsModule } from "./modules/meetings/meetings.module";
import { MembersModule } from "./modules/members/members.module";
import { MultimediaContentModule } from "./modules/multimedia-content/multimedia-content.module";
import { NewsletterModule } from "./modules/newsletter/newsletter.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { PlansModule } from "./modules/plans/plans.module";
import { ProductsModule } from "./modules/products/products.module";
import { ProfileModule } from "./modules/profile/profile.module";
import { SocialNetworksModule } from "./modules/social-networks/social-networks.module";
import { TeachingRequestsModule } from "./modules/teaching-requests/teaching-requests.module";
import { TranslationsModule } from "./modules/translations/translations.module";
import { VideosModule } from "./modules/videos/videos.module";
import { VolunteersModule } from "./modules/volunteers/volunteers.module";
import { YouthEducationContentModule } from "./modules/youth-education-content/youth-education-content.module";
import { configPinoLogging } from "./observability/logs";

const envFilePath: string = getEnvPath(`src/envs`);

@Module({
    imports: [
        ConfigModule.forRoot({
            envFilePath: envFilePath,
            isGlobal: true,
        }),
        ScheduleModule.forRoot(),

        // Pino logger config
        LoggerModule.forRoot(configPinoLogging(process.env.NODE_ENV)),
        KeycloakConnectModule.registerAsync({
            useExisting: KeycloakConfigService,
            imports: [KeycloakModule],
        }),

        DatabaseModule,
        ProfileModule,
        TranslationsModule,
        FilesModule,
        NotificationsModule,
        MembersModule,
        ProductsModule,
        DonationsModule,
        SocialNetworksModule,
        MultimediaContentModule,
        BibliographyModule,
        VolunteersModule,
        TeachingRequestsModule,
        AdminRequestNotificationsModule,
        VideosModule,
        PlansModule,
        MeetingsModule,
        NewsletterModule,
        YouthEducationContentModule,
    ],
    controllers: [AppController],
    providers: [
        AppService,
        // required by Keycloak.
        // These are in order! , see https://docs.nestjs.com/guards#binding-guards for more
        {
            provide: APP_GUARD,
            useClass: AuthGuard,
        },
        {
            provide: APP_GUARD,
            useClass: ResourceGuard,
        },
        {
            provide: APP_GUARD,
            useClass: RoleGuard,
        },
    ],
})
export class AppModule implements NestModule {
    // middleware correlation-id
    configure(consumer: MiddlewareConsumer) {
        consumer.apply(CorrelationIdMiddleware).forRoutes("*");
    }
}
