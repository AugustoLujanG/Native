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
    CreateBibliographyDTO,
    GetBibliographyResponseDTO,
    QueryBibliographyPaginatedResponseDTO,
    UpdateBibliographyDTO,
} from "../dto/bibliography.dto";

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

export function ApiCreateBibliography() {
    return applyDecorators(
        ApiOperation({
            summary: "Create bibliography",
            description:
                "Creates a new bibliography entry. IMPORTANT: Use multipart/form-data content type. The 'bookCover' field must be uploaded as a file using the file picker.",
        }),
        ApiBody({ type: CreateBibliographyDTO }),
        ApiCreatedResponse({
            description: "Bibliography created successfully",
            type: GetBibliographyResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetBibliography() {
    return applyDecorators(
        ApiOperation({
            summary: "Get bibliography",
            description:
                "Gets a bibliography entry by ID. Returns bookCoverUrl (base64) if a cover file is associated.",
        }),
        ApiExtraModels(GetBibliographyResponseDTO),
        ApiOkResponse({
            description: "Bibliography retrieved successfully",
            type: GetBibliographyResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetAllBibliography() {
    return applyDecorators(
        ApiOperation({
            summary: "Get all bibliography",
            description:
                "Gets all bibliography entries with pagination. Returns bookCoverUrl (base64) for each entry if a cover file is associated.",
        }),
        ApiQuery({
            name: "q",
            required: false,
            description: `
Performs a global case-insensitive search (using ILIKE) across multiple fields.

Searchable fields include:
- author
- description
- isbn
- link
- pages
- price
- title
- year
`,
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
            description: "Sort field:direction (e.g., created_at:DESC)",
        }),
        ApiOkResponse({
            description: "List of bibliography entries with pagination metadata",
            type: QueryBibliographyPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiUpdateBibliography() {
    return applyDecorators(
        ApiOperation({
            summary: "Update bibliography",
            description:
                "Updates an existing bibliography entry. IMPORTANT: Use multipart/form-data content type. The 'bookCover' field can be uploaded as a file using the file picker (optional).",
        }),

        ApiBody({ type: UpdateBibliographyDTO }),
        ApiOkResponse({
            description: "Bibliography updated successfully",
            type: GetBibliographyResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiDeleteBibliography() {
    return applyDecorators(
        ApiOperation({
            summary: "Delete bibliography",
            description: "Deletes a bibliography entry",
        }),
        ApiNoContentResponse({
            description: "Bibliography deleted successfully",
        }),
        ...commonApiErrorResponses()
    );
}
