import { applyDecorators } from "@nestjs/common";
import {
    ApiBadRequestResponse,
    ApiBody,
    ApiConflictResponse,
    ApiExtraModels,
    ApiForbiddenResponse,
    ApiInternalServerErrorResponse,
    ApiNoContentResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
    ApiParam,
    ApiQuery,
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
    NewsletterAdminPaginatedResponseDTO,
    NewsletterMeStatusResponseDTO,
    NewsletterSubscriberListItemDTO,
    OkResponseDTO,
    SubscribeNewsletterDTO,
    SubscribeNewsletterResponseDTO,
    UnsubscribeNewsletterDTO,
} from "../dto/newsletter.dto";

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

export function ApiSubscribeNewsletter() {
    return applyDecorators(
        ApiOperation({
            summary: "Subscribe to newsletter",
            description:
                "Registers or reactivates the newsletter subscription. Same idea as `POST /meetings/:id/subscribe`: `email` comes from the JWT when authenticated, otherwise from the body; `sub` links the profile when present. Requires realm role `realm:newsletter-subscribe` (end-user token or BFF client credentials).",
        }),
        ApiExtraModels(SubscribeNewsletterDTO, SubscribeNewsletterResponseDTO),
        ApiBody({ type: SubscribeNewsletterDTO }),
        ApiOkResponse({
            description: "Subscription result",
            type: SubscribeNewsletterResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiUnsubscribeNewsletter() {
    return applyDecorators(
        ApiOperation({
            summary: "Unsubscribe from newsletter",
            description:
                "**Authenticated:** send empty body — the JWT email is used (same pattern as `POST /meetings/:id/unsubscribe`). **Without session:** send `token` from the newsletter email, or `email` to remove that address from the list. Requires realm role `realm:newsletter-unsubscribe` (user token or BFF client credentials).",
        }),
        ApiExtraModels(UnsubscribeNewsletterDTO, OkResponseDTO),
        ApiBody({
            type: UnsubscribeNewsletterDTO,
            required: false,
            description: "Optional when authenticated",
        }),
        ApiOkResponse({
            description: "Unsubscribed",
            type: OkResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiNewsletterMeStatus() {
    return applyDecorators(
        ApiOperation({
            summary: "Newsletter subscription status",
            description:
                "Returns subscription state for the JWT email. Requires realm role `realm:subscriptions-retrieve` (aligned with `GET /meetings/subscriptions`).",
        }),
        ApiExtraModels(NewsletterMeStatusResponseDTO),
        ApiOkResponse({
            description: "Status",
            type: NewsletterMeStatusResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiQueryNewsletterSubscribers() {
    return applyDecorators(
        ApiOperation({
            summary: "List newsletter subscribers",
            description:
                "Paginated list (admin). Same filtering idea as `GET /volunteers`: `q` searches email, first name, and last name; `active` filters subscription state; date ranges via `createdAt_gte` / `createdAt_lte` (camelCase query params). Requires realm role `realm:newsletter-retrieve`.",
        }),
        ApiExtraModels(NewsletterAdminPaginatedResponseDTO, NewsletterSubscriberListItemDTO),
        ApiQuery({
            name: "page",
            type: Number,
            required: false,
            description: "Page number for pagination",
        }),
        ApiQuery({
            name: "limit",
            type: Number,
            required: false,
            description: "Items per page",
        }),
        ApiQuery({
            name: "sort",
            type: String,
            required: false,
            description: "Sort field and order, e.g. createdAt:DESC",
        }),
        ApiQuery({
            name: "active",
            type: Boolean,
            required: false,
            description: "Filter by active subscription flag",
        }),
        ApiQuery({
            name: "q",
            type: String,
            required: false,
            description: "Search across email, first name, and last name",
        }),
        ApiQuery({
            name: "createdAt_gte",
            type: String,
            required: false,
            description: "Subscriptions created on or after (ISO date/datetime)",
        }),
        ApiQuery({
            name: "createdAt_lte",
            type: String,
            required: false,
            description: "Subscriptions created on or before (ISO date/datetime)",
        }),
        ApiOkResponse({
            description: "Paginated subscribers",
            type: NewsletterAdminPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiNewsletterAdminDeactivate() {
    return applyDecorators(
        ApiOperation({
            summary: "Deactivate subscriber by id (admin)",
            description:
                "Sets `active` to false. Requires realm role `realm:newsletter-manage`. Path: `DELETE /newsletter/subscribers/:id`.",
        }),
        ApiParam({ name: "id", format: "uuid", description: "Subscriber id" }),
        ApiNoContentResponse({ description: "Subscriber deactivated" }),
        ...commonApiErrorResponses()
    );
}
