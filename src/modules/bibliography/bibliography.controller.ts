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
import { BibliographyService } from "./bibliography.service";
import {
    ApiCreateBibliography,
    ApiDeleteBibliography,
    ApiGetAllBibliography,
    ApiGetBibliography,
    ApiUpdateBibliography,
} from "./decorators/swagger.decorator";
import {
    CreateBibliographyDTO,
    GetBibliographyResponseDTO,
    QueryBibliographyPaginatedResponseDTO,
    UpdateBibliographyDTO,
} from "./dto/bibliography.dto";

@ApiTags("Bibliography")
@Controller("bibliography")
export class BibliographyController {
    private readonly logger = new Logger(BibliographyController.name);
    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly bibliographyService: BibliographyService) {}

    @ApiCreateBibliography()
    @Roles({ roles: ["realm:bibliography-create"] })
    @Post()
    @UseInterceptors(FileInterceptor("bookCover"))
    async create(
        @Body() createBibliographyDTO: CreateBibliographyDTO,
        @UploadedFile() bookCoverFile: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetBibliographyResponseDTO> {
        try {
            const bibliography = await this.bibliographyService.create(
                createBibliographyDTO,
                bookCoverFile
            );
            return res
                .status(HttpStatus.CREATED)
                .json(GetBibliographyResponseDTO.fromBibliographyDetails(bibliography));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while creating bibliography";
            const loggerPrefix = `Error creating bibliography with title ${createBibliographyDTO.title}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetBibliography()
    @Roles({ roles: ["realm:bibliography-retrieve"] })
    @Get(":id")
    async getBibliography(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetBibliographyResponseDTO> {
        try {
            const bibliography = await this.bibliographyService.getBibliography(id);
            return res
                .status(HttpStatus.OK)
                .json(GetBibliographyResponseDTO.fromBibliographyDetails(bibliography));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while getting bibliography";
            const loggerPrefix = `Error getting bibliography with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetAllBibliography()
    @Roles({ roles: ["realm:bibliography-retrieve"] })
    @Get()
    async getAllBibliography(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<QueryBibliographyPaginatedResponseDTO> {
        try {
            const paginationKeys = new Set(["page", "limit", "sort"]);

            const filters = Object.entries(req.query)
                .filter(([key]) => !paginationKeys.has(key))
                .reduce(
                    (acc, [key, value]) => ({ ...acc, [key]: value }),
                    {} as Record<string, any>
                );

            const [bibliography, total] = await this.bibliographyService.queryBibliography(
                filters,
                pagination
            );

            return res
                .status(HttpStatus.OK)
                .json(
                    QueryBibliographyPaginatedResponseDTO.fromEntity(
                        bibliography,
                        total,
                        pagination
                    )
                );
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while querying bibliography";
            const loggerPrefix = "Error querying bibliography";
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUpdateBibliography()
    @Roles({ roles: ["realm:bibliography-update"] })
    @Patch(":id")
    @UseInterceptors(FileInterceptor("bookCover"))
    async updateBibliography(
        @Param("id") id: string,
        @Body() updateBibliographyDTO: UpdateBibliographyDTO,
        @UploadedFile() bookCoverFile: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetBibliographyResponseDTO> {
        try {
            const bibliography = await this.bibliographyService.updateBibliography(
                id,
                updateBibliographyDTO,
                bookCoverFile
            );
            return res
                .status(HttpStatus.OK)
                .json(GetBibliographyResponseDTO.fromBibliographyDetails(bibliography));
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while updating bibliography";
            const loggerPrefix = `Error updating bibliography with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDeleteBibliography()
    @Roles({ roles: ["realm:bibliography-delete"] })
    @Delete(":id")
    async deleteBibliography(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<void> {
        try {
            await this.bibliographyService.deleteBibliography(id);
            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            const genericErrorMessage =
                "Internal server error occurred while deleting bibliography";
            const loggerPrefix = `Error deleting bibliography with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }
}
