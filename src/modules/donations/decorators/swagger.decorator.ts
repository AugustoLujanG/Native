import { applyDecorators } from "@nestjs/common";
import {
    ApiBadRequestResponse,
    ApiBody,
    ApiConflictResponse,
    ApiCreatedResponse,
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
    CreateDonationDTO,
    CreateDonationResponseDTO,
    QueryDonationsPaginatedResponseDTO,
} from "../dto/donation.dto";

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

export function ApiCreateDonation() {
    return applyDecorators(
        ApiOperation({
            summary: "Create donation",
            description: "Creates a new donation",
        }),
        ApiBody({ type: CreateDonationDTO }),
        ApiCreatedResponse({
            description: "Donation created successfully",
            type: CreateDonationResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetAllDonations() {
    return applyDecorators(
        ApiOperation({
            summary: "Get all donations",
            description: "Gets all donations with pagination (Admin only)",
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
            description: "List of donations with pagination metadata",
            type: QueryDonationsPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}
