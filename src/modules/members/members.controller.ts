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
    UploadedFile,
    UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiTags } from "@nestjs/swagger";
import { Roles } from "nest-keycloak-connect";
import { createErrorHandler } from "src/errors/error-handler.factory";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import {
    ApiBulkUpdateMemberOrder,
    ApiCreateMember,
    ApiDeleteMember,
    ApiGetAllMembers,
    ApiGetMember,
    ApiUpdateMember,
} from "./decorators/swagger.decorator";
import {
    BulkUpdateMemberOrderDTO,
    CreateMemberDTO,
    CreateMemberResponseDTO,
    GetMemberResponseDTO,
    QueryMembersPaginatedResponseDTO,
    UpdateMemberDTO,
} from "./dto/member.dto";
import { MembersService } from "./members.service";

@ApiTags("Members")
@Controller("members")
export class MembersController {
    private readonly logger = new Logger(MembersController.name);
    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly membersService: MembersService) {}

    @ApiCreateMember()
    @Roles({ roles: ["realm:members-create"] })
    @Post()
    @UseInterceptors(FileInterceptor("image"))
    async create(
        @Body() createMemberDTO: CreateMemberDTO,
        @UploadedFile() imageFile: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<CreateMemberResponseDTO> {
        try {
            const member = await this.membersService.create(createMemberDTO, imageFile);

            return res
                .status(HttpStatus.CREATED)
                .json(CreateMemberResponseDTO.fromMemberDetails(member));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while creating member";

            const loggerPrefix = `Error creating member with name ${createMemberDTO.name}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetAllMembers()
    @Roles({ roles: ["realm:members-retrieve"] })
    @Get()
    async getAllMembers(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<QueryMembersPaginatedResponseDTO> {
        try {
            const paginationKeys = new Set(["page", "limit", "sort"]);

            const filters = Object.entries(req.query)
                .filter(([key]) => !paginationKeys.has(key))
                .reduce(
                    (acc, [key, value]) => ({ ...acc, [key]: value }),
                    {} as Record<string, any>
                );

            const [members, total] = await this.membersService.queryMembers(filters, pagination);

            return res
                .status(HttpStatus.OK)
                .json(QueryMembersPaginatedResponseDTO.fromEntity(members, total, pagination));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while querying members";

            const loggerPrefix = "Error querying members";

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiBulkUpdateMemberOrder()
    @Roles({ roles: ["realm:members-update"] })
    @Patch("bulk-update-order")
    async bulkUpdateMemberOrder(
        @Body() bulkUpdateDTO: BulkUpdateMemberOrderDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetMemberResponseDTO[]> {
        try {
            const members = await this.membersService.bulkUpdateMemberOrder(bulkUpdateDTO.updates);

            return res
                .status(HttpStatus.OK)
                .json(members.map(m => GetMemberResponseDTO.fromMemberDetails(m)));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while bulk updating member order";

            const loggerPrefix = "Error bulk updating member order";

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetMember()
    @Roles({ roles: ["realm:members-retrieve"] })
    @Get(":id")
    async getMember(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetMemberResponseDTO> {
        try {
            const member = await this.membersService.getMember(id);

            return res.status(HttpStatus.OK).json(GetMemberResponseDTO.fromMemberDetails(member));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while getting member";

            const loggerPrefix = `Error getting member with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUpdateMember()
    @Roles({ roles: ["realm:members-update"] })
    @Patch(":id")
    @UseInterceptors(FileInterceptor("image"))
    async updateMember(
        @Param("id") id: string,
        @Body() updateMemberDTO: UpdateMemberDTO,
        @UploadedFile() imageFile: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetMemberResponseDTO> {
        try {
            const member = await this.membersService.updateMember(id, updateMemberDTO, imageFile);

            return res.status(HttpStatus.OK).json(GetMemberResponseDTO.fromMemberDetails(member));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while updating member";

            const loggerPrefix = `Error updating member with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDeleteMember()
    @Roles({ roles: ["realm:members-delete"] })
    @Delete(":id")
    async deleteMember(@Param("id") id: string, @Req() req: any, @Res() res: any): Promise<void> {
        try {
            await this.membersService.deleteMember(id);

            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while deleting member";

            const loggerPrefix = `Error deleting member with id ${id}`;

            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }
}
