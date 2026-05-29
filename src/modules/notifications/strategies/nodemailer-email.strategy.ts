import { Injectable, Logger } from "@nestjs/common";
import * as fs from "fs";
import * as nodemailer from "nodemailer";
import * as path from "path";
import { ExternalServiceError } from "src/errors/domain.error";
import { EmailData, EmailStrategy } from "../interfaces/email-strategy.interface";
import { EMAIL_LOGO_CID, wrapEmailBody } from "../templates/email-template";

/**
 * SMTP email strategy (Nodemailer).
 * Used by NotificationsService for meeting reminders, notifications, etc.
 * Configuration: SMTP_* env vars (see SMTP-GMAIL.md in this module for Gmail).
 */
@Injectable()
export class NodemailerEmailStrategy extends EmailStrategy {
    private readonly logger = new Logger(NodemailerEmailStrategy.name);
    private readonly transporter: nodemailer.Transporter | null = null;

    constructor() {
        super();
        this.transporter = this.createTransporter();
    }

    /**
     * Creates the SMTP transporter when SMTP_HOST and SMTP_PORT are set.
     * For Gmail: see SMTP-GMAIL.md in this module (host, port, app password).
     */
    private createTransporter(): nodemailer.Transporter | null {
        const host = process.env.SMTP_HOST;
        const port = process.env.SMTP_PORT;
        const user = process.env.SMTP_USER;
        const pass = process.env.SMTP_PASS;

        if (!host || !port) {
            this.logger.warn(
                "SMTP_HOST/SMTP_PORT not set. Emails will not be sent. See notifications/SMTP-GMAIL.md for Gmail."
            );

            return null;
        }

        try {
            return nodemailer.createTransport({
                host,
                port: parseInt(port, 10),
                secure: process.env.SMTP_SECURE === "true",
                auth: user && pass ? { user, pass } : undefined,
            });
        } catch (error) {
            this.logger.error(`Error creating SMTP transporter: ${(error as Error)?.message}`);

            return null;
        }
    }

    async sendEmail(emailData: EmailData): Promise<void> {
        try {
            if (!this.transporter) {
                throw new ExternalServiceError(
                    "SMTP",
                    "SMTP not configured. Set SMTP_HOST and SMTP_PORT (see notifications/SMTP-GMAIL.md)."
                );
            }

            const from = process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@localhost";

            const logoPath = path.join(__dirname, "../assets/logo-nav.png");

            const hasLogo = fs.existsSync(logoPath);

            const htmlContent = emailData.htmlBody
                ? wrapEmailBody(emailData.subject, emailData.htmlBody, {
                      useCidLogo: hasLogo,
                      isHtml: true,
                  })
                : wrapEmailBody(emailData.subject, emailData.body, {
                      useCidLogo: hasLogo,
                  });

            const attachments: nodemailer.SendMailOptions["attachments"] = [];

            if (hasLogo) {
                attachments.push({
                    filename: "logo-nav.png",
                    content: fs.readFileSync(logoPath),
                    cid: EMAIL_LOGO_CID,
                    contentDisposition: "inline",
                });
            }

            await this.transporter.sendMail({
                from,
                to: emailData.to,
                subject: emailData.subject,
                text: emailData.body,
                html: htmlContent,
                attachments,
            });

            this.logger.log(`Email sent to ${emailData.to}: ${emailData.subject}`);
        } catch (error) {
            this.logger.error(
                `Error sending email to ${emailData.to}: ${(error as Error)?.message}`
            );

            throw new ExternalServiceError(
                "SMTP",
                `Error sending email: ${(error as Error)?.message}`
            );
        }
    }
}
