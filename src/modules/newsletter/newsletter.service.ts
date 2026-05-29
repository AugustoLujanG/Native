import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { randomBytes } from "crypto";
import {
    DatabaseError,
    DomainError,
    NotFoundError,
    ValidationError,
} from "src/errors/domain.error";
import { buildSearchConditions, parseQuery } from "src/helpers/query-filter";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { QueryFailedError, Repository } from "typeorm";
import { NotificationsService } from "../notifications/notifications.service";
import { ProfilesService } from "../profile/profile.service";
import { SubscribeNewsletterDTO } from "./dto/newsletter.dto";
import { NewsletterSubscriber } from "./entities/newsletter-subscriber.entity";

@Injectable()
export class NewsletterService {
    private readonly logger = new Logger(NewsletterService.name);

    constructor(
        @InjectRepository(NewsletterSubscriber)
        private readonly subscriberRepository: Repository<NewsletterSubscriber>,
        private readonly profilesService: ProfilesService,
        private readonly notificationsService: NotificationsService,
        private readonly configService: ConfigService
    ) {}

    async subscribe(
        dto: SubscribeNewsletterDTO,
        userEmailFromToken?: string | null,
        /** Keycloak `sub` — same as meetings subscribe (`req.user.sub`) */
        userId?: string | null
    ): Promise<{ email: string; alreadyActive: boolean }> {
        try {
            const rawEmail = (userEmailFromToken ?? dto.email)?.trim().toLowerCase();

            if (!rawEmail) {
                throw new ValidationError("Email is required to subscribe to the newsletter");
            }

            let profileId: string | null = null;

            if (userId) {
                profileId = await this.profilesService.findExistingProfileIdById(userId);
            }

            const existing = await this.subscriberRepository.findOne({
                where: { email: rawEmail },
            });

            if (existing) {
                if (!existing.active) {
                    existing.active = true;
                    existing.unsubscribe_token = randomBytes(32).toString("hex");
                    existing.first_name = dto.firstName?.trim() ?? existing.first_name;
                    existing.last_name = dto.lastName?.trim() ?? existing.last_name;
                    existing.profile_id = profileId ?? existing.profile_id;

                    await this.subscriberRepository.save(existing);

                    await this.sendSubscriptionConfirmationEmail(existing);

                    return { email: rawEmail, alreadyActive: false };
                }

                if (dto.firstName?.trim() || dto.lastName?.trim() || profileId) {
                    existing.first_name = dto.firstName?.trim() ?? existing.first_name;
                    existing.last_name = dto.lastName?.trim() ?? existing.last_name;
                    existing.profile_id = profileId ?? existing.profile_id;

                    await this.subscriberRepository.save(existing);
                }

                await this.sendSubscriptionConfirmationEmail(existing);

                return { email: rawEmail, alreadyActive: true };
            }

            const row = this.subscriberRepository.create({
                email: rawEmail,
                first_name: dto.firstName?.trim() ?? null,
                last_name: dto.lastName?.trim() ?? null,
                profile_id: profileId,
                unsubscribe_token: randomBytes(32).toString("hex"),
                active: true,
            });

            await this.subscriberRepository.save(row);

            await this.sendSubscriptionConfirmationEmail(row);

            return { email: rawEmail, alreadyActive: false };
        } catch (error) {
            return this.handleError(error, "Error subscribing to newsletter");
        }
    }

    async unsubscribeByToken(token: string): Promise<void> {
        try {
            const row = await this.subscriberRepository.findOne({
                where: { unsubscribe_token: token.trim() },
            });

            if (!row) {
                throw new NotFoundError("Newsletter subscription", "token");
            }

            const wasActive = row.active;

            row.active = false;

            await this.subscriberRepository.save(row);

            if (wasActive) {
                await this.sendUnsubscriptionConfirmationEmail(row.email, row.first_name);
            }
        } catch (error) {
            return this.handleError(error, "Error unsubscribing from newsletter");
        }
    }

    async unsubscribeByEmailForUser(userEmail: string | undefined | null): Promise<void> {
        try {
            const email = userEmail?.trim().toLowerCase();

            if (!email) {
                throw new ValidationError("Authenticated user email not available");
            }

            await this.deactivateSubscriberByEmail(email);
        } catch (error) {
            return this.handleError(error, "Error unsubscribing from newsletter");
        }
    }

