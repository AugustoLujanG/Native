import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { KeycloakConfigStrategy } from "./interfaces/keycloak-config.interface";
import { KeycloakConfigService } from "./keycloak-config.service";
import { KeycloakTokenService } from "./keycloak-token.service";
import { KeycloakService } from "./keycloak.service";
import { DefaultKeycloakStrategy } from "./strategies/default-keycloak.strategy";

@Module({
    imports: [
        HttpModule.registerAsync({
            useFactory: () => ({
                timeout: parseInt(process.env.REQUEST_TIMEOUT),
            }),
        }),
    ],
    providers: [
        KeycloakConfigService,
        {
            provide: KeycloakConfigStrategy,
            useClass: DefaultKeycloakStrategy,
        },
        KeycloakTokenService,
        KeycloakService,
    ],
    exports: [KeycloakConfigService, KeycloakService, KeycloakTokenService],
})
export class KeycloakModule {}
