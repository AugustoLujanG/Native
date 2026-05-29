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
    CreatePlanDTO,
    CreatePlanIncludedItemDTO,
    GetPlanResponseDTO,
    QueryPlansPaginatedResponseDTO,
    UpdatePlanDTO,
} from "../dto/plan.dto";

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

export function ApiCreatePlan() {
    return applyDecorators(
        ApiOperation({
            summary: "Create plan",
            description: "Creates a new plan",
        }),
        ApiBody({ type: CreatePlanDTO }),
        ApiCreatedResponse({
            description: "Plan created successfully",
            type: GetPlanResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiCreatePlanIncludedItem() {
    return applyDecorators(
        ApiOperation({
            summary: "Create plan included item",
            description: "Creates a new plan included item",
        }),
        ApiBody({ type: CreatePlanIncludedItemDTO }),
        ApiCreatedResponse({
            description: "Plan included item created successfully",
            schema: {
                type: "object",
                properties: {
                    id: { type: "string", example: "be694174-08ce-410c-b1a2-f73d93536ea9" },
                },
            },
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetPlan() {
    return applyDecorators(
        ApiOperation({
            summary: "Get plan",
            description: "Gets a plan by ID",
        }),
        ApiExtraModels(GetPlanResponseDTO),
        ApiOkResponse({
            description: "Plan retrieved successfully",
            type: GetPlanResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetAllPlans() {
    return applyDecorators(
        ApiOperation({
            summary: "Get all plans",
            description: "Gets all plans with pagination",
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
            description: "List of plans with pagination metadata",
            type: QueryPlansPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiUpdatePlan() {
    return applyDecorators(
        ApiOperation({
            summary: "Update plan",
            description: "Updates an existing plan",
        }),
        ApiBody({ type: UpdatePlanDTO }),
        ApiOkResponse({
            description: "Plan updated successfully",
            type: GetPlanResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiDeletePlan() {
    return applyDecorators(
        ApiOperation({
            summary: "Delete plan",
            description: "Deletes a plan",
        }),
        ApiNoContentResponse({
            description: "Plan deleted successfully",
        }),
        ...commonApiErrorResponses()
    );
}
