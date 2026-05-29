import { HttpException, HttpStatus, Logger } from "@nestjs/common";
import { DomainError } from "./domain.error";
import { mapErrorToHttpStatus } from "./error-http-status-mapper";

export function createErrorHandler(logger: Logger) {
    return (error: any, genericErrorMessage: string, loggerPrefix: string) => {
        const errorMessage =
            error instanceof DomainError && error.detail
                ? `${error.message}: ${error.detail}`
                : error.message;

        logger.error(`${loggerPrefix}: ${errorMessage}`);

        if (error instanceof DomainError) {
            throw new HttpException(error.message, mapErrorToHttpStatus(error.code));
        }

        if (error.status && error.status !== HttpStatus.INTERNAL_SERVER_ERROR) {
            throw new HttpException(error.message, error.status);
        }

        throw new HttpException(genericErrorMessage, HttpStatus.INTERNAL_SERVER_ERROR);
    };
}
