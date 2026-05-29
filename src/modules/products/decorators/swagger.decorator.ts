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
    CreateProductDTO,
    GetProductResponseDTO,
    QueryProductsPaginatedResponseDTO,
    UpdateProductDTO,
} from "../dto/product.dto";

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

export function ApiCreateProduct() {
    return applyDecorators(
        ApiOperation({
            summary: "Create product",
            description:
                "Creates a new product. IMPORTANT: Use multipart/form-data content type. The 'image' field must be uploaded as a file using the file picker.",
        }),

        ApiBody({ type: CreateProductDTO }),
        ApiCreatedResponse({
            description: "Product created successfully",
            type: GetProductResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetProduct() {
    return applyDecorators(
        ApiOperation({
            summary: "Get product",
            description:
                "Gets a product by ID. Returns imageUrl (base64) if an image file is associated.",
        }),
        ApiExtraModels(GetProductResponseDTO),
        ApiOkResponse({
            description: "Product retrieved successfully",
            type: GetProductResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetAllProducts() {
    return applyDecorators(
        ApiOperation({
            summary: "Query products",
            description:
                "Query products with filters and pagination. Returns imageUrl (base64) for each product if an image file is associated.",
        }),
        ApiQuery({
            name: "q",
            required: false,
            description: `
Performs a global case-insensitive search (using ILIKE) across multiple fields.

Searchable fields include:
- price
- stock
`,
        }),
        ApiQuery({ name: "price_gt", type: Number, required: false }),
        ApiQuery({ name: "price_lt", type: Number, required: false }),
        ApiQuery({ name: "stock_gt", type: Number, required: false }),
        ApiQuery({ name: "stock_lt", type: Number, required: false }),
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
            description: "List of products matching the query with pagination metadata",
            type: QueryProductsPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiUpdateProduct() {
    return applyDecorators(
        ApiOperation({
            summary: "Update product",
            description:
                "Updates an existing product. IMPORTANT: Use multipart/form-data content type. The 'image' field can be uploaded as a file using the file picker (optional).",
        }),

        ApiBody({ type: UpdateProductDTO }),
        ApiOkResponse({
            description: "Product updated successfully",
            type: GetProductResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiDeleteProduct() {
    return applyDecorators(
        ApiOperation({
            summary: "Delete product",
            description: "Deletes a product",
        }),
        ApiNoContentResponse({
            description: "Product deleted successfully",
        }),
        ...commonApiErrorResponses()
    );
}
