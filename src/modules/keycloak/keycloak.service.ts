import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { isAxiosError } from "axios";
import { lastValueFrom } from "rxjs";
import { ExternalServiceError } from "src/errors/domain.error";
import { Profile } from "../profile/entities/profile.entity";
import { UserGroup } from "./enums/groups.enum";
import { GroupInfo } from "./interfaces/keycloak.interface";
import { KeycloakTokenService } from "./keycloak-token.service";

type ErrorWithResponse = Error & {
    response?: { data?: unknown; status?: number };
};

function httpClientErrorMessage(error: unknown): string {
    if (!(error instanceof Error)) {
        return String(error);
    }

    const data = (error as ErrorWithResponse).response?.data;

    if (data) {
        if (typeof data === "string") {
            return data;
        }

        if (typeof data === "object" && "message" in data) {
            const msg = (data as { message: unknown }).message;

            if (typeof msg === "string") {
                return msg;
            }
        }
    }

    return error.message;
}

function keycloakResponseBodyForLog(error: unknown): string {
    if (!(error instanceof Error)) {
        return "";
    }

    const data = (error as ErrorWithResponse).response?.data;

    if (data === undefined) {
        return "";
    }

    return typeof data === "string" ? data : JSON.stringify(data);
}

@Injectable()
export class KeycloakService {
    private readonly logger = new Logger(`${process.env.SERVICE_NAME}`);

    constructor(
        private readonly httpService: HttpService,
        private readonly tokenService: KeycloakTokenService
    ) {}

    async getToken() {
        try {
            return await this.tokenService.getToken();
        } catch (error) {
            this.logger.error(`Error getting Keycloak token: ${httpClientErrorMessage(error)}`);
            throw new ExternalServiceError(
                "Keycloak",
                `Error getting Keycloak token: ${httpClientErrorMessage(error)}`
            );
        }
    }

