import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { ConflictError, DatabaseError, DomainError, NotFoundError } from "src/errors/domain.error";
import { NotificationsService } from "src/modules/notifications/notifications.service";
import { ProfilesService } from "src/modules/profile/profile.service";
import { TeachingRequest } from "src/modules/teaching-requests/entities/teaching-request.entity";
import { Volunteer } from "src/modules/volunteers/entities/volunteer.entity";
import { QueryFailedError, Repository } from "typeorm";
import { AdminNotificationRecipientResponseDTO } from "./dto/admin-request-notification-recipient.dto";
import { AdminRequestNotificationRecipient } from "./entities/admin-request-notification-recipient.entity";

@Injectable()
export class AdminRequestNotificationsService {
    private readonly logger = new Logger(AdminRequestNotificationsService.name);

    constructor(
        @InjectRepository(AdminRequestNotificationRecipient)
        private readonly recipientRepository: Repository<AdminRequestNotificationRecipient>,
        private readonly profilesService: ProfilesService,
        private readonly notificationsService: NotificationsService,
        private readonly configService: ConfigService
    ) {}

    async listRecipients(): Promise<AdminNotificationRecipientResponseDTO[]> {
        try {
            const rows = await this.recipientRepository.find({
                relations: { profile: true },
                order: { created_at: "ASC" },
            });

            return rows.map(row => AdminNotificationRecipientResponseDTO.fromEntity(row));
        } catch (error) {
            return this.handleError(error, "Error listing notification recipients");
        }
    }

    async addRecipient(
        email: string,
        createdBy?: string | null
    ): Promise<AdminNotificationRecipientResponseDTO> {
        try {
            const normalizedEmail = email.trim().toLowerCase();
            const adminProfile = await this.profilesService.findAdminProfileByMail(normalizedEmail);

            const existing = await this.recipientRepository.findOne({
                where: { email: normalizedEmail },
            });

            if (existing) {
                throw new ConflictError(
                    `The email ${normalizedEmail} is already configured to receive request notifications`
                );
            }

            const row = this.recipientRepository.create({
                email: normalizedEmail,
                profile_id: adminProfile.id,
                created_by: createdBy ?? null,
            });

            const saved = await this.recipientRepository.save(row);

            const withProfile = await this.recipientRepository.findOne({
                where: { id: saved.id },
                relations: { profile: true },
            });

            return AdminNotificationRecipientResponseDTO.fromEntity(withProfile!);
        } catch (error) {
            return this.handleError(error, "Error adding notification recipient");
        }
    }

    async removeRecipient(id: string): Promise<void> {
        try {
            const row = await this.recipientRepository.findOne({ where: { id } });

            if (!row) {
                throw new NotFoundError("Admin notification recipient", id);
            }

            await this.recipientRepository.remove(row);
        } catch (error) {
            return this.handleError(error, "Error removing notification recipient");
        }
    }

    async notifyNewVolunteerApplication(volunteer: Volunteer): Promise<void> {
        try {
            const recipients = await this.getRecipientEmails();

            if (recipients.length === 0) {
                return;
            }

            const fullName = `${volunteer.name} ${volunteer.lastname}`.trim();
            const reviewUrl = this.buildAdminUrl("volunteers");
            const subject = "Nueva solicitud de voluntariado";
            const body =
                `Hola,\n\n` +
                `Se registró una nueva solicitud de voluntariado pendiente de revisión.\n\n` +
                `Solicitante: ${fullName}\n` +
                `Correo: ${volunteer.email}\n` +
                `Teléfono: ${volunteer.phone}\n\n` +
                `Revisar solicitudes: ${reviewUrl}\n\n` +
                `Equipo Native Antarcticans`;

            const htmlBody = this.buildHtmlNotification({
                title: "Nueva solicitud de voluntariado",
                lines: [
                    `Se registró una nueva solicitud pendiente de revisión.`,
                    `<strong>Solicitante:</strong> ${this.escapeHtml(fullName)}`,
                    `<strong>Correo:</strong> ${this.escapeHtml(volunteer.email)}`,
                    `<strong>Teléfono:</strong> ${this.escapeHtml(volunteer.phone)}`,
                ],
                actionLabel: "Ver solicitudes de voluntariado",
                actionUrl: reviewUrl,
            });

            await this.sendToRecipients(recipients, subject, body, htmlBody);
        } catch (error) {
            this.logger.warn(
                `Failed to send volunteer application notification: ${
                    error instanceof Error ? error.message : error
                }`
            );
        }
    }

