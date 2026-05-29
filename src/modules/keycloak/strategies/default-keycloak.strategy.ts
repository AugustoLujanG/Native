import { Injectable } from "@nestjs/common";
import { KeycloakConfigStrategy } from "../interfaces/keycloak-config.interface";

@Injectable()
export class DefaultKeycloakStrategy extends KeycloakConfigStrategy {
    getKeycloakServerUrl(): string {
        return process.env.KEYCLOAK_SERVER_URL;
    }

    getKeycloakRealm(): string {
        return process.env.KEYCLOAK_REALM;
    }

    getKeycloakClientId(): string {
        return process.env.KEYCLOAK_CLIENT_ID;
    }

    getKeycloakClientSecretKey(): string {
        return process.env.KEYCLOAK_CLIENT_SECRET_KEY;
    }

    getGrantType(): string {
        return process.env.GRANT_TYPE;
    }
}
