import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    HttpStatus,
    Logger,
} from "@nestjs/common";
import { Request, Response } from "express";
import { DomainError } from "../errors/domain.error";
import { mapErrorToHttpStatus } from "../errors/error-http-status-mapper";

@Catch(HttpException, DomainError, Error)
export class HttpExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(HttpExceptionFilter.name);

    catch(exception: HttpException | DomainError | Error, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        let status = HttpStatus.INTERNAL_SERVER_ERROR;
        let message = "Internal server error";

        // Handle HttpException
        if (exception instanceof HttpException) {
            status = exception.getStatus();
            const exceptionResponse = exception.getResponse();

            if (
                exceptionResponse &&
                typeof exceptionResponse === "object" &&
                "message" in exceptionResponse &&
                (typeof exceptionResponse.message === "string" ||
                    Array.isArray(exceptionResponse.message))
            ) {
                message = Array.isArray(exceptionResponse.message)
                    ? exceptionResponse.message.join(", ")
                    : exceptionResponse.message;
            } else if (typeof exceptionResponse === "string") {
                message = exceptionResponse;
            }
        }

        // Handle Domain Errors
        if (exception instanceof DomainError) {
            status = mapErrorToHttpStatus(exception.code);
            message = exception.message;
        }
        // Handle unexpected errors
        else {
            this.logger.error(`${message}`);
        }

        const maxUrlLength = 200;
        const truncatedUrl =
            request.url.length > maxUrlLength
                ? request.url.substring(0, maxUrlLength) + "..."
                : request.url;

        const errorResponse = {
            statusCode: status,
            timestamp: new Date().toISOString(),
            path: truncatedUrl,
            message: message,
        };

        response.status(status).json(errorResponse);
    }
}