    async createUser(
        profile: Partial<Profile>,
        groupName: UserGroup = UserGroup.USER
    ): Promise<string> {
        try {
            const token = await this.getToken();

            const payload = {
                username: profile.mail.toLowerCase(),
                email: profile.mail.toLowerCase(),
                enabled: false,
                firstName: profile.first_name,
                lastName: profile.last_name,
                credentials: [
                    {
                        type: "password",
                        value: profile.mail,
                        temporary: true,
                    },
                ],
            };

            const request = this.httpService.post(
                `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users`,
                payload,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            const response = await lastValueFrom(request);

            const location = response.headers.location;
            const userId = location.substring(location.lastIndexOf("/") + 1);

            await this.addUserToGroup(userId, groupName, token);

            await this.enableUserAndSendVerificationEmail(userId);

            return userId;
        } catch (error) {
            this.logger.error(`Error creating user: ${httpClientErrorMessage(error)}`);

            throw new ExternalServiceError(
                "Keycloak",
                `Error creating keycloak user: ${httpClientErrorMessage(error)}`
            );
        }
    }

    private async addUserToGroup(
        userId: string,
        groupName: UserGroup,
        token: string
    ): Promise<void> {
        try {
            const groupId = await this.getGroupIdByName(groupName, token);

            const addToGroupRequest = this.httpService.put(
                `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users/${userId}/groups/${groupId}`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            await lastValueFrom(addToGroupRequest);
        } catch (error) {
            this.logger.error(`Error adding user to group: ${httpClientErrorMessage(error)}`);

            await this.deleteUser(userId, token);

            throw new ExternalServiceError(
                "Keycloak",
                `Error adding user to group: ${httpClientErrorMessage(error)}`
            );
        }
    }

    private async getGroupIdByName(groupName: UserGroup, token: string): Promise<string> {
        try {
            const request = this.httpService.get(
                `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/groups`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const response = await lastValueFrom(request);
            const groups = response.data;

            const group = groups.find((g: GroupInfo) => g.name === groupName);

            if (!group) {
                throw new Error(`Group ${groupName} not found in Keycloak`);
            }

            return group.id;
        } catch (error) {
            this.logger.error(`Error getting group ID: ${httpClientErrorMessage(error)}`);

            throw new ExternalServiceError(
                "Keycloak",
                `Error getting group ID: ${httpClientErrorMessage(error)}`
            );
        }
    }

    async deleteUser(userId: string, token?: string): Promise<void> {
        try {
            if (!token) {
                token = await this.getToken();
            }

            const request = this.httpService.delete(
                `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users/${userId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            await lastValueFrom(request);
        } catch (error) {
            this.logger.error(`Error deleting user: ${httpClientErrorMessage(error)}`);

            throw new ExternalServiceError(
                "Keycloak",
                `Error deleting user: ${httpClientErrorMessage(error)}`
            );
        }
    }

    async enableUserAndSendVerificationEmail(userId: string): Promise<void> {
        try {
            const token = await this.getToken();

            const payloadToUpdateUser = {
                enabled: true,
            };

            // Apply user update (enable)
            const updateRequest = this.httpService.put(
                `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users/${userId}`,
                payloadToUpdateUser,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            await lastValueFrom(updateRequest);

            // Send verification email
            await this.sendVerifyEmail(userId, token);
        } catch (error) {
            this.logger.error(
                `Error enabling user and sending verification email: ${httpClientErrorMessage(error)}`
            );

            throw new ExternalServiceError(
                "Keycloak",
                `Error enabling keycloak user and sending verification email: ${httpClientErrorMessage(error)}`
            );
        }
    }

    private async sendVerifyEmail(userId: string, token: string): Promise<void> {
        try {
            const request = this.httpService.put(
                `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users/${userId}/send-verify-email`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            await lastValueFrom(request);
        } catch (error) {
            const kcDetail = keycloakResponseBodyForLog(error);
            this.logger.error(
                `Error sending verify email: ${httpClientErrorMessage(error)}${kcDetail ? ` | Keycloak: ${kcDetail}` : ""}`
            );

            await this.deleteUser(userId, token);

            throw new ExternalServiceError(
                "Keycloak",
                `Error sending verify email: ${httpClientErrorMessage(error)}`
            );
        }
    }

    async disableUser(userId: string): Promise<void> {
        try {
            const token = await this.getToken();

            const payloadToUpdateUser = {
                enabled: false,
            };

            const updateRequest = this.httpService.put(
                `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users/${userId}`,
                payloadToUpdateUser,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            await lastValueFrom(updateRequest);
        } catch (error) {
            this.logger.error(`Error disabling user: ${httpClientErrorMessage(error)}`);

            throw new ExternalServiceError(
                "Keycloak",
                `Error disabling keycloak user: ${httpClientErrorMessage(error)}`
            );
        }
    }

    async changeUserGroup(userId: string, newGroup: UserGroup): Promise<void> {
        try {
            const token = await this.getToken();

            // Get all groups the user is in
            const getUserGroupsRequest = this.httpService.get(
                `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users/${userId}/groups`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const userGroupsResponse = await lastValueFrom(getUserGroupsRequest);
            const userGroups = userGroupsResponse.data;

            // Remove user from all current groups
            for (const group of userGroups) {
                const removeFromGroupRequest = this.httpService.delete(
                    `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users/${userId}/groups/${group.id}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                await lastValueFrom(removeFromGroupRequest);
            }

            // Add user to new group
            await this.addUserToGroup(userId, newGroup, token);
        } catch (error) {
            this.logger.error(`Error changing user group: ${httpClientErrorMessage(error)}`);

            throw new ExternalServiceError(
                "Keycloak",
                `Error changing user group: ${httpClientErrorMessage(error)}`
            );
        }
    }

    async findUserIdByEmail(email: string): Promise<string | null> {
        try {
            const token = await this.getToken();
            const normalized = email.trim().toLowerCase();

            const request = this.httpService.get(
                `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users`,
                {
                    params: { email: normalized, exact: true },
                    headers: { Authorization: `Bearer ${token}` },
                }
            );

            const response = await lastValueFrom(request);
            const users = response.data;

            if (!users?.length) {
                return null;
            }

            return users[0].id;
        } catch (error) {
            this.logger.error(`Error finding user by email: ${httpClientErrorMessage(error)}`);

            throw new ExternalServiceError(
                "Keycloak",
                `Error finding user by email: ${httpClientErrorMessage(error)}`
            );
        }
    }

    async sendPasswordResetEmail(userId: string): Promise<void> {
        try {
            const token = await this.getToken();

            await lastValueFrom(
                this.httpService.put(
                    `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users/${userId}/execute-actions-email`,
                    ["UPDATE_PASSWORD"],
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json",
                        },
                    }
                )
            );
        } catch (error) {
            this.logger.error(
                `Error sending password reset email: ${httpClientErrorMessage(error)}`
            );

            throw new ExternalServiceError(
                "Keycloak",
                `Error sending password reset email: ${httpClientErrorMessage(error)}`
            );
        }
    }

    async updateUser(
        userId: string,
        data: {
            firstName?: string;
            lastName?: string;
            attributes?: Record<string, string[]>;
        }
    ): Promise<void> {
        try {
            const token = await this.getToken();
            const payload: Record<string, unknown> = {};

            if (data.firstName !== undefined) {
                payload.firstName = data.firstName;
            }

            if (data.lastName !== undefined) {
                payload.lastName = data.lastName;
            }

            if (data.attributes !== undefined) {
                payload.attributes = data.attributes;
            }

            if (Object.keys(payload).length === 0) {
                return;
            }

            await lastValueFrom(
                this.httpService.put(
                    `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users/${userId}`,
                    payload,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json",
                        },
                    }
                )
            );
        } catch (error) {
            this.logger.error(`Error updating user: ${httpClientErrorMessage(error)}`);

            throw new ExternalServiceError(
                "Keycloak",
                `Error updating user: ${httpClientErrorMessage(error)}`
            );
        }
    }

    async logoutUserSessions(userId: string): Promise<void> {
        try {
            const token = await this.getToken();

            await lastValueFrom(
                this.httpService.post(
                    `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users/${userId}/logout`,
                    {},
                    {
                        headers: { Authorization: `Bearer ${token}` },
                    }
                )
            );
        } catch (error) {
            this.logger.error(`Error logging out user sessions: ${httpClientErrorMessage(error)}`);

            throw new ExternalServiceError(
                "Keycloak",
                `Error logging out user sessions: ${httpClientErrorMessage(error)}`
            );
        }
    }

    async resetPassword(userId: string, newPassword: string, temporary = false): Promise<void> {
        try {
            const token = await this.getToken();

            await lastValueFrom(
                this.httpService.put(
                    `${process.env.KEYCLOAK_SERVER_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users/${userId}/reset-password`,
                    {
                        type: "password",
                        value: newPassword,
                        temporary,
                    },
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json",
                        },
                    }
                )
            );
        } catch (error) {
            this.logger.error(`Error resetting password: ${httpClientErrorMessage(error)}`);

            throw new ExternalServiceError(
                "Keycloak",
                `Error resetting password: ${httpClientErrorMessage(error)}`
            );
        }
    }

    async verifyUserPassword(email: string, password: string): Promise<boolean> {
        try {
            const tokenUrl = `${process.env.KEYCLOAK_SERVER_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/token`;

            const body = new URLSearchParams({
                grant_type: "password",
                client_id: process.env.KEYCLOAK_CLIENT_ID as string,
                client_secret: process.env.KEYCLOAK_CLIENT_SECRET_KEY as string,
                username: email.trim().toLowerCase(),
                password,
            });

            const response = await lastValueFrom(
                this.httpService.post(tokenUrl, body.toString(), {
                    headers: { "Content-Type": "application/x-www-form-urlencoded" },
                })
            );

            return Boolean(response.data?.access_token);
        } catch (error: unknown) {
            const httpStatus = isAxiosError(error)
                ? error.response?.status
                : (error as ErrorWithResponse).response?.status;

            const data = isAxiosError(error)
                ? error.response?.data
                : (error as ErrorWithResponse).response?.data;

            if (httpStatus === 400 || httpStatus === 401) {
                if (typeof data === "object" && data !== null) {
                    const oauthError = data as { error?: string };

                    if (
                        oauthError.error === "unauthorized_client" ||
                        oauthError.error === "invalid_client"
                    ) {
                        throw new ExternalServiceError(
                            "Keycloak",
                            "Password grant is not enabled for the service client"
                        );
                    }

                    if (
                        oauthError.error === "invalid_grant" ||
                        oauthError.error === "invalid_user_credentials"
                    ) {
                        return false;
                    }
                }

                return false;
            }

            this.logger.error(`Error verifying user password: ${httpClientErrorMessage(error)}`);

            throw new ExternalServiceError(
                "Keycloak",
                `Error verifying user password: ${httpClientErrorMessage(error)}`
            );
        }
    }
}