    /**
     * Anonymous unsubscribe by typing the address (BFF client credentials).
     */
    async unsubscribeByEmailAnonymous(rawEmail: string): Promise<void> {
        try {
            const email = rawEmail?.trim().toLowerCase();

            if (!email) {
                throw new ValidationError("Email is required to unsubscribe from the newsletter");
            }

            await this.deactivateSubscriberByEmail(email);
        } catch (error) {
            return this.handleError(error, "Error unsubscribing from newsletter");
        }
    }

    private async deactivateSubscriberByEmail(email: string): Promise<void> {
        const row = await this.subscriberRepository.findOne({ where: { email } });

        if (!row) {
            throw new NotFoundError("Newsletter subscription", email);
        }

        const wasActive = row.active;

        row.active = false;
        await this.subscriberRepository.save(row);

        if (wasActive) {
            await this.sendUnsubscriptionConfirmationEmail(row.email, row.first_name);
        }
    }

    async getStatusForEmail(userEmail: string | undefined | null): Promise<{
        subscribed: boolean;
        email: string | null;
    }> {
        const email = userEmail?.trim().toLowerCase() ?? null;

        if (!email) {
            return { subscribed: false, email: null };
        }

        const row = await this.subscriberRepository.findOne({ where: { email } });

        return {
            subscribed: !!row?.active,
            email,
        };
    }

