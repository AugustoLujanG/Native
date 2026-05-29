import { applyDecorators } from "@nestjs/common";
import {
    ApiBadRequestResponse,
    ApiBody,
    ApiConflictResponse,
    ApiCreatedResponse,
    ApiExtraModels,
    ApiForbiddenResponse,
    ApiInternalServerErrorResponse,
    ApiNoContentResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
    ApiQuery,
    ApiUnauthorizedResponse,
    getSchemaPath,
} from "@nestjs/swagger";
import {
    ChangePasswordDTO,
    CreateProfileDTO,
    CreateProfileResponseDTO,
    ForgotPasswordDTO,
    GetProfileResponseDTO,
    QueryProfilesPaginatedResponseDTO,
    UpdateProfileDTO,
} from "../dto/profile.dto";
import { ProfileStatus, TaxIdentityType } from "../enums/profile.enum";
import {
    BadRequestErrorResponse,
    ConflictErrorResponse,
    ForbiddenErrorResponse,
    InternalServerErrorResponse,
    NotFoundErrorResponse,
    UnauthorizedErrorResponse,
} from "../swagger/classes.swagger";

function commonApiErrorResponses() {
    return [
        ApiBadRequestResponse({
            description: "Bad Request",
            type: BadRequestErrorResponse,
        }),
        ApiUnauthorizedResponse({
            description: "Unauthorized",
            type: UnauthorizedErrorResponse,
        }),
        ApiForbiddenResponse({
            description: "Forbidden",
            type: ForbiddenErrorResponse,
        }),
        ApiNotFoundResponse({
            description: "Not Found",
            type: NotFoundErrorResponse,
        }),
        ApiConflictResponse({
            description: "Conflict",
            type: ConflictErrorResponse,
        }),
        ApiInternalServerErrorResponse({
            description: "Internal Server Error",
            type: InternalServerErrorResponse,
        }),
    ];
}

