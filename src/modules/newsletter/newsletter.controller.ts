import {
    Body,
    Controller,
    Delete,
    Get,
    HttpStatus,
    Logger,
    Param,
    Post,
    Query,
    Req,
    Res,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Roles } from "nest-keycloak-connect";
import { ValidationError } from "src/errors/domain.error";
import { createErrorHandler } from "src/errors/error-handler.factory";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import {
    ApiNewsletterAdminDeactivate,
    ApiNewsletterMeStatus,
    ApiQueryNewsletterSubscribers,
    ApiSubscribeNewsletter,
    ApiUnsubscribeNewsletter,
} from "./decorators/swagger.decorator";
import {
    NewsletterSubscriberListItemDTO,
    SubscribeNewsletterDTO,
    UnsubscribeNewsletterDTO,
} from "./dto/newsletter.dto";
import { NewsletterService } from "./newsletter.service";

@ApiTags("Newsletter")
@Controller("newsletter")
export class NewsletterController {
    private readonly logger = new Logger(NewsletterController.name);

    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly newsletterService: NewsletterService) {}

    @ApiSubscribeNewsletter()
    @Roles({ roles: ["realm:newsletter-subscribe"] })
    @Post("subscribe")
    async subscribe(
        @Body() dto: SubscribeNewsletterDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            const userEmail = req.user?.email ?? null;

            const userId = req.user?.sub ?? null;

            const result = await this.newsletterService.subscribe(dto, userEmail, userId);

            return res.status(HttpStatus.OK).json(result);
        } catch (error) {
            const genericErrorMessage = "Could not subscribe to newsletter";

            this.handleError(error, genericErrorMessage, "Newsletter subscribe");
        }
    }

    @ApiUnsubscribeNewsletter()
    @Roles({ roles: ["realm:newsletter-unsubscribe"] })
    @Post("unsubscribe")
    async unsubscribe(
        @Body() dto: UnsubscribeNewsletterDTO,
        @Req() req: { user?: { email?: string } },
        @Res() res: any
    ): Promise<void> {
        try {
            const userEmail = req.user?.email ?? null;

            if (userEmail) {
                await this.newsletterService.unsubscribeByEmailForUser(userEmail);

                return res.status(HttpStatus.OK).json({ ok: true });
            }

            const token = dto.token?.trim();

            if (token) {
                await this.newsletterService.unsubscribeByToken(token);

                return res.status(HttpStatus.OK).json({ ok: true });
            }

            const rawEmail = dto.email?.trim();

            if (rawEmail) {
                await this.newsletterService.unsubscribeByEmailAnonymous(rawEmail);

                return res.status(HttpStatus.OK).json({ ok: true });
            }

            throw new ValidationError(
                "When not authenticated, send `token` or `email`. Sign in to unsubscribe without a body."
            );
        } catch (error) {
            const genericErrorMessage = "Could not unsubscribe";

            this.handleError(error, genericErrorMessage, "Newsletter unsubscribe");
        }
    }

    @ApiNewsletterMeStatus()
    @Roles({ roles: ["realm:subscriptions-retrieve"] })
    @Get("me")
    async status(@Req() req: { user?: { email?: string } }, @Res() res: any): Promise<void> {
        try {
            const result = await this.newsletterService.getStatusForEmail(req.user?.email);

            return res.status(HttpStatus.OK).json(result);
        } catch (error) {
            const genericErrorMessage = "Could not load newsletter status";

            this.handleError(error, genericErrorMessage, "Newsletter status");
        }
    }

    @ApiQueryNewsletterSubscribers()
    @Roles({ roles: ["realm:newsletter-retrieve"] })
    @Get("subscribers")
    async queryNewsletterSubscribers(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<void> {
        try {
            const paginationKeys = new Set(["page", "limit", "sort"]);

            const ignoredQueryKeys = new Set(["useClientToken"]);

            const filters = Object.entries(req.query)
                .filter(([key]) => !paginationKeys.has(key) && !ignoredQueryKeys.has(key))
                .reduce(
                    (acc, [key, value]) => ({ ...acc, [key]: value }),
                    {} as Record<string, any>
                );

            const [rows, total] = await this.newsletterService.querySubscribers(
                filters,
                pagination
            );

            const items = rows.map(r =>
                NewsletterSubscriberListItemDTO.fromEntity({
                    id: r.id,
                    email: r.email,
                    first_name: r.first_name,
                    last_name: r.last_name,
                    active: r.active,
                    created_at: r.created_at,
                })
            );

            return res.status(HttpStatus.OK).json({
                items,
                total,
                page: pagination.page ?? 1,
                limit: pagination.limit ?? 10,
            });
        } catch (error) {
            const genericErrorMessage = "Could not list subscribers";

            this.handleError(error, genericErrorMessage, "Newsletter subscribers query");
        }
    }

    @ApiNewsletterAdminDeactivate()
    @Roles({ roles: ["realm:newsletter-manage"] })
    @Delete("subscribers/:id")
    async adminDeactivate(@Param("id") id: string, @Res() res: any): Promise<void> {
        try {
            await this.newsletterService.adminDeactivate(id);

            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            const genericErrorMessage = "Could not deactivate subscriber";

            this.handleError(error, genericErrorMessage, "Newsletter admin deactivate");
        }
    }
}
