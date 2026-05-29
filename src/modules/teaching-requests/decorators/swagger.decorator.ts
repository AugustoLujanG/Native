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
    ApproveTeachingRequestDTO,
    CreateTeachingRequestDTO,
    GetTeachingRequestResponseDTO,
    QueryTeachingRequestsPaginatedResponseDTO,
    RejectTeachingRequestDTO,
} from "../dto/teaching-request.dto";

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

export function ApiCreateTeachingRequest() {
    return applyDecorators(
        ApiOperation({
            summary: "Create teaching request",
            description: "Creates a new teaching request",
        }),
        ApiBody({ type: CreateTeachingRequestDTO }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetTeachingRequest() {
    return applyDecorators(
        ApiOperation({
            summary: "Get teaching request",
            description: "Gets a teaching request by ID (Admin only)",
        }),
        ApiOkResponse({
            description: "Teaching request retrieved successfully",
            type: GetTeachingRequestResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetOwnTeachingRequests() {
    return applyDecorators(
        ApiOperation({
            summary: "Get own teaching requests",
            description: "Gets teaching requests created by the authenticated user",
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
        ApiOkResponse({
            description: "List of own teaching requests with pagination metadata",
            type: QueryTeachingRequestsPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export const ApiQueryTeachingRequests = ApiGetAllTeachingRequests;

export function ApiQueryMyTeachingRequests() {
    return ApiGetOwnTeachingRequests();
}

export function ApiGetMyTeachingRequest() {
    return ApiGetTeachingRequest();
}

export function ApiDownloadTeachingRequestFile() {
    return applyDecorators(
        ApiOperation({ summary: "Download teaching request attachment (admin)" }),
        ...commonApiErrorResponses()
    );
}

export function ApiDownloadMyTeachingRequestFile() {
    return applyDecorators(
        ApiOperation({ summary: "Download own teaching request attachment" }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetAllTeachingRequests() {
    return applyDecorators(
        ApiOperation({
            summary: "Get all teaching requests",
            description: "Gets all teaching requests with pagination (Admin only)",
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
        ApiOkResponse({
            description: "List of teaching requests with pagination metadata",
            type: QueryTeachingRequestsPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiApproveTeachingRequest() {
    return applyDecorators(
        ApiOperation({
            summary: "Approve teaching request",
            description: "Approves a teaching request and sends email notification",
        }),
        ApiBody({ type: ApproveTeachingRequestDTO }),
        ApiOkResponse({
            description: "Teaching request approved successfully",
            type: GetTeachingRequestResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiRejectTeachingRequest() {
    return applyDecorators(
        ApiOperation({
            summary: "Reject teaching request",
            description: "Rejects a teaching request and sends email notification",
        }),
        ApiBody({ type: RejectTeachingRequestDTO }),
        ApiOkResponse({
            description: "Teaching request rejected successfully",
            type: GetTeachingRequestResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiSendNotificationToTeachingRequest() {
    return applyDecorators(
        ApiOperation({
            summary: "Resend status notification to teaching request",
            description:
                "Resends the approval or rejection email according to the current status (optional message appended).",
        }),
        ApiBody({
            schema: {
                type: "object",
                properties: {
                    message: { type: "string", example: "Optional message from staff" },
                },
            },
        }),
        ApiOkResponse({
            description: "Notification sent successfully",
        }),
        ...commonApiErrorResponses()
    );
}
