import { HttpService } from "@nestjs/axios";
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { lastValueFrom } from "rxjs";
import { ExternalServiceError } from "src/errors/domain.error";
import { getErrorLogDetail, getErrorMessage } from "src/helpers/error-message";
import { KeycloakConfigStrategy } from "./interfaces/keycloak-config.interface";

const DEFAULT_TIMEOUT = 5000;
const MAX_RETRIES = 5;
const RETRY_DELAY = 1000;

@Injectable()
export class KeycloakTokenService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(`${process.env.SERVICE_NAME}`);

    private accessToken: string;
    private accessTokenExpiresAt: number;
    private tokenRefreshInterval: NodeJS.Timeout;
    private isRefreshing = false;

    constructor(
        private readonly httpService: HttpService,
        private readonly configStrategy: KeycloakConfigStrategy
    ) {}

    onModuleInit() {
        this.scheduleTokenRefresh();
    }

    onModuleDestroy() {
        if (this.tokenRefreshInterval) {
            clearInterval(this.tokenRefreshInterval);
        }
    }

    async getToken() {
        try {
            if (
                !this.accessToken ||
                (Date.now() >= this.accessTokenExpiresAt && !this.isRefreshing)
            ) {
                await this.fetchTokenWithRetry(MAX_RETRIES, RETRY_DELAY);
            }
            return this.accessToken;
        } catch (error) {
            this.logger.error("Error getting token", error);
            throw error;
        }
    }

    private scheduleTokenRefresh() {
        const expiresIn = this.accessTokenExpiresAt - Date.now();
        this.tokenRefreshInterval = setTimeout(
            () => {
                this.fetchTokenWithRetry(MAX_RETRIES, RETRY_DELAY).catch(err => {
                    this.logger.error("An error occurred during scheduled token refresh", err);
                });
            },
            Math.max(0, expiresIn - 60000)
        );
    }

    private async fetchTokenWithRetry(retries: number, delay: number) {
        if (this.isRefreshing) {
            return;
        }
        this.isRefreshing = true;
        try {
            await this.fetchToken();
            this.scheduleTokenRefresh();
        } catch (error) {
            if (retries > 0) {
                this.logger.error(
                    `Retrying to fetch token in ${delay} ms, ${retries} attempts left. Error: ${getErrorLogDetail(error)}`
                );
                setTimeout(() => {
                    this.fetchTokenWithRetry(retries - 1, delay * 2).catch(err => {
                        this.logger.error("An error occurred during token refresh retry", err);
                    });
                }, delay);
            } else {
                this.logger.error(`Failed to fetch token after multiple retries: ${error}`);

                throw new ExternalServiceError(
                    "Keycloak",
                    `Failed to fetch token after multiple retries: ${getErrorMessage(error)}`
                );
            }
        } finally {
            this.isRefreshing = false;
        }
    }

    private async fetchToken() {
        try {
            const params = new URLSearchParams();

            params.append("client_id", `${this.configStrategy.getKeycloakClientId()}`);
            params.append("client_secret", `${this.configStrategy.getKeycloakClientSecretKey()}`);
            params.append("grant_type", `${this.configStrategy.getGrantType()}`);
            params.append("scope", `openid`);

            const request = this.httpService.post(
                `${this.configStrategy.getKeycloakServerUrl()}/realms/${this.configStrategy.getKeycloakRealm()}/protocol/openid-connect/token`,
                params,
                {
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded",
                        "Cache-Control": "no-cache",
                    },
                    timeout:
                        process.env.TIMEOUT_AUTH_SERVICE && Number(process.env.TIMEOUT_AUTH_SERVICE)
                            ? Number(process.env.TIMEOUT_AUTH_SERVICE)
                            : DEFAULT_TIMEOUT,
                }
            );

            const response = await lastValueFrom(request);
            const responseData = response.data;

            if (responseData.access_token) {
                this.accessToken = responseData.access_token;
                this.accessTokenExpiresAt = Date.now() + responseData.expires_in * 1000;
                this.logger.log("Token successfully refreshed");
            } else {
                throw new Error("No access token received");
            }
        } catch (error) {
            throw new ExternalServiceError(
                "Keycloak",
                `Error fetching token: ${getErrorMessage(error)}`
            );
        }
    }
}
