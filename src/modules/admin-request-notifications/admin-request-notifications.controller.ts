import {
    Body,
    Controller,
    Delete,
    Get,
    HttpStatus,
    Logger,
    Param,
    Post,
    Req,
    Res,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Roles } from "nest-keycloak-connect";
import { createErrorHandler } from "src/errors/error-handler.factory";
import { AdminRequestNotificationsService } from "./admin-request-notifications.service";
import {
    ApiAddAdminNotificationRecipient,
    ApiListAdminNotificationRecipients,
    ApiRemoveAdminNotificationRecipient,
} from "./decorators/swagger.decorator";
import { AddAdminNotificationRecipientDTO } from "./dto/admin-request-notification-recipient.dto";

@ApiTags("Admin request notifications")
@Controller("admin/request-notification-recipients")
export class AdminRequestNotificationsController {
    private readonly logger = new Logger(AdminRequestNotificationsController.name);

    private readonly handleError = createErrorHandler(this.logger);

    constructor(
        private readonly adminRequestNotificationsService: AdminRequestNotificationsService
    ) {}

    @ApiListAdminNotificationRecipients()
    @Roles({ roles: ["realm:admin-notifications-manage"] })
    @Get()
    async list(@Res() res: any): Promise<void> {
        try {
            const items = await this.adminRequestNotificationsService.listRecipients();

            return res.status(HttpStatus.OK).json(items);
        } catch (error) {
            this.handleError(
                error,
                "Internal server error occurred while listing notification recipients",
                "Error listing notification recipients"
            );
        }
    }

    @ApiAddAdminNotificationRecipient()
    @Roles({ roles: ["realm:admin-notifications-manage"] })
    @Post()
    async add(
        @Body() dto: AddAdminNotificationRecipientDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            const createdBy = req.user?.sub as string | undefined;
            const item = await this.adminRequestNotificationsService.addRecipient(
                dto.email,
                createdBy
            );

            return res.status(HttpStatus.CREATED).json(item);
        } catch (error) {
            this.handleError(
                error,
                "Internal server error occurred while adding notification recipient",
                "Error adding notification recipient"
            );
        }
    }

    @ApiRemoveAdminNotificationRecipient()
    @Roles({ roles: ["realm:admin-notifications-manage"] })
    @Delete(":id")
    async remove(@Param("id") id: string, @Res() res: any): Promise<void> {
        try {
            await this.adminRequestNotificationsService.removeRecipient(id);

            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            this.handleError(
                error,
                "Internal server error occurred while removing notification recipient",
                `Error removing notification recipient ${id}`
            );
        }
    }
}
