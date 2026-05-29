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
import { Roles } from "nest-keycloak-connect";
import { createErrorHandler } from "src/errors/error-handler.factory";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import {
    ApiCreateSocialNetwork,
    ApiDeleteSocialNetwork,
    ApiGetAllSocialNetworks,
    ApiGetSocialNetwork,
    ApiUpdateSocialNetwork,
} from "./decorators/swagger.decorator";
import {
    CreateSocialNetworkDTO,
    GetSocialNetworkResponseDTO,
    QuerySocialNetworksPaginatedResponseDTO,
    UpdateSocialNetworkDTO,
} from "./dto/social-network.dto";
import { SocialNetworksService } from "./social-networks.service";

@ApiTags("Social Networks")
@Controller("social-networks")
export class SocialNetworksController {
    private readonly logger = new Logger(SocialNetworksController.name);
    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly socialNetworksService: SocialNetworksService) {}

    @ApiCreateSocialNetwork()
    @Roles({ roles: ["realm:social-networks-create"] })
    @Post()
    async create(
        @Body() createSocialNetworkDTO: CreateSocialNetworkDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetSocialNetworkResponseDTO> {
        try {
            const socialNetwork = await this.socialNetworksService.create(createSocialNetworkDTO);
            return res
                .status(HttpStatus.CREATED)
                .json(GetSocialNetworkResponseDTO.fromSocialNetworkDetails(socialNetwork));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while creating social network";
            const loggerPrefix = `Error creating social network with name ${createSocialNetworkDTO.name}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetSocialNetwork()
    @Roles({ roles: ["realm:social-networks-retrieve"] })
    @Get(":id")
    async getSocialNetwork(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetSocialNetworkResponseDTO> {
        try {
            const socialNetwork = await this.socialNetworksService.getSocialNetwork(id);
            return res
                .status(HttpStatus.OK)
                .json(GetSocialNetworkResponseDTO.fromSocialNetworkDetails(socialNetwork));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while getting social network";
            const loggerPrefix = `Error getting social network with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetAllSocialNetworks()
    @Roles({ roles: ["realm:social-networks-retrieve"] })
    @Get()
    async getAllSocialNetworks(
        @Query() pagination: PaginationQueryDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<QuerySocialNetworksPaginatedResponseDTO> {
        try {
            const { socialNetworks, total } = await this.socialNetworksService.getAllSocialNetworks(
                pagination.page,
                pagination.limit
            );

            return res
                .status(HttpStatus.OK)
                .json(
                    QuerySocialNetworksPaginatedResponseDTO.fromEntity(
                        socialNetworks,
                        total,
                        pagination
                    )
                );
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while getting all social networks";
            const loggerPrefix = `Error getting all social networks with pagination page=${pagination.page}, limit=${pagination.limit}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUpdateSocialNetwork()
    @Roles({ roles: ["realm:social-networks-update"] })
    @Patch(":id")
    async updateSocialNetwork(
        @Param("id") id: string,
        @Body() updateSocialNetworkDTO: UpdateSocialNetworkDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetSocialNetworkResponseDTO> {
        try {
            const socialNetwork = await this.socialNetworksService.updateSocialNetwork(
                id,
                updateSocialNetworkDTO
            );
            return res
                .status(HttpStatus.OK)
                .json(GetSocialNetworkResponseDTO.fromSocialNetworkDetails(socialNetwork));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while updating social network";
            const loggerPrefix = `Error updating social network with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDeleteSocialNetwork()
    @Roles({ roles: ["realm:social-networks-delete"] })
    @Delete(":id")
    async deleteSocialNetwork(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            await this.socialNetworksService.deleteSocialNetwork(id);
            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while deleting social network";
            const loggerPrefix = `Error deleting social network with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }
}
