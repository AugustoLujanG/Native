import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { lastValueFrom } from "rxjs";
import { ExternalServiceError } from "src/errors/domain.error";
import { KeycloakTokenService } from "../../keycloak/keycloak-token.service";
import { EmailData, EmailStrategy } from "../interfaces/email-strategy.interface";

/**
 * Keycloak email strategy (e.g. email verification when creating users).
 * Does not use SMTP; triggers the user's VERIFY_EMAIL action in Keycloak.
 */
@Injectable()
export class KeycloakEmailStrategy extends EmailStrategy {
    private readonly logger = new Logger(KeycloakEmailStrategy.name);

    constructor(
        private readonly httpService: HttpService,
        private readonly tokenService: KeycloakTokenService
    ) {
        super();
    }

    async sendEmail(emailData: EmailData): Promise<void> {
        try {
            const accessToken = await this.tokenService.getToken();

            const keycloakUserId = await this.findUserByEmailInKeycloak(emailData.to, accessToken);

            if (!keycloakUserId) {
                throw new ExternalServiceError(
                    "Keycloak",
                    `Cannot send email to ${emailData.to}: user not found in Keycloak.`
                );
            }

            await this.triggerKeycloakActionEmail(keycloakUserId, accessToken);

            this.logger.log(`Keycloak action email triggered for ${emailData.to}`);
        } catch (error) {
            this.handleEmailError(error);
        }
    }

    private handleEmailError(error: unknown): never {
        const message = error instanceof Error ? error.message : String(error);

        this.logger.error(`Error sending email via Keycloak: ${message}`);

        const responseMessage =
            error && typeof error === "object" && "response" in error
                ? ((error as { response?: { data?: { message?: string } } }).response?.data
                      ?.message ?? message)
                : message;
        throw new ExternalServiceError("Keycloak", `Error sending email: ${responseMessage}`);
    }

    private async findUserByEmailInKeycloak(
        recipientEmail: string,
        accessToken: string
    ): Promise<string | null> {
        try {
            const usersResponse = await lastValueFrom(
                this.httpService.get(
                    `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users`,
                    {
                        params: { email: recipientEmail, exact: true },
                        headers: { Authorization: `Bearer ${accessToken}` },
                    }
                )
            );

            const users = usersResponse.data;
            if (!users?.length) {
                return null;
            }
            return users[0].id;
        } catch (lookupError) {
            this.logger.error(
                `Error finding user by email in Keycloak: ${(lookupError as Error)?.message}`
            );

            return null;
        }
    }

    private async triggerKeycloakActionEmail(
        keycloakUserId: string,
        accessToken: string
    ): Promise<void> {
        try {
            await lastValueFrom(
                this.httpService.put(
                    `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users/${keycloakUserId}/execute-actions-email`,
                    ["VERIFY_EMAIL"],
                    {
                        headers: {
                            Authorization: `Bearer ${accessToken}`,
                            "Content-Type": "application/json",
                        },
                    }
                )
            );
        } catch (error) {
            this.logger.error(
                `Error triggering Keycloak action email for user ${keycloakUserId}: ${(error as Error)?.message}`
            );
            throw error;
        }
    }
}
