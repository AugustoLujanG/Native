export interface EmailData {
    to: string;
    subject: string;
    body: string;
    htmlBody?: string;
}

export abstract class EmailStrategy {
    abstract sendEmail(emailData: EmailData): Promise<void>;
}
