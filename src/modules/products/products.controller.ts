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
    ApiCreateProduct,
    ApiDeleteProduct,
    ApiGetAllProducts,
    ApiGetProduct,
    ApiUpdateProduct,
} from "./decorators/swagger.decorator";
import {
    CreateProductDTO,
    GetProductResponseDTO,
    QueryProductsPaginatedResponseDTO,
    UpdateProductDTO,
} from "./dto/product.dto";
import { ProductsService } from "./products.service";

@ApiTags("Products")
@Controller("products")
export class ProductsController {
    private readonly logger = new Logger(ProductsController.name);
    private readonly handleError = createErrorHandler(this.logger);

    constructor(private readonly productsService: ProductsService) {}

    @ApiCreateProduct()
    @Roles({ roles: ["realm:products-create"] })
    @Post()
    @UseInterceptors(FileInterceptor("image"))
    async create(
        @Body() createProductDTO: CreateProductDTO,
        @UploadedFile() imageFile: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetProductResponseDTO> {
        try {
            const product = await this.productsService.create(createProductDTO, imageFile);
            return res
                .status(HttpStatus.CREATED)
                .json(GetProductResponseDTO.fromProductDetails(product));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while creating product";
            const loggerPrefix = `Error creating product with price ${createProductDTO.price}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetProduct()
    @Roles({ roles: ["realm:products-retrieve"] })
    @Get(":id")
    async getProduct(
        @Param("id") id: string,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetProductResponseDTO> {
        try {
            const product = await this.productsService.getProduct(id);
            return res
                .status(HttpStatus.OK)
                .json(GetProductResponseDTO.fromProductDetails(product));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while getting product";
            const loggerPrefix = `Error getting product with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiGetAllProducts()
    @Roles({ roles: ["realm:products-retrieve"] })
    @Get()
    async getAllProducts(
        @Req() req: any,
        @Res() res: any,
        @Query() pagination: PaginationQueryDTO
    ): Promise<QueryProductsPaginatedResponseDTO> {
        try {
            const paginationKeys = new Set(["page", "limit", "sort"]);
            const filters = Object.entries(req.query)
                .filter(([key]) => !paginationKeys.has(key))
                .reduce(
                    (acc, [key, value]) => ({ ...acc, [key]: value }),
                    {} as Record<string, any>
                );

            const [products, total] = await this.productsService.queryProducts(filters, pagination);

            return res
                .status(HttpStatus.OK)
                .json(QueryProductsPaginatedResponseDTO.fromEntity(products, total, pagination));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while querying products";
            const loggerPrefix = "Error querying products";
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiUpdateProduct()
    @Roles({ roles: ["realm:products-update"] })
    @Patch(":id")
    @UseInterceptors(FileInterceptor("image"))
    async updateProduct(
        @Param("id") id: string,
        @Body() updateProductDTO: UpdateProductDTO,
        @UploadedFile() imageFile: Express.Multer.File,
        @Req() req: any,
        @Res() res: any
    ): Promise<GetProductResponseDTO> {
        try {
            const product = await this.productsService.updateProduct(
                id,
                updateProductDTO,
                imageFile
            );
            return res
                .status(HttpStatus.OK)
                .json(GetProductResponseDTO.fromProductDetails(product));
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while updating product";
            const loggerPrefix = `Error updating product with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }

    @ApiDeleteProduct()
    @Roles({ roles: ["realm:products-delete"] })
    @Delete(":id")
    async deleteProduct(@Param("id") id: string, @Req() req: any, @Res() res: any): Promise<void> {
        try {
            await this.productsService.deleteProduct(id);
            return res.status(HttpStatus.NO_CONTENT).send();
        } catch (error) {
            const genericErrorMessage = "Internal server error occurred while deleting product";
            const loggerPrefix = `Error deleting product with id ${id}`;
            this.handleError(error, genericErrorMessage, loggerPrefix);
        }
    }
}
