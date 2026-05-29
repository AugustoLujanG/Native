import { Injectable, Logger } from "@nestjs/common";
import {
    DatabaseError,
    DomainError,
    ExternalServiceError,
    ValidationError,
} from "src/errors/domain.error";
import { QueryFailedError } from "typeorm";
import { EmailData, EmailStrategy } from "./interfaces/email-strategy.interface";

@Injectable()
export class NotificationsService {
    private readonly logger = new Logger(NotificationsService.name);

    constructor(private readonly emailStrategy: EmailStrategy) {}

    async sendEmail(emailData: EmailData): Promise<void> {
        try {
            this.validateEmailData(emailData);
            await this.emailStrategy.sendEmail(emailData);
        } catch (error) {
            return this.handleError(error);
        }
    }

    private validateEmailData(emailData: EmailData): void {
        if (!emailData.to) {
            throw new ValidationError("Email recipient (to) is required");
        }

        if (!this.isValidEmail(emailData.to)) {
            throw new ValidationError(`Invalid email address: ${emailData.to}`);
        }

        if (!emailData.subject) {
            throw new ValidationError("Email subject is required");
        }

        if (!emailData.body && !emailData.htmlBody) {
            throw new ValidationError("Email body or htmlBody is required");
        }
    }

    private isValidEmail(email: string): boolean {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    private handleError(error: any): never {
        if (error instanceof QueryFailedError) {
            throw new DatabaseError(`Error sending email: ${error.message}`);
        }

        if (error instanceof DomainError) {
            throw error;
        }

        throw new ExternalServiceError("Email", `Error sending email: ${error.message}`);
    }
}
