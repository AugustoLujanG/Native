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
    CreateSocialNetworkDTO,
    GetSocialNetworkResponseDTO,
    QuerySocialNetworksPaginatedResponseDTO,
    UpdateSocialNetworkDTO,
} from "../dto/social-network.dto";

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

export function ApiCreateSocialNetwork() {
    return applyDecorators(
        ApiOperation({
            summary: "Create social network",
            description: "Creates a new social network",
        }),
        ApiBody({ type: CreateSocialNetworkDTO }),
        ApiCreatedResponse({
            description: "Social network created successfully",
            type: GetSocialNetworkResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetSocialNetwork() {
    return applyDecorators(
        ApiOperation({
            summary: "Get social network",
            description: "Gets a social network by ID",
        }),
        ApiExtraModels(GetSocialNetworkResponseDTO),
        ApiOkResponse({
            description: "Social network retrieved successfully",
            type: GetSocialNetworkResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetAllSocialNetworks() {
    return applyDecorators(
        ApiOperation({
            summary: "Get all social networks",
            description: "Gets all social networks with pagination",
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
            description: "List of social networks with pagination metadata",
            type: QuerySocialNetworksPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiUpdateSocialNetwork() {
    return applyDecorators(
        ApiOperation({
            summary: "Update social network",
            description: "Updates an existing social network",
        }),
        ApiBody({ type: UpdateSocialNetworkDTO }),
        ApiOkResponse({
            description: "Social network updated successfully",
            type: GetSocialNetworkResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiDeleteSocialNetwork() {
    return applyDecorators(
        ApiOperation({
            summary: "Delete social network",
            description: "Deletes a social network",
        }),
        ApiNoContentResponse({
            description: "Social network deleted successfully",
        }),
        ...commonApiErrorResponses()
    );
}
