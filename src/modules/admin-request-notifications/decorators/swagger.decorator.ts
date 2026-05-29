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
    ApiParam,
    ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import {
    BadRequestErrorResponse,
    ConflictErrorResponse,
    ForbiddenErrorResponse,
    InternalServerErrorResponse,
    NotFoundErrorResponse,
    UnauthorizedErrorResponse,
} from "../../profile/swagger/classes.swagger";
import {
    AddAdminNotificationRecipientDTO,
    AdminNotificationRecipientResponseDTO,
} from "../dto/admin-request-notification-recipient.dto";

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

export function ApiListAdminNotificationRecipients() {
    return applyDecorators(
        ApiOperation({
            summary: "List request notification recipients (admin)",
            description:
                "Returns all configured administrator emails that receive a notification when a new volunteer or teacher request is submitted. Requires realm role `realm:admin-notifications-manage`.",
        }),
        ApiExtraModels(AdminNotificationRecipientResponseDTO),
        ApiOkResponse({
            description: "Configured notification recipients",
            type: AdminNotificationRecipientResponseDTO,
            isArray: true,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiAddAdminNotificationRecipient() {
    return applyDecorators(
        ApiOperation({
            summary: "Add request notification recipient (admin)",
            description:
                "Adds an administrator email to the notification list. The email must belong to an existing profile with role `Admin`; otherwise the request is rejected with 400. Duplicate emails return 409. Requires realm role `realm:admin-notifications-manage`.",
        }),
        ApiExtraModels(AddAdminNotificationRecipientDTO, AdminNotificationRecipientResponseDTO),
        ApiBody({ type: AddAdminNotificationRecipientDTO }),
        ApiCreatedResponse({
            description: "Recipient added",
            type: AdminNotificationRecipientResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiRemoveAdminNotificationRecipient() {
    return applyDecorators(
        ApiOperation({
            summary: "Remove request notification recipient (admin)",
            description:
                "Removes an email from the new-request notification list. Requires realm role `realm:admin-notifications-manage`. Path: `DELETE /admin/request-notification-recipients/:id`.",
        }),
        ApiParam({ name: "id", format: "uuid", description: "Recipient row id" }),
        ApiNoContentResponse({ description: "Recipient removed" }),
        ...commonApiErrorResponses()
    );
}
