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
    BadRequestErrorResponse,
    ConflictErrorResponse,
    ForbiddenErrorResponse,
    InternalServerErrorResponse,
    NotFoundErrorResponse,
    UnauthorizedErrorResponse,
} from "../../profile/swagger/classes.swagger";
import {
    CreateMeetingDTO,
    GetMeetingResponseDTO,
    GetMeetingSubscriptionResponseDTO,
    MeetingSubscriptionItemDTO,
    QueryMeetingsPaginatedResponseDTO,
    SubscribeToMeetingDTO,
    UpdateMeetingDTO,
} from "../dto/meeting.dto";
import { MeetingStatus } from "../enums/meeting-status.enum";
import { MeetingType } from "../enums/meeting-type.enum";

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

export function ApiCreateMeeting() {
    return applyDecorators(
        ApiOperation({
            summary: "Create meeting",
            description: "Creates a new meeting",
        }),
        ApiBody({ type: CreateMeetingDTO }),
        ApiCreatedResponse({
            description: "Meeting created successfully",
            type: GetMeetingResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetMeeting() {
    return applyDecorators(
        ApiOperation({
            summary: "Get meeting",
            description: "Gets a meeting by ID",
        }),
        ApiExtraModels(GetMeetingResponseDTO),
        ApiOkResponse({
            description: "Meeting retrieved successfully",
            type: GetMeetingResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetMeetingCalendarIcs() {
    return applyDecorators(
        ApiOperation({
            summary: "Get meeting as iCalendar (ICS)",
            description:
                "Returns an iCalendar (.ics) file for the meeting so users can add it to Google Calendar, Outlook, Apple Calendar, etc. No external integration required.",
        }),
        ApiOkResponse({
            description: "ICS file (text/calendar)",
            content: {
                "text/calendar": {
                    schema: { type: "string", format: "binary" },
                },
            },
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetAllMeetings() {
    return applyDecorators(
        ApiOperation({
            summary: "Query meetings",
            description: "Query meetings with filters and pagination",
        }),
        ApiQuery({
            name: "q",
            required: false,
            description: `
Performs a global case-insensitive search (using ILIKE) across multiple fields.

Searchable fields include:
- location
- status
`,
        }),
        ApiQuery({ name: "type", enum: MeetingType, required: false }),
        ApiQuery({ name: "status", enum: MeetingStatus, required: false }),
        ApiQuery({
            name: "date_gte",
            type: String,
            required: false,
            description: "Meeting date after (ISO format)",
        }),
        ApiQuery({
            name: "date_lte",
            type: String,
            required: false,
            description: "Meeting date before (ISO format)",
        }),
        ApiQuery({ name: "location", type: String, required: false }),
        ApiQuery({ name: "duration_gt", type: Number, required: false }),
        ApiQuery({ name: "duration_lt", type: Number, required: false }),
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
            description: "Sort field:direction (e.g., date:ASC)",
        }),
        ApiOkResponse({
            description: "List of meetings matching the query with pagination metadata",
            type: QueryMeetingsPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiUpdateMeeting() {
    return applyDecorators(
        ApiOperation({
            summary: "Update meeting",
            description: "Updates an existing meeting and notifies subscribers",
        }),
        ApiBody({ type: UpdateMeetingDTO }),
        ApiOkResponse({
            description: "Meeting updated successfully",
            type: GetMeetingResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiDeleteMeeting() {
    return applyDecorators(
        ApiOperation({
            summary: "Delete meeting",
            description: "Deletes a meeting",
        }),
        ApiNoContentResponse({
            description: "Meeting deleted successfully",
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetMyMeetingSubscriptions() {
    return applyDecorators(
        ApiOperation({
            summary: "Get my meeting subscriptions",
            description:
                "Returns all meeting subscriptions for the current logged-in user (by profile id). Requires authentication.",
        }),
        ApiExtraModels(GetMeetingSubscriptionResponseDTO),
        ApiOkResponse({
            description: "List of the user's meeting subscriptions with meeting details",
            type: [GetMeetingSubscriptionResponseDTO],
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiSubscribeToMeeting() {
    return applyDecorators(
        ApiOperation({
            summary: "Subscribe to meeting",
            description:
                "Subscribes to a meeting. Email is required (from body when not logged in, or from token when logged in). Each email can only be subscribed once per meeting. Subscription can be linked to a profile (when logged in) or only by email.",
        }),
        ApiBody({ type: SubscribeToMeetingDTO }),
        ApiCreatedResponse({
            description: "Subscribed successfully",
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiUnsubscribeFromMeeting() {
    return applyDecorators(
        ApiOperation({
            summary: "Unsubscribe from meeting",
            description: "Unsubscribes a user from a meeting",
        }),
        ApiOkResponse({
            description: "Unsubscribed successfully",
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetMeetingSubscriptions() {
    return applyDecorators(
        ApiOperation({
            summary: "Get meeting subscriptions (Admin)",
            description:
                "Returns the meeting once and an array of its subscribers. Admin only. Optional `email` query: case-insensitive partial match on subscriber email.",
        }),
        ApiQuery({
            name: "email",
            required: false,
            description: "Filter subscribers by email (ILIKE %value%, case-insensitive).",
        }),
        ApiOkResponse({
            description: "Object with meeting (single) and subscriptions (array)",
            schema: {
                type: "object",
                properties: {
                    meeting: { $ref: getSchemaPath(GetMeetingResponseDTO) },
                    subscriptions: {
                        type: "array",
                        items: { $ref: getSchemaPath(MeetingSubscriptionItemDTO) },
                    },
                },
            },
        }),
        ApiExtraModels(GetMeetingResponseDTO, MeetingSubscriptionItemDTO),
        ...commonApiErrorResponses()
    );
}

export function ApiSendReminderToAll() {
    return applyDecorators(
        ApiOperation({
            summary: "Send reminder to all subscribers",
            description:
                "Sends a reminder email with full meeting details (title, date, timezone, location, duration) to all subscribers of the meeting. Admin only.",
        }),
        ApiOkResponse({
            description: "Number of emails sent",
            schema: {
                type: "object",
                properties: { sent: { type: "number", example: 5 } },
            },
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiSendReminderToSubscription() {
    return applyDecorators(
        ApiOperation({
            summary: "Send reminder to one subscriber",
            description:
                "Sends the same reminder email as notify-all (meeting details) to the subscriber identified by subscription_id (meeting_subscription.id). Admin only.",
        }),
        ApiOkResponse({
            description: "Reminder sent successfully",
            schema: {
                type: "object",
                properties: {
                    message: { type: "string", example: "Reminder sent successfully" },
                },
            },
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiAddToGoogleCalendarCallback() {
    return applyDecorators(
        ApiOperation({
            summary: "Google Calendar OAuth callback",
            description:
                "Google redirects here after authorization (or on error). If FRONTEND_URL is set, responds with 302 to the front: /{locale}/meetings/google-calendar-result?status=...; otherwise minimal fallback HTML.",
        }),
        ApiQuery({
            name: "code",
            required: false,
            description: "Authorization code (missing if the user denied access)",
        }),
        ApiQuery({
            name: "state",
            required: false,
            description: "OAuth state (meetingId|locale)",
        }),
        ApiQuery({
            name: "error",
            required: false,
            description: "Google OAuth error (e.g. access_denied)",
        })
    );
}

export function ApiGetAddToGoogleCalendarUrl() {
    return applyDecorators(
        ApiOperation({
            summary: "URL to add meeting to Google Calendar",
            description:
                "Returns the Google OAuth URL. Optional query `locale` (en|es|fr|it) for the result page on the front. OAuth state includes meetingId and locale.",
        }),
        ApiQuery({
            name: "locale",
            required: false,
            description: "Locale for the result page (en, es, fr, it). Defaults to en.",
        }),
        ApiOkResponse({
            description: "Authorization URL",
            schema: { properties: { url: { type: "string" } } },
        }),
        ...commonApiErrorResponses()
    );
}