export function ApiCreateProfile() {
    return applyDecorators(
        ApiOperation({
            summary: "Create profile",
            description: "Preloads a client",
        }),
        ApiBody({ type: CreateProfileDTO }),
        ApiCreatedResponse({
            description: "Preloads a client",
            type: CreateProfileResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetProfile() {
    return applyDecorators(
        ApiQuery({
            name: "mail",
            type: String,
            required: true,
            description: "The email of the profile to get",
        }),
        ApiQuery({ name: "id", type: String, required: false }),
        ApiQuery({ name: "firstName", type: String, required: false }),
        ApiQuery({ name: "lastName", type: String, required: false }),
        ApiQuery({ name: "phone", type: String, required: false }),
        ApiQuery({ name: "status", enum: ProfileStatus, required: false }),
        ApiQuery({ name: "taxIdentityNumber", type: String, required: false }),
        ApiQuery({ name: "taxIdentityType", enum: TaxIdentityType, required: false }),
        ApiQuery({ name: "createdAt", type: Date, required: false }),
        ApiOperation({
            summary: "Get profile",
            description: "Gets a client by email",
        }),
        ApiExtraModels(GetProfileResponseDTO),
        ApiOkResponse({
            description: "Gets a client by email",
            content: {
                "application/json": {
                    schema: {
                        $ref: getSchemaPath(GetProfileResponseDTO),
                    },
                },
            },
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiUpdateProfile() {
    return applyDecorators(
        ApiOperation({
            summary: "Update profile",
            description: "Updates a preloaded client",
        }),
        ApiBody({ type: UpdateProfileDTO }),
        ApiOkResponse({
            description: "Updates a preloaded client",
            type: CreateProfileResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiDeleteProfile() {
    return applyDecorators(
        ApiOperation({
            summary: "Delete profile",
            description: "Deletes a preloaded client",
        }),
        ApiNoContentResponse({
            description: "Deletes a preloaded client",
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiQueryProfiles() {
    return applyDecorators(
        ApiOperation({
            summary: "Query profiles",
            description:
                "Query profiles with filters. Master can query all profiles, Admin can query profiles from their mesh only.",
        }),
        ApiQuery({
            name: "q",
            required: false,
            description: `
Performs a global case-insensitive search (using ILIKE) across multiple fields.

Searchable fields include:
- mail
- firstName
- lastName
- taxIdentityNumber
`,
        }),
        ApiQuery({ name: "id", type: String, required: false }),
        ApiQuery({ name: "mail", type: String, required: false }),
        ApiQuery({ name: "firstName", type: String, required: false }),
        ApiQuery({ name: "lastName", type: String, required: false }),
        ApiQuery({ name: "status", enum: ProfileStatus, required: false }),
        ApiQuery({ name: "meshId", type: String, required: false }),
        ApiQuery({
            name: "createdAt_gte",
            type: String,
            required: false,
            description: "Created after date (ISO format)",
        }),
        ApiQuery({
            name: "createdAt_lte",
            type: String,
            required: false,
            description: "Created before date (ISO format)",
        }),
        ApiQuery({
            name: "page",
            type: Number,
            required: false,
            description: "Page number for pagination",
        }),
        ApiQuery({ name: "limit", type: Number, required: false, description: "Items per page" }),
        ApiQuery({
            name: "sort",
            type: String,
            required: false,
            description: "Sort field:direction (e.g., createdAt:DESC)",
        }),
        ApiOkResponse({
            description: "List of profiles matching the query with pagination metadata",
            type: QueryProfilesPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiForgotPassword() {
    return applyDecorators(
        ApiOperation({
            summary: "Request password reset",
            description:
                "Sends a Keycloak UPDATE_PASSWORD email if the account exists. Always returns success (requires realm:profile-password-forgot, typically via client credentials).",
        }),
        ApiBody({ type: ForgotPasswordDTO }),
        ApiOkResponse({
            description: "Generic success message",
            schema: {
                type: "object",
                properties: { message: { type: "string" } },
            },
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiChangePassword() {
    return applyDecorators(
        ApiOperation({
            summary: "Change password",
            description:
                "Verifies current password, sets a new password, invalidates all Keycloak sessions, and sends a confirmation email (requires realm:profile-update).",
        }),
        ApiBody({ type: ChangePasswordDTO }),
        ApiOkResponse({
            description: "Password updated",
            schema: {
                type: "object",
                properties: { message: { type: "string" } },
            },
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetMyProfile() {
    return applyDecorators(
        ApiOperation({
            summary: "Get my profile",
            description:
                "Returns the authenticated user's profile (requires realm:profile-retrieve).",
        }),
        ApiOkResponse({ description: "Current user profile", type: GetProfileResponseDTO }),
        ...commonApiErrorResponses()
    );
}

export function ApiUpdateMyProfile() {
    return applyDecorators(
        ApiOperation({
            summary: "Update my profile",
            description:
                "Updates profile fields and syncs name to Keycloak (requires realm:profile-update).",
        }),
        ApiBody({ type: UpdateProfileDTO }),
        ApiOkResponse({ description: "Updated profile", type: GetProfileResponseDTO }),
        ...commonApiErrorResponses()
    );
}

export function ApiDeleteMyProfile() {
    return applyDecorators(
        ApiOperation({
            summary: "Delete my account",
            description:
                "Soft-deletes profile (INACTIVE) and disables Keycloak user (requires realm:profile-delete).",
        }),
        ApiNoContentResponse({ description: "Account deactivated" }),
        ...commonApiErrorResponses()
    );
}

export function ApiUploadMyAvatar() {
    return applyDecorators(
        ApiOperation({
            summary: "Upload my avatar",
            description: "Multipart field `file` (image). Requires realm:profile-update.",
        }),
        ApiOkResponse({ description: "Profile with avatar", type: GetProfileResponseDTO }),
        ...commonApiErrorResponses()
    );
}

export function ApiDownloadMyAvatar() {
    return applyDecorators(
        ApiOperation({
            summary: "Download my avatar",
            description: "Returns avatar image bytes (requires realm:profile-retrieve).",
        }),
        ApiOkResponse({ description: "Avatar image" }),
        ...commonApiErrorResponses()
    );
}