    async notifyNewTeachingRequest(row: TeachingRequest): Promise<void> {
        try {
            const recipients = await this.getRecipientEmails();

            if (recipients.length === 0) {
                return;
            }

            const reviewUrl = this.buildAdminUrl("teacher-requests");
            const subject = "Nueva solicitud docente";
            const body =
                `Hola,\n\n` +
                `Se registró una nueva solicitud docente pendiente de revisión.\n\n` +
                `Docente: ${row.teacher_name}\n` +
                `Institución: ${row.institution_name}\n` +
                `Correo: ${row.email}\n` +
                `Teléfono: ${row.phone}\n\n` +
                `Revisar solicitudes: ${reviewUrl}\n\n` +
                `Equipo Native Antarcticans`;

            const htmlBody = this.buildHtmlNotification({
                title: "Nueva solicitud docente",
                lines: [
                    `Se registró una nueva solicitud docente pendiente de revisión.`,
                    `<strong>Docente:</strong> ${this.escapeHtml(row.teacher_name)}`,
                    `<strong>Institución:</strong> ${this.escapeHtml(row.institution_name)}`,
                    `<strong>Correo:</strong> ${this.escapeHtml(row.email)}`,
                    `<strong>Teléfono:</strong> ${this.escapeHtml(row.phone)}`,
                ],
                actionLabel: "Ver solicitudes docentes",
                actionUrl: reviewUrl,
            });

            await this.sendToRecipients(recipients, subject, body, htmlBody);
        } catch (error) {
            this.logger.warn(
                `Failed to send teaching request notification: ${
                    error instanceof Error ? error.message : error
                }`
            );
        }
    }

    private async getRecipientEmails(): Promise<string[]> {
        try {
            const rows = await this.recipientRepository.find({ select: { email: true } });

            return rows.map(row => row.email);
        } catch (error) {
            this.logger.warn(
                `Could not load admin notification recipients: ${
                    error instanceof Error ? error.message : error
                }`
            );

            return [];
        }
    }

    private async sendToRecipients(
        recipients: string[],
        subject: string,
        body: string,
        htmlBody: string
    ): Promise<void> {
        await Promise.all(
            recipients.map(async to => {
                try {
                    await this.notificationsService.sendEmail({
                        to,
                        subject,
                        body,
                        htmlBody,
                    });
                } catch (error) {
                    this.logger.warn(
                        `Failed to send new-request notification to ${to}: ${
                            error instanceof Error ? error.message : error
                        }`
                    );
                }
            })
        );
    }

    private buildAdminUrl(section: "volunteers" | "teacher-requests"): string {
        const base = (
            this.configService.get<string>("FRONTEND_URL") ??
            process.env.FRONTEND_URL ??
            "http://localhost:3000"
        ).replace(/\/$/, "");

        const locale =
            this.configService.get<string>("DEFAULT_LOCALE") ?? process.env.DEFAULT_LOCALE ?? "es";

        return `${base}/${locale}/admin/${section}`;
    }

    private buildHtmlNotification(params: {
        title: string;
        lines: string[];
        actionLabel: string;
        actionUrl: string;
    }): string {
        const paragraphs = params.lines.map(line => `<p>${line}</p>`).join("\n  ");

        return `
<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;line-height:1.5;color:#111;">
  <p><strong>${this.escapeHtml(params.title)}</strong></p>
  ${paragraphs}
  <p style="margin-top:20px;">
    <a href="${params.actionUrl}" style="display:inline-block;padding:10px 16px;background:#0f766e;color:#fff;text-decoration:none;border-radius:6px;">
      ${this.escapeHtml(params.actionLabel)}
    </a>
  </p>
  <hr style="margin:24px 0;border:none;border-top:1px solid #ddd;" />
  <p style="font-size:12px;color:#666;">Equipo Native Antarcticans</p>
</body>
</html>`;
    }

    private escapeHtml(value: string): string {
        return value
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    private handleError(error: unknown, message: string): never {
        if (error instanceof QueryFailedError) {
            throw new DatabaseError(
                `${message}: ${error instanceof Error ? error.message : String(error)}`
            );
        }

        if (error instanceof DomainError) {
            throw error;
        }

        throw new Error(error instanceof Error ? error.message : String(error));
    }
}
