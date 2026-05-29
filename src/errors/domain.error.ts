import { ErrorCode } from "./error-codes.enum";

export abstract class DomainError extends Error {
    constructor(
        public readonly code: ErrorCode,
        message: string,

        public readonly detail?: string
    ) {
        super(message);
        this.name = this.constructor.name;
    }
}

export class AuthenticationError extends DomainError {
    constructor(message: string = "Authentication required") {
        super(ErrorCode.AUTHENTICATION_ERROR, message);
    }
}

export class AuthorizationError extends DomainError {
    constructor(message: string = "You do not have permission to perform this action") {
        super(ErrorCode.AUTHORIZATION_ERROR, message);
    }
}

export class ConflictError extends DomainError {
    constructor(message: string) {
        super(ErrorCode.CONFLICT, message);
    }
}

export class DatabaseError extends DomainError {
    constructor(message: string) {
        super(ErrorCode.DATABASE_ERROR, message);
    }
}

export class DuplicateEntityError extends DomainError {
    constructor(entityName: string, identifier: string) {
        super(
            ErrorCode.DUPLICATE_ENTITY,
            `${entityName} with identifier ${identifier} already exists`
        );
    }
}

export class ExternalServiceError extends DomainError {
    constructor(serviceName: string, message: string) {
        super(ErrorCode.EXTERNAL_SERVICE_ERROR, `Error in ${serviceName}: ${message}`);
    }
}

export class ForbiddenError extends DomainError {
    constructor(message: string = "Access to this resource is forbidden") {
        super(ErrorCode.FORBIDDEN, message);
    }
}

export class IntegrationError extends DomainError {
    constructor(message: string) {
        super(ErrorCode.INTEGRATION_ERROR, message);
    }
}

export class InvalidFilterError extends DomainError {
    constructor(message: string) {
        super(ErrorCode.INVALID_FILTER, message);
    }
}

export class InvalidOperationError extends DomainError {
    constructor(message: string) {
        super(ErrorCode.INVALID_OPERATION, message);
    }
}

export class NotFoundError extends DomainError {
    constructor(entityName: string, identifier?: string) {
        const message = identifier
            ? `${entityName} with identifier ${identifier} not found`
            : `${entityName} not found`;
        super(ErrorCode.NOT_FOUND, message);
    }
}

export class ValidationError extends DomainError {
    constructor(message: string) {
        super(ErrorCode.VALIDATION_ERROR, message);
    }
}
