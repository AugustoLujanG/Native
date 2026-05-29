import { applyDecorators } from "@nestjs/common";
import {
    ApiBadRequestResponse,
    ApiBody,
    ApiConflictResponse,
    ApiForbiddenResponse,
    ApiInternalServerErrorResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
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
    ApproveVolunteerDTO,
    CreateVolunteerDTO,
    GetVolunteerResponseDTO,
    NotifyVolunteerDTO,
    QueryVolunteersPaginatedResponseDTO,
    RejectVolunteerDTO,
} from "../dto/volunteer.dto";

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

export function ApiCreateVolunteer() {
    return applyDecorators(
        ApiOperation({
            summary: "Create volunteer application",
            description:
                "Creates a new volunteer application and sends a confirmation email (Spanish). Use multipart/form-data. Optional `file` field for CV/attachment.",
        }),

        ApiBody({ type: CreateVolunteerDTO }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetVolunteer() {
    return applyDecorators(
        ApiOperation({
            summary: "Get volunteer application by ID",
            description:
                "Returns the full application (Admin). If `hasFile` is true, download the attachment via GET /volunteers/:id/file (no base64 in JSON).",
        }),
        ApiOkResponse({
            description: "Volunteer application retrieved successfully",
            type: GetVolunteerResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiQueryVolunteerApplications() {
    return applyDecorators(
        ApiOperation({
            summary: "List volunteer applications",
            description:
                "Paginated list of all volunteer applications (Admin). Requires authentication. Does not include file payloads or file IDs. Filter by `status` (e.g. PENDING). Use `pendingReview=true` for rows with `reviewed_by` null. `q` searches name, lastname, and email.",
        }),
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
            name: "status",
            type: String,
            required: false,
            description: "Filter by application status (PENDING, APPROVED, REJECTED)",
        }),
        ApiQuery({
            name: "pendingReview",
            type: Boolean,
            required: false,
            description: "If true, only applications with no reviewer yet (reviewed_by is null)",
        }),
        ApiQuery({
            name: "q",
            type: String,
            required: false,
            description: "Search across name, lastname, and email",
        }),
        ApiOkResponse({
            description: "List of volunteer applications with pagination metadata",
            type: QueryVolunteersPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiQueryMyVolunteerApplications() {
    return applyDecorators(
        ApiOperation({
            summary: "List my volunteer applications",
            description:
                "Authenticated users only. Returns applications whose stored `profile_id` equals the current user's subject (`sub`). Same list shape as the admin list (no file payloads). Supports the same filter query pattern as the admin list (e.g. `createdAt_gte`, `createdAt_lte`, `status`), combined with AND together with your `profile_id`. Optional `q` searches name, lastname, and email within your applications only.",
        }),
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
            name: "q",
            type: String,
            required: false,
            description: "Search across name, lastname, and email (only within your applications)",
        }),
        ApiOkResponse({
            description: "Your volunteer applications with pagination metadata",
            type: QueryVolunteersPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetMyVolunteerApplication() {
    return applyDecorators(
        ApiOperation({
            summary: "Get my volunteer application by ID",
            description:
                "Returns the full application only if `profile_id` matches the current user. Use GET /volunteers/my-applications/:id/file to download an attachment when `hasFile` is true.",
        }),
        ApiOkResponse({
            description: "Volunteer application retrieved successfully",
            type: GetVolunteerResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiDownloadMyVolunteerApplicationFile() {
    return applyDecorators(
        ApiOperation({
            summary: "Download my volunteer application attachment",
            description:
                "Streams the attachment only when it exists and the application belongs to the current user (`profile_id` matches `sub`).",
        }),
        ApiOkResponse({
            description: "Binary file stream",
            schema: { type: "string", format: "binary" },
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiDownloadVolunteerFile() {
    return applyDecorators(
        ApiOperation({
            summary: "Download volunteer application attachment",
            description:
                "Streams the uploaded CV/attachment when present (Admin). Returns 404 if there is no file.",
        }),
        ApiOkResponse({
            description: "Binary file stream",
            schema: { type: "string", format: "binary" },
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiApproveVolunteer() {
    return applyDecorators(
        ApiOperation({
            summary: "Approve volunteer application",
            description:
                "Approves a pending application, records the reviewer, and sends the approval email (Spanish). Optional `message` is appended to the email body.",
        }),
        ApiBody({ type: ApproveVolunteerDTO }),
        ApiOkResponse({
            description: "Volunteer approved successfully",
            type: GetVolunteerResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiRejectVolunteer() {
    return applyDecorators(
        ApiOperation({
            summary: "Reject volunteer application",
            description:
                "Rejects a pending application, records the reviewer, and sends the rejection email (Spanish). Optional `message` is appended to the email body.",
        }),
        ApiBody({ type: RejectVolunteerDTO }),
        ApiOkResponse({
            description: "Volunteer rejected successfully",
            type: GetVolunteerResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiSendNotificationToVolunteer() {
    return applyDecorators(
        ApiOperation({
            summary: "Resend status email for a volunteer application",
            description:
                "If status is APPROVED or REJECTED, resends the same institutional email as the approve/reject actions (Spanish). Optional `message` is appended. If status is PENDING, returns a validation error.",
        }),
        ApiBody({ type: NotifyVolunteerDTO }),
        ApiOkResponse({
            description: "Notification email sent successfully",
        }),
        ...commonApiErrorResponses()
    );
}
