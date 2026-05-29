import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { MeetingType } from "../meetings/enums/meeting-type.enum";
import { MeetingDetails } from "../meetings/mappers/meeting.mapper";
import { MultimediaType } from "../multimedia-content/enums/multimedia-type.enum";
import { MultimediaContentDetails } from "../multimedia-content/mappers/multimedia-content.mapper";
import { NotificationsService } from "../notifications/notifications.service";
import { VideoDetails } from "../videos/mappers/video.mapper";
import { YouthEducationContentType } from "../youth-education-content/enums/youth-education-content-type.enum";
import { YouthEducationContentDetails } from "../youth-education-content/mappers/youth-education-content.mapper";
import { NewsletterService } from "./newsletter.service";

@Injectable()
export class NewsletterBroadcastService {
    private readonly logger = new Logger(NewsletterBroadcastService.name);

    constructor(
        private readonly newsletterService: NewsletterService,
        private readonly notificationsService: NotificationsService,
        private readonly configService: ConfigService
    ) {}

    async notifyMeetingPublished(details: MeetingDetails): Promise<void> {
        try {
            const title = this.pickTitle(details.translations);

            const kind =
                details.type === MeetingType.VOLUNTEER
                    ? "Nueva reunión de voluntarios"
                    : "Nuevo evento";

            const path = `${this.localePrefix()}/events/${details.id}`;

            const excerpt = this.pickDescription(details.translations);

            await this.broadcast(kind, title, excerpt, path);
        } catch (error) {
            this.logger.warn(`notifyMeetingPublished: ${(error as Error)?.message ?? error}`);
        }
    }

    async notifyMultimediaNewsPublished(details: MultimediaContentDetails): Promise<void> {
        try {
            const title = this.pickTitle(details.translations);

            const typeLabel =
                details.type === MultimediaType.VIDEO ? "Noticia (video)" : "Noticia (imagen)";

            const path = `${this.localePrefix()}/news/${details.id}`;

            const excerpt = this.pickDescription(details.translations);

            await this.broadcast(typeLabel, title, excerpt, path);
        } catch (error) {
            this.logger.warn(
                `notifyMultimediaNewsPublished: ${(error as Error)?.message ?? error}`
            );
        }
    }

    async notifyVideoPublished(details: VideoDetails): Promise<void> {
        try {
            const title = this.pickTitle(details.translations);

            const path = `${this.localePrefix()}/videos/${details.id}`;

            const excerpt = this.pickDescription(details.translations);

            await this.broadcast("Nuevo video", title, excerpt, path);
        } catch (error) {
            this.logger.warn(`notifyVideoPublished: ${(error as Error)?.message ?? error}`);
        }
    }

    async notifyYouthEducationPublished(details: YouthEducationContentDetails): Promise<void> {
        try {
            const title = this.pickTitle(details.translations);

            const label = this.youthTypeLabel(details.contentType);

            const path = `${this.localePrefix()}/youth/${details.id}`;

            const excerpt = this.pickDescription(details.translations);

            await this.broadcast(label, title, excerpt, path);
        } catch (error) {
            this.logger.warn(
                `notifyYouthEducationPublished: ${(error as Error)?.message ?? error}`
            );
        }
    }

    private youthTypeLabel(type: string): string {
        try {
            switch (type as YouthEducationContentType) {
                case YouthEducationContentType.SPOTIFY:
                    return "Nuevo podcast / audio";
                case YouthEducationContentType.YOUTUBE:
                    return "Nuevo contenido (YouTube)";
                case YouthEducationContentType.VIDEO_FILE:
                    return "Nuevo video";
                case YouthEducationContentType.IMAGE:
                    return "Nuevo contenido";
                default:
                    return "Nuevo contenido";
            }
        } catch (error) {
            this.logger.warn(`youthTypeLabel: ${(error as Error)?.message ?? error}`);

            return "Nuevo contenido";
        }
    }

    private localePrefix(): string {
        try {
            const locale = this.configService.get<string>("NEWSLETTER_LINK_LOCALE") ?? "es";

            return `/${locale}`;
        } catch (error) {
            this.logger.warn(`localePrefix: ${(error as Error)?.message ?? error}`);

            return "/es";
        }
    }