    /**
     * Admin list — same pattern as volunteer applications: `q` searches email / first_name / last_name;
     * other keys (e.g. `active`, `createdAt_gte`) go through `parseQuery`.
     */
    async querySubscribers(
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[NewsletterSubscriber[], number]> {
        try {
            const { q, active, ...restIn } = filter as Record<string, any>;

            const rest: Record<string, any> = { ...restIn };

            if (active && active !== "") {
                const a = active;

                if (a === true || a === "true" || a === 1 || a === "1") {
                    rest.active = true;
                } else if (a === false || a === "false" || a === 0 || a === "0") {
                    rest.active = false;
                }
            }

            const queryParams = parseQuery(this.subscriberRepository, rest, pagination);

            const andFilters: Record<string, any> = { ...(queryParams.parsedFilters ?? {}) };

            const needle = q?.toString().trim() ?? "";

            const searchConditions = buildSearchConditions({
                needle: needle || "",
                andFilters,
                searchFields: [
                    { field: "email", type: "string" },
                    { field: "first_name", type: "string" },
                    { field: "last_name", type: "string" },
                ],
            });

            const baseWhere = needle ? searchConditions : andFilters;

            const isArrayWhere = Array.isArray(baseWhere);

            const rowsPromise = this.subscriberRepository.find({
                where: isArrayWhere ? baseWhere : baseWhere,
                skip: queryParams.skip,
                take: queryParams.take,
                order: queryParams.order || { created_at: "DESC" },
            });

            const totalPromise = this.subscriberRepository.count({
                where: isArrayWhere ? baseWhere : baseWhere,
            });

            const [rows, total] = await Promise.all([rowsPromise, totalPromise]);

            return [rows, total];
        } catch (error) {
            return this.handleError(error, "Error querying newsletter subscribers");
        }
    }

    async adminDeactivate(id: string): Promise<void> {
        try {
            const row = await this.subscriberRepository.findOne({ where: { id } });

            if (!row) {
                throw new NotFoundError("Newsletter subscriber", id);
            }

            row.active = false;

            await this.subscriberRepository.save(row);
        } catch (error) {
            return this.handleError(error, "Error deactivating subscriber");
        }
    }

    async findAllActiveEmails(): Promise<NewsletterSubscriber[]> {
        return this.subscriberRepository.find({
            where: { active: true },
            select: ["id", "email", "unsubscribe_token", "first_name", "last_name"],
        });
    }

    private async sendSubscriptionConfirmationEmail(row: NewsletterSubscriber): Promise<void> {
        try {
            const greeting = row.first_name?.trim()
                ? `Estimado/a ${row.first_name.trim()}`
                : "Estimado/a suscriptor/a";

            const unsubscribeUrl = this.buildUnsubscribeUrl(row.unsubscribe_token);

            const body =
                `${greeting},\n\n` +
                `Confirmamos que te suscribiste correctamente al newsletter de Native Antarcticans. ` +
                `Recibirás novedades sobre contenido educativo, eventos y actividades del programa.\n\n` +
                `Si no fuiste vos quien realizó esta suscripción, podés cancelarla aquí:\n${unsubscribeUrl}\n\n` +
                `Atentamente,\n` +
                `Equipo Native Antarcticans`;

            const htmlBody = `
<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;line-height:1.5;color:#111;">
  <p>${this.escapeHtml(greeting)},</p>
  <p>Confirmamos que te suscribiste correctamente al <strong>newsletter de Native Antarcticans</strong>. Recibirás novedades sobre contenido educativo, eventos y actividades del programa.</p>
  <p style="font-size:14px;">Si no fuiste vos quien realizó esta suscripción, podés <a href="${unsubscribeUrl}">cancelar la suscripción</a>.</p>
  <hr style="margin:24px 0;border:none;border-top:1px solid #ddd;" />
  <p style="font-size:12px;color:#666;">Atentamente,<br/>Equipo Native Antarcticans</p>
</body>
</html>`;

            await this.notificationsService.sendEmail({
                to: row.email,
                subject: "Suscripción al newsletter confirmada",
                body,
                htmlBody,
            });
        } catch (error) {
            this.logger.warn(
                `Failed to send newsletter subscription confirmation to ${row.email}: ${
                    error instanceof Error ? error.message : error
                }`
            );
        }
    }

    private async sendUnsubscriptionConfirmationEmail(
        email: string,
        firstName?: string | null
    ): Promise<void> {
        try {
            const greeting = firstName?.trim()
                ? `Estimado/a ${firstName.trim()}`
                : "Estimado/a suscriptor/a";

            const siteUrl = this.frontendBase();

            const body =
                `${greeting},\n\n` +
                `Confirmamos que te diste de baja del newsletter de Native Antarcticans. ` +
                `Ya no recibirás correos con novedades del programa.\n\n` +
                `Si fue un error, podés volver a suscribirte desde nuestro sitio:\n${siteUrl}\n\n` +
                `Atentamente,\n` +
                `Equipo Native Antarcticans`;

            const htmlBody = `
<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;line-height:1.5;color:#111;">
  <p>${this.escapeHtml(greeting)},</p>
  <p>Confirmamos que te diste de baja del <strong>newsletter de Native Antarcticans</strong>. Ya no recibirás correos con novedades del programa.</p>
  <p style="font-size:14px;">Si fue un error, podés <a href="${siteUrl}">volver a suscribirte desde nuestro sitio</a>.</p>
  <hr style="margin:24px 0;border:none;border-top:1px solid #ddd;" />
  <p style="font-size:12px;color:#666;">Atentamente,<br/>Equipo Native Antarcticans</p>
</body>
</html>`;

            await this.notificationsService.sendEmail({
                to: email,
                subject: "Baja del newsletter confirmada",
                body,
                htmlBody,
            });
        } catch (error) {
            this.logger.warn(
                `Failed to send newsletter unsubscription confirmation to ${email}: ${
                    error instanceof Error ? error.message : error
                }`
            );
        }
    }

    private buildUnsubscribeUrl(token: string): string {
        const base = this.frontendBase();
        const locale = this.localePrefix();

        return `${base}${locale}/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
    }

    private localePrefix(): string {
        const locale = this.configService.get<string>("NEWSLETTER_LINK_LOCALE") ?? "es";

        return `/${locale}`;
    }

    private frontendBase(): string {
        const url = this.configService.get<string>("FRONTEND_URL") ?? "http://localhost:3000";

        return url.replace(/\/+$/, "");
    }

    private escapeHtml(value: string): string {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    private handleError(error: any, message: string): never {
        if (error instanceof QueryFailedError) {
            throw new DatabaseError(`${message}: ${error.message}`);
        }

        if (error instanceof DomainError) {
            throw error;
        }

        throw new DatabaseError(`${message}: ${error?.message ?? error}`);
    }
}
