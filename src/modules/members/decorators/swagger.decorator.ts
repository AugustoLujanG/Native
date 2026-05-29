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
    BulkUpdateMemberOrderDTO,
    CreateMemberDTO,
    CreateMemberResponseDTO,
    GetMemberResponseDTO,
    QueryMembersPaginatedResponseDTO,
    UpdateMemberDTO,
} from "../dto/member.dto";
import { MemberType } from "../enums/member-type.enum";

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

export function ApiCreateMember() {
    return applyDecorators(
        ApiOperation({
            summary: "Create member",
            description:
                "Creates a new member (staff or volunteer). IMPORTANT: Use multipart/form-data content type. The 'image' field must be uploaded as a file using the file picker. All other fields should be sent as form data.",
        }),

        ApiBody({ type: CreateMemberDTO }),
        ApiCreatedResponse({
            description: "Member created successfully",
            type: CreateMemberResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetMember() {
    return applyDecorators(
        ApiOperation({
            summary: "Get member",
            description:
                "Gets a member by ID. Returns imageUrl (base64) if an image file is associated.",
        }),
        ApiExtraModels(GetMemberResponseDTO),
        ApiOkResponse({
            description: "Member retrieved successfully",
            type: GetMemberResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiGetAllMembers() {
    return applyDecorators(
        ApiOperation({
            summary: "Query members",
            description:
                "Query members with filters and pagination. Returns imageUrl (base64) for each member if an image file is associated.",
        }),
        ApiQuery({
            name: "q",
            required: false,
            description: `
Performs a global case-insensitive search (using ILIKE) across multiple fields.

Searchable fields include:
- name
- type
`,
        }),
        ApiQuery({ name: "type", enum: MemberType, required: false }),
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
            description: "List of members matching the query with pagination metadata",
            type: QueryMembersPaginatedResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiUpdateMember() {
    return applyDecorators(
        ApiOperation({
            summary: "Update member",
            description:
                "Updates an existing member. IMPORTANT: Use multipart/form-data content type. The 'image' field can be uploaded as a file using the file picker (optional). All other fields should be sent as form data.",
        }),

        ApiBody({ type: UpdateMemberDTO }),
        ApiOkResponse({
            description: "Member updated successfully",
            type: GetMemberResponseDTO,
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiDeleteMember() {
    return applyDecorators(
        ApiOperation({
            summary: "Delete member",
            description: "Deletes a member",
        }),
        ApiNoContentResponse({
            description: "Member deleted successfully",
        }),
        ...commonApiErrorResponses()
    );
}

export function ApiBulkUpdateMemberOrder() {
    return applyDecorators(
        ApiOperation({
            summary: "Bulk update member order",
            description:
                "Updates the display order of multiple members at once. Each member in the updates array will have its order field set to the specified value.",
        }),
        ApiBody({ type: BulkUpdateMemberOrderDTO }),
        ApiOkResponse({
            description: "Members updated successfully",
            type: [GetMemberResponseDTO],
        }),
        ...commonApiErrorResponses()
    );
}
