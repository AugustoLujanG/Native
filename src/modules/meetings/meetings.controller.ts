import {
    Body,
    Controller,
    Delete,
    Get,
    HttpStatus,
    Logger,
    Param,
    Patch,
    Post,
    Query,
    Req,
    Res,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Public, Roles } from "nest-keycloak-connect";
import { createErrorHandler } from "src/errors/error-handler.factory";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import {
    ApiAddToGoogleCalendarCallback,
    ApiCreateMeeting,
    ApiDeleteMeeting,
    ApiGetAddToGoogleCalendarUrl,
    ApiGetAllMeetings,
    ApiGetMeeting,
    ApiGetMeetingCalendarIcs,
    ApiGetMeetingSubscriptions,
    ApiGetMyMeetingSubscriptions,
    ApiSendReminderToAll,
    ApiSendReminderToSubscription,
    ApiSubscribeToMeeting,
    ApiUnsubscribeFromMeeting,
    ApiUpdateMeeting,
} from "./decorators/swagger.decorator";
import {
    CreateMeetingDTO,
    GetMeetingResponseDTO,
    GetMeetingSubscriptionResponseDTO,
    GetMeetingSubscriptionsAdminResponseDTO,
    MeetingSubscriptionItemDTO,
    QueryMeetingsPaginatedResponseDTO,
    SubscribeToMeetingDTO,
    UpdateMeetingDTO,
} from "./dto/meeting.dto";
import { GoogleCalendarService } from "./google-calendar.service";
import { MeetingsService } from "./meetings.service";

@ApiTags("Meetings")
@Controller("meetings")
export class MeetingsController {
    private readonly logger = new Logger(MeetingsController.name);
    private readonly handleError = createErrorHandler(this.logger);

    constructor(
        private readonly meetingsService: MeetingsService,
        private readonly googleCalendarService: GoogleCalendarService
    ) {}

