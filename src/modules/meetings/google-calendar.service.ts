import { Injectable, Logger } from "@nestjs/common";
import { OAuth2Client } from "google-auth-library";
import { calendar_v3, google } from "googleapis";
import { ExternalServiceError } from "src/errors/domain.error";
import { MeetingDetails } from "./mappers/meeting.mapper";

const CALENDAR_SCOPES = ["https://www.googleapis.com/auth/calendar.events"];
const IS_GOOGLE_MEET = /^https:\/\/meet\.google\.com\/\S+/i;

/** Front-end supported locales (Next `[locale]`); validated to avoid open redirects. */
const FRONTEND_OAUTH_LOCALES = new Set(["en", "es", "fr", "it"]);

export interface AddToCalendarResult {
    success: boolean;
    error?: string;
}

@Injectable()
export class GoogleCalendarService {
    private readonly logger = new Logger(GoogleCalendarService.name);

    private getClient(): OAuth2Client {
        const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID?.trim();

        const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim();

        const redirectUri = this.getRedirectUri();

        if (!clientId || !clientSecret) {
            throw new ExternalServiceError(
                "Google Calendar",
                "GOOGLE_DRIVE_CLIENT_ID and GOOGLE_DRIVE_CLIENT_SECRET are required"
            );
        }

        return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
    }

    private getRedirectUri(): string {
        const base = process.env.API_PUBLIC_URL?.trim();
        if (!base) {
            throw new ExternalServiceError(
                "Google Calendar",
                "API_PUBLIC_URL is required for add-to-calendar callback"
            );
        }
        return `${base.replace(/\/$/, "")}/meetings/add-to-google-calendar/callback`;
    }

    /**
     * Encodes meetingId + locale in `state` (Google returns it unchanged in the callback).
     */
    encodeOAuthState(meetingId: string, locale: string): string {
        const loc = FRONTEND_OAUTH_LOCALES.has(locale) ? locale : "en";

        return `${meetingId}|${loc}`;
    }

    /**
     * Parses OAuth `state`: `uuid|locale` or `uuid` only (backward compatibility).
     */
    parseOAuthState(state: string): { meetingId: string; locale: string } {
        const trimmed = state?.trim() ?? "";

        if (!trimmed) {
            return { meetingId: "", locale: "en" };
        }

        const pipeIndex = trimmed.lastIndexOf("|");

        if (pipeIndex <= 0 || pipeIndex === trimmed.length - 1) {
            return { meetingId: trimmed, locale: "en" };
        }

        const meetingId = trimmed.slice(0, pipeIndex).trim();

        const loc = trimmed
            .slice(pipeIndex + 1)
            .trim()
            .toLowerCase();

        const locale = FRONTEND_OAUTH_LOCALES.has(loc) ? loc : "en";

        return { meetingId, locale };
    }

    /**
     * Front URL for success/error with i18n (same base as the site).
     */
    buildFrontendCalendarResultUrl(locale: string, query: Record<string, string>): string {
        const base = process.env.FRONTEND_URL?.trim().replace(/\/$/, "");

        if (!base) {
            throw new ExternalServiceError(
                "Google Calendar",
                "FRONTEND_URL is required to redirect after OAuth (calendar result page)"
            );
        }

        const loc = FRONTEND_OAUTH_LOCALES.has(locale) ? locale : "en";

        const url = new URL(`${base}/${loc}/meetings/google-calendar-result`);

        for (const [key, value] of Object.entries(query)) {
            url.searchParams.set(key, value);
        }

        return url.toString();
    }

    getAuthUrl(meetingId: string, locale?: string): string {
        try {
            const oauth2Client = this.getClient();

            const loc =
                locale?.trim().toLowerCase() &&
                FRONTEND_OAUTH_LOCALES.has(locale.trim().toLowerCase())
                    ? locale.trim().toLowerCase()
                    : "en";

            return oauth2Client.generateAuthUrl({
                access_type: "offline",
                scope: CALENDAR_SCOPES,
                state: this.encodeOAuthState(meetingId, loc),
                prompt: "consent",
            });
        } catch (error) {
            this.logger.error(`Failed to generate auth URL: ${(error as Error)?.message}`);

            throw error instanceof ExternalServiceError
                ? error
                : new ExternalServiceError(
                      "Google Calendar",
                      (error as Error)?.message ?? "Unknown error"
                  );
        }
    }

    async exchangeCodeAndCreateEvent(
        code: string,
        state: string,
        getMeetingDetails: (id: string) => Promise<MeetingDetails>
    ): Promise<AddToCalendarResult> {
        try {
            const { meetingId } = this.parseOAuthState(state);

            if (!meetingId) {
                return { success: false, error: "Invalid OAuth state" };
            }

            const oauth2Client = this.getClient();

            const { tokens } = await oauth2Client.getToken(code);

            if (!tokens.access_token) {
                return { success: false, error: "No access token was returned" };
            }

            oauth2Client.setCredentials(tokens);

            const meeting = await getMeetingDetails(meetingId);

            const calendar = google.calendar({ version: "v3", auth: oauth2Client });

            const title =
                meeting.translations?.es?.title ??
                meeting.translations?.en?.title ??
                Object.values(meeting.translations ?? {})[0]?.title ??
                "Meeting";

            const description =
                meeting.translations?.es?.description ??
                meeting.translations?.en?.description ??
                Object.values(meeting.translations ?? {})[0]?.description ??
                "";

            const start = new Date(meeting.date);

            const end = new Date(start.getTime() + meeting.duration * 60 * 1000);

            const eventBody: calendar_v3.Schema$Event = {
                summary: title,
                description: description || undefined,
                start: { dateTime: start.toISOString(), timeZone: meeting.timezone },
                end: { dateTime: end.toISOString(), timeZone: meeting.timezone },
            };

            const location = meeting.location?.trim();

            if (location && IS_GOOGLE_MEET.test(location)) {
                eventBody.conferenceData = {
                    conferenceSolution: {
                        key: { type: "hangoutsMeet" },
                        name: "Google Meet",
                    },
                    entryPoints: [{ entryPointType: "video", uri: location }],
                };
            } else if (location) {
                eventBody.location = location;
            }

            await calendar.events.insert({
                calendarId: "primary",
                requestBody: eventBody,
                conferenceDataVersion: 1,
            });

            return { success: true };
        } catch (error) {
            const message = (error as Error)?.message ?? "Unknown error";

            this.logger.warn(`Add to Google Calendar failed: ${message}`);

            return { success: false, error: message };
        }
    }
}
