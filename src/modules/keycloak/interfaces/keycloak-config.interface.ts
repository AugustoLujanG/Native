export abstract class KeycloakConfigStrategy {
    abstract getKeycloakServerUrl(): string;
    abstract getKeycloakRealm(): string;
    abstract getKeycloakClientId(): string;
    abstract getKeycloakClientSecretKey(): string;
    abstract getGrantType(): string;
}
