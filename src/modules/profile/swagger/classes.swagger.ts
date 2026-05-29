import { ApiProperty } from "@nestjs/swagger";

class BaseErrorResponse {
    @ApiProperty()
    statusCode: number;

    @ApiProperty({ example: "2024-03-19T12:53:27.922Z" })
    timestamp: string;

    @ApiProperty({ example: "/profile" })
    path: string;

    @ApiProperty()
    message: string;
}

export class BadRequestErrorResponse extends BaseErrorResponse {
    @ApiProperty({ example: 400 })
    statusCode: number;
}

export class UnauthorizedErrorResponse extends BaseErrorResponse {
    @ApiProperty({ example: 401 })
    statusCode: number;
}

export class ForbiddenErrorResponse extends BaseErrorResponse {
    @ApiProperty({ example: 403 })
    statusCode: number;
}
export class NotFoundErrorResponse extends BaseErrorResponse {
    @ApiProperty({ example: 404 })
    statusCode: number;
}

export class ConflictErrorResponse extends BaseErrorResponse {
    @ApiProperty({ example: 409 })
    statusCode: number;
}

export class InternalServerErrorResponse extends BaseErrorResponse {
    @ApiProperty({ example: 500 })
    statusCode: number;
}
