import { HttpStatus } from "@nestjs/common";
import { ErrorCode } from "./error-codes.enum";

export const ERROR_HTTP_STATUS_MAP: Record<ErrorCode, HttpStatus> = {
    [ErrorCode.AUTHENTICATION_ERROR]: HttpStatus.UNAUTHORIZED,
    [ErrorCode.AUTHORIZATION_ERROR]: HttpStatus.FORBIDDEN,
    [ErrorCode.CONFLICT]: HttpStatus.CONFLICT,
    [ErrorCode.DATABASE_ERROR]: HttpStatus.INTERNAL_SERVER_ERROR,
    [ErrorCode.DUPLICATE_ENTITY]: HttpStatus.CONFLICT,
    [ErrorCode.EXTERNAL_SERVICE_ERROR]: HttpStatus.BAD_GATEWAY,
    [ErrorCode.FORBIDDEN]: HttpStatus.FORBIDDEN,
    [ErrorCode.INTEGRATION_ERROR]: HttpStatus.BAD_GATEWAY,
    [ErrorCode.INVALID_FILTER]: HttpStatus.BAD_REQUEST,
    [ErrorCode.INVALID_OPERATION]: HttpStatus.BAD_REQUEST,
    [ErrorCode.NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ErrorCode.VALIDATION_ERROR]: HttpStatus.BAD_REQUEST,
};

export function mapErrorToHttpStatus(errorCode: ErrorCode): HttpStatus {
    return ERROR_HTTP_STATUS_MAP[errorCode] ?? HttpStatus.INTERNAL_SERVER_ERROR;
}