    @ApiCreateMeeting()
    @Roles({ roles: ["realm:meetings-create"] })
    @Post()
    async create(
        @Body() createMeetingDTO: CreateMeetingDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetMeetingResponseDTO> {
        try {
            const meeting = await this.meetingsService.create(createMeetingDTO);

            return res
                .status(HttpStatus.CREATED)
                .json(GetMeetingResponseDTO.fromMeetingDetails(meeting));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while creating meeting";

            const loggerPrefix = `Error creating meeting`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiAddToGoogleCalendarCallback()
    @Public()
    @Get("add-to-google-calendar/callback")
    async addToGoogleCalendarCallback(
        @Query("code") code: string,
        @Query("state") state: string,
        @Query("error") oauthError: string,
        @Res() res: any
    ): Promise<void> {
        const htmlFallback = (title: string, body: string) =>
            `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title></head><body style="font-family:sans-serif;max-width:480px;margin:2rem auto;padding:1rem;"><h2>${title}</h2><p>${body}</p><p><a href="javascript:window.close()">Cerrar ventana</a></p></body></html>`;

        const redirectOrHtml = (
            locale: string,
            query: Record<string, string>,
            fallbackTitle: string,
            fallbackBody: string
        ): void => {
            try {
                const target = this.googleCalendarService.buildFrontendCalendarResultUrl(
                    locale,
                    query
                );

                return res.redirect(302, target);
            } catch {
                res.setHeader("Content-Type", "text/html; charset=utf-8");

                return res.status(200).send(htmlFallback(fallbackTitle, fallbackBody));
            }
        };

        try {
            if (oauthError) {
                const { locale } = state
                    ? this.googleCalendarService.parseOAuthState(state)
                    : { locale: "en" };

                const reason = oauthError === "access_denied" ? "access_denied" : "oauth_denied";

                return redirectOrHtml(
                    locale,
                    { status: "error", reason },
                    "Error",
                    oauthError === "access_denied"
                        ? "You did not authorize access to Google Calendar."
                        : "Google authorization failed."
                );
            }

            if (!code || !state) {
                const { locale } = state
                    ? this.googleCalendarService.parseOAuthState(state)
                    : { locale: "en" };

                return redirectOrHtml(
                    locale,
                    { status: "error", reason: "missing_params" },
                    "Error",
                    "Missing authorization code or event identifier."
                );
            }

            const { locale } = this.googleCalendarService.parseOAuthState(state);

            const result = await this.googleCalendarService.exchangeCodeAndCreateEvent(
                code,
                state,
                id => this.meetingsService.getMeeting(id)
            );

            if (result.success) {
                return redirectOrHtml(
                    locale,
                    { status: "success" },
                    "Done",
                    "The event was added to your Google Calendar successfully."
                );
            }

            return redirectOrHtml(
                locale,
                { status: "error", reason: "calendar_failed" },
                "Error",
                result.error ?? "Could not create the calendar event."
            );
        } catch (error) {
            const message = ((error as Error)?.message ?? "Unknown error")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;");

            const { locale } = state
                ? this.googleCalendarService.parseOAuthState(state)
                : { locale: "en" };

            return redirectOrHtml(
                locale,
                { status: "error", reason: "internal" },
                "Error",
                message
            );
        }
    }

    @ApiGetAddToGoogleCalendarUrl()
    @Roles({ roles: ["realm:meetings-retrieve"] })
    @Get(":id/add-to-google-calendar/url")
    async getAddToGoogleCalendarUrl(
        @Param("id") id: string,
        @Query("locale") locale: string | undefined,
        @Res() res: any
    ): Promise<void> {
        try {
            await this.meetingsService.getMeeting(id);

            const url = this.googleCalendarService.getAuthUrl(id, locale);

            return res.status(HttpStatus.OK).json({ url });
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while getting add-to-calendar URL";

            const loggerPrefix = `Error getting add-to-google-calendar URL for meeting ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetMyMeetingSubscriptions()
    @Roles({ roles: ["realm:subscriptions-retrieve"] })
    @Get("subscriptions")
    async getMySubscriptions(
        @Req() req: any,
        @Res() res: any
    ): Promise<GetMeetingSubscriptionResponseDTO[]> {
        try {
            const userId = req.user?.sub;

            const items = await this.meetingsService.getSubscriptionsByUser(userId);

            const dtos = items.map(({ subscription, meeting }) =>
                GetMeetingSubscriptionResponseDTO.fromSubscription(
                    subscription,
                    GetMeetingResponseDTO.fromMeetingDetails(meeting)
                )
            );

            return res.status(HttpStatus.OK).json(dtos);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while fetching subscriptions";

            const loggerPrefix = "Error fetching my meeting subscriptions";

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetMeetingSubscriptions()
    @Roles({ roles: ["realm:meetings-retrieve"] })
    @Get(":id/subscriptions")
    async getMeetingSubscriptions(
        @Param("id") id: string,
        @Query("email") email: string | undefined,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetMeetingSubscriptionsAdminResponseDTO> {
        try {
            const { meeting, subscriptions } =
                await this.meetingsService.getMeetingSubscriptionsForAdmin(id, email);

            const response: GetMeetingSubscriptionsAdminResponseDTO = {
                meeting: GetMeetingResponseDTO.fromMeetingDetails(meeting),
                subscriptions: subscriptions.map(sub =>
                    MeetingSubscriptionItemDTO.fromSubscription(sub)
                ),
            };

            return res.status(HttpStatus.OK).json(response);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while fetching meeting subscriptions";

            const loggerPrefix = `Error getting subscriptions for meeting ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetMeetingCalendarIcs()
    @Roles({ roles: ["realm:meetings-retrieve"] })
    @Get(":id/calendar.ics")
    async getMeetingCalendarIcs(@Param("id") id: string, @Res() res: any): Promise<void> {
        try {
            const ics = await this.meetingsService.getCalendarIcs(id);

            res.setHeader("Content-Type", "text/calendar; charset=utf-8");

            res.setHeader("Content-Disposition", `attachment; filename="meeting-${id}.ics"`);

            return res.status(HttpStatus.OK).send(ics);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while generating calendar file";
            const loggerPrefix = `Error getting calendar for meeting ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetMeeting()
    @Roles({ roles: ["realm:meetings-retrieve"] })
    @Get(":id")
    async getMeeting(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetMeetingResponseDTO> {
        try {
            const meeting = await this.meetingsService.getMeeting(id);

            return res
                .status(HttpStatus.OK)
                .json(GetMeetingResponseDTO.fromMeetingDetails(meeting));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while getting meeting";

            const loggerPrefix = `Error getting meeting with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetAllMeetings()
    @Roles({ roles: ["realm:meetings-retrieve"] })
    @Get()
    async getAllMeetings(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<QueryMeetingsPaginatedResponseDTO> {
        try {
            const paginationKeys = new Set(["page", "limit", "sort"]);
            /** Params sent by the front that are not entity filters (e.g. token usage). */
            const ignoredQueryKeys = new Set(["useClientToken"]);

            const filters = Object.entries(req.query)
                .filter(([key]) => !paginationKeys.has(key) && !ignoredQueryKeys.has(key))
                .reduce(
                    (acc, [key, value]) => ({ ...acc, [key]: value }),
                    {} as Record<string, any>
                );

            const [meetings, total] = await this.meetingsService.queryMeetings(filters, pagination);

            return res
                .status(HttpStatus.OK)
                .json(QueryMeetingsPaginatedResponseDTO.fromEntity(meetings, total, pagination));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while querying meetings";

            const loggerPrefix = "Error querying meetings";

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUpdateMeeting()
    @Roles({ roles: ["realm:meetings-update"] })
    @Patch(":id")
    async updateMeeting(
        @Param("id") id: string,
        @Body() updateMeetingDTO: UpdateMeetingDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetMeetingResponseDTO> {
        try {
            const meeting = await this.meetingsService.updateMeeting(id, updateMeetingDTO);

            return res
                .status(HttpStatus.OK)
                .json(GetMeetingResponseDTO.fromMeetingDetails(meeting));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while updating meeting";

            const loggerPrefix = `Error updating meeting with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDeleteMeeting()
    @Roles({ roles: ["realm:meetings-delete"] })
    @Delete(":id")
    async deleteMeeting(@Param("id") id: string, @Req() req: any, @Res() res: any): Promise<void> {
        try {
            await this.meetingsService.deleteMeeting(id);

            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while deleting meeting";

            const loggerPrefix = `Error deleting meeting with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiSubscribeToMeeting()
    @Roles({ roles: ["realm:meetings-subscribe"] })
    @Post(":id/subscribe")
    async subscribeToMeeting(
        @Param("id") id: string,
        @Body() subscribeDTO: SubscribeToMeetingDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            const userId = req.user?.sub ?? null;

            const email = req.user?.email ?? subscribeDTO?.email ?? "";

            await this.meetingsService.subscribeToMeeting(id, userId, email, subscribeDTO);

            return res.status(HttpStatus.CREATED).json({ message: "Subscribed successfully" });
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while subscribing to meeting";
            const loggerPrefix = `Error subscribing to meeting with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUnsubscribeFromMeeting()
    @Roles({ roles: ["realm:meetings-unsubscribe"] })
    @Post(":id/unsubscribe")
    async unsubscribeFromMeeting(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            const userId = req.user?.sub ?? null;

            const userEmail = req.user?.email ?? null;

            await this.meetingsService.unsubscribeFromMeeting(id, userId, userEmail);

            return res.status(HttpStatus.OK).json({ message: "Unsubscribed successfully" });
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while unsubscribing from meeting";
            const loggerPrefix = `Error unsubscribing from meeting with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiSendReminderToAll()
    @Roles({ roles: ["realm:meetings-notify"] })
    @Post(":id/notify-all")
    async sendReminderToAll(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<{ sent: number }> {
        try {
            const result = await this.meetingsService.sendReminderToAllSubscribers(id);

            return res.status(HttpStatus.OK).json(result);
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while sending reminder to all";

            const loggerPrefix = `Error sending reminder to all for meeting ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiSendReminderToSubscription()
    @Roles({ roles: ["realm:meetings-notify"] })
    @Post(":id/subscriptions/:subscriptionId")
    async sendReminderToSubscription(
        @Param("id") id: string,
        @Param("subscriptionId") subscriptionId: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            await this.meetingsService.sendReminderToSubscription(id, subscriptionId);
            return res.status(HttpStatus.OK).json({ message: "Reminder sent successfully" });
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while sending reminder to subscription";
            const loggerPrefix = `Error sending reminder for meeting ${id} subscription ${subscriptionId}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }
}
