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
    ApiCreatePlan,
    ApiCreatePlanIncludedItem,
    ApiDeletePlan,
    ApiGetAllPlans,
    ApiGetPlan,
    ApiUpdatePlan,
} from "./decorators/swagger.decorator";
import {
    CreatePlanDTO,
    CreatePlanIncludedItemDTO,
    GetPlanResponseDTO,
    QueryPlansPaginatedResponseDTO,
    UpdatePlanDTO,
} from "./dto/plan.dto";
import { PlansService } from "./plans.service";

@ApiTags("Plans")
@Controller("plans")
export class PlansController {
    private readonly logger = new Logger(PlansController.name);
    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly plansService: PlansService) {}

    @ApiCreatePlan()
    @Roles({ roles: ["realm:plans-create"] })
    @Post()
    async create(
        @Body() createPlanDTO: CreatePlanDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetPlanResponseDTO> {
        try {
            const plan = await this.plansService.create(createPlanDTO);
            return res.status(HttpStatus.CREATED).json(GetPlanResponseDTO.fromPlanDetails(plan));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while creating plan";
            const loggerPrefix = `Error creating plan with amount ${createPlanDTO.amount}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiCreatePlanIncludedItem()
    @Roles({ roles: ["realm:plans-create"] })
    @Post("included-items")
    async createPlanIncludedItem(
        @Body() createPlanIncludedItemDTO: CreatePlanIncludedItemDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<{ id: string }> {
        try {
            const planIncludedItem =
                await this.plansService.createPlanIncludedItem(createPlanIncludedItemDTO);
            return res.status(HttpStatus.CREATED).json({ id: planIncludedItem.id });
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while creating plan included item";
            const loggerPrefix = `Error creating plan included item`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetPlan()
    @Roles({ roles: ["realm:plans-retrieve"] })
    @Get(":id")
    async getPlan(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetPlanResponseDTO> {
        try {
            const plan = await this.plansService.getPlan(id);
            return res.status(HttpStatus.OK).json(GetPlanResponseDTO.fromPlanDetails(plan));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while getting plan";
            const loggerPrefix = `Error getting plan with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetAllPlans()
    @Roles({ roles: ["realm:plans-retrieve"] })
    @Get()
    async getAllPlans(
        @Query() pagination: PaginationQueryDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<QueryPlansPaginatedResponseDTO> {
        try {
            const { plans, total } = await this.plansService.getAllPlans(
                pagination.page,
                pagination.limit
            );

            return res
                .status(HttpStatus.OK)
                .json(QueryPlansPaginatedResponseDTO.fromEntity(plans, total, pagination));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while getting all plans";
            const loggerPrefix = `Error getting all plans with pagination page=${pagination.page}, limit=${pagination.limit}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUpdatePlan()
    @Roles({ roles: ["realm:plans-update"] })
    @Patch(":id")
    async updatePlan(
        @Param("id") id: string,
        @Body() updatePlanDTO: UpdatePlanDTO,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetPlanResponseDTO> {
        try {
            const plan = await this.plansService.updatePlan(id, updatePlanDTO);
            return res.status(HttpStatus.OK).json(GetPlanResponseDTO.fromPlanDetails(plan));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while updating plan";
            const loggerPrefix = `Error updating plan with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDeletePlan()
    @Roles({ roles: ["realm:plans-delete"] })
    @Delete(":id")
    async deletePlan(@Param("id") id: string, @Req() req: any, @Res() res: any): Promise<void> {
        try {
            await this.plansService.deletePlan(id);
            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while deleting plan";
            const loggerPrefix = `Error deleting plan with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }
}
