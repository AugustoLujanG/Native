import { Body, Controller, Get, HttpStatus, Logger, Post, Query, Req, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Roles } from "nest-keycloak-connect";
import { createErrorHandler } from "src/errors/error-handler.factory";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { ApiCreateDonation, ApiGetAllDonations } from "./decorators/swagger.decorator";
import {
    CreateDonationDTO,
    CreateDonationResponseDTO,
    QueryDonationsPaginatedResponseDTO,
} from "./dto/donation.dto";
import { DonationsService } from "./donations.service";

@ApiTags("Donations")
@Controller("donations")
export class DonationsController {
    private readonly logger = new Logger(DonationsController.name);
    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly donationsService: DonationsService) {}

    @ApiCreateDonation()
    @Roles({ roles: ["realm:donations-create"] })
    @Post()
    async create(
        @Body() createDonationDTO: CreateDonationDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<CreateDonationResponseDTO> {
        try {
            const donation = await this.donationsService.create(createDonationDTO);
            return res
                .status(HttpStatus.CREATED)
                .json(CreateDonationResponseDTO.fromDonationDetails(donation));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while creating donation";
            const loggerPrefix = `Error creating donation from ${createDonationDTO.email}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetAllDonations()
    @Roles({ roles: ["realm:donations-retrieve"] })
    @Get()
    async getAllDonations(
        @Query() pagination: PaginationQueryDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<QueryDonationsPaginatedResponseDTO> {
        try {
            const { donations, total } = await this.donationsService.getAllDonations(
                pagination.page,
                pagination.limit
            );

            return res
                .status(HttpStatus.OK)
                .json(QueryDonationsPaginatedResponseDTO.fromEntity(donations, total, pagination));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while getting all donations";
            const loggerPrefix = `Error getting all donations with pagination page=${pagination.page}, limit=${pagination.limit}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }
}