    private frontendBase(): string {
        try {
            const url = this.configService.get<string>("FRONTEND_URL") ?? "http://localhost:3000";

            return url.replace(/\/+$/, "");
        } catch (error) {
            this.logger.warn(`frontendBase: ${(error as Error)?.message ?? error}`);

            return "http://localhost:3000";
        }
    }

    private pickTitle(translations: Record<string, Record<string, string>> | undefined): string {
        try {
            if (!translations || Object.keys(translations).length === 0) {
                return "Sin título";
            }

            const es = translations.es?.title ?? translations.es?.TITLE;
            const en = translations.en?.title ?? translations.en?.TITLE;

            const firstLang = Object.values(translations)[0];

            const anyTitle = firstLang?.title ?? firstLang?.TITLE;

            return es || en || anyTitle || "Sin título";
        } catch (error) {
            this.logger.warn(`pickTitle: ${(error as Error)?.message ?? error}`);

            return "Sin título";
        }
    }

    private pickDescription(
        translations: Record<string, Record<string, string>> | undefined
    ): string {
        try {
            if (!translations) {
                return "";
            }

            const es =
                translations.es?.description ??
                translations.es?.subtitle ??
                translations.es?.SUBTITLE;
            const en =
                translations.en?.description ??
                translations.en?.subtitle ??
                translations.en?.SUBTITLE;
            const firstLang = Object.values(translations)[0];
            const any =
                firstLang?.description ??
                firstLang?.subtitle ??
                firstLang?.SUBTITLE ??
                firstLang?.content;

            const raw = (es || en || any || "").trim();

            return raw.length > 400 ? `${raw.slice(0, 397)}...` : raw;
        } catch (error) {
            this.logger.warn(`pickDescription: ${(error as Error)?.message ?? error}`);

            return "";
        }
    }

    private async broadcast(
        categoryLabel: string,
        title: string,
        excerpt: string,
        path: string
    ): Promise<void> {
        try {
            const subscribers = await this.newsletterService.findAllActiveEmails();

            if (subscribers.length === 0) {
                return;
            }

            const base = this.frontendBase();

            const articleUrl = `${base}${path}`;

            const subject = `${categoryLabel}: ${title}`;

            for (const sub of subscribers) {
                const unsubscribeUrl = `${base}${this.localePrefix()}/newsletter/unsubscribe?token=${encodeURIComponent(sub.unsubscribe_token)}`;

                const htmlBody = `
<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;line-height:1.5;color:#111;">
  <p><strong>${this.escapeHtml(categoryLabel)}</strong></p>
  <h2 style="margin:0 0 12px;">${this.escapeHtml(title)}</h2>
  ${excerpt ? `<p>${this.escapeHtml(excerpt)}</p>` : ""}
  <p><a href="${articleUrl}">Ver en el sitio</a></p>
  <hr style="margin:24px 0;border:none;border-top:1px solid #ddd;" />
  <p style="font-size:12px;color:#666;">
    Si no deseas recibir estos avisos, <a href="${unsubscribeUrl}">cancelar suscripción</a>.
  </p>
</body>
</html>`;

                const body = `${categoryLabel}: ${title}\n\n${excerpt ? excerpt + "\n\n" : ""}${articleUrl}\n\nCancelar suscripción: ${unsubscribeUrl}`;

                try {
                    await this.notificationsService.sendEmail({
                        to: sub.email,
                        subject,
                        body,
                        htmlBody,
                    });
                } catch (err) {
                    this.logger.warn(
                        `Newsletter email failed for ${sub.email}: ${(err as Error)?.message}`
                    );
                }
            }
        } catch (error) {
            this.logger.warn(`broadcast: ${(error as Error)?.message ?? error}`);
        }
    }

    private escapeHtml(s: string): string {
        try {
            return String(s)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;");
        } catch (error) {
            this.logger.warn(`escapeHtml: ${(error as Error)?.message ?? error}`);

            return "";
        }
    }
}
