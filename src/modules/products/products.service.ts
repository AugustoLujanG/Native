import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
    DatabaseError,
    DomainError,
    NotFoundError,
    ValidationError,
} from "src/errors/domain.error";
import { getErrorMessage } from "src/helpers/error-message";
import { buildSearchConditions, parseQuery } from "src/helpers/query-filter";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { QueryFailedError, Repository } from "typeorm";
import { FileCategory } from "../files/enums/file-category.enum";
import { FilesService } from "../files/files.service";
import { EntityType } from "../translations/enums/entity-type.enum";
import { TranslationFactory } from "../translations/factories/translation.factory";
import { TranslationsService } from "../translations/translations.service";
import { CreateProductDTO, UpdateProductDTO } from "./dto/product.dto";
import { Product } from "./entities/product.entity";
import { ProductDetails, ProductMapper } from "./mappers/product.mapper";

@Injectable()
export class ProductsService {
    private readonly logger = new Logger(ProductsService.name);

    constructor(
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        private readonly translationsService: TranslationsService,
        private readonly translationFactory: TranslationFactory,
        private readonly filesService: FilesService
    ) {}

    async create(
        createProductDTO: CreateProductDTO,
        imageFile?: Express.Multer.File
    ): Promise<ProductDetails> {
        try {
            let imageFileId: string | null = null;

            if (imageFile) {
                imageFileId = await this.filesService.uploadFile(
                    imageFile.buffer,
                    imageFile.originalname,
                    imageFile.mimetype,
                    FileCategory.PRODUCTS
                );
            }

            const product = await this.createProduct({ ...createProductDTO, imageFileId });
            await this.createProductTranslations(product.id, createProductDTO.translations);
            return await this.getProductWithTranslations(product.id);
        } catch (error) {
            return this.handleError(error, "Error creating product");
        }
    }

    async getProduct(id: string): Promise<ProductDetails> {
        try {
            return await this.getProductWithTranslations(id);
        } catch (error) {
            return this.handleError(error, "Error getting product");
        }
    }

    async queryProducts(
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[ProductDetails[], number]> {
        try {
            const { q, ...rest } = filter as Record<string, any>;
            const queryParams = parseQuery(this.productRepository, rest, pagination);

            const andFilters = queryParams.parsedFilters ?? {};
            const needle = q?.toString().trim();

            const searchConditions = buildSearchConditions({
                needle: needle || "",
                andFilters,
                searchFields: [
                    { field: "price", type: "float" },
                    { field: "stock", type: "integer" },
                ],
            });

            const baseWhere = needle ? searchConditions : andFilters;

            const isArrayWhere = Array.isArray(baseWhere);

            const rowsPromise = this.productRepository.find({
                where: isArrayWhere ? baseWhere : baseWhere,
                skip: queryParams.skip,
                take: queryParams.take,
                order: queryParams.order || { created_at: "DESC" },
            });

            const totalPromise = this.productRepository.count({
                where: isArrayWhere ? baseWhere : baseWhere,
            });

            const [rows, total] = await Promise.all([rowsPromise, totalPromise]);

            const details = await Promise.all(
                rows.map(product => this.getProductWithTranslations(product.id))
            );

            return [details, total];
        } catch (error) {
            return this.handleError(error, "Error querying products");
        }
    }

    async getAllProducts(
        page: number,
        limit: number
    ): Promise<{ products: ProductDetails[]; total: number }> {
        try {
            this.validatePagination(page, limit);

            const skip = (page - 1) * limit;
            const [products, total] = await this.productRepository.findAndCount({
                skip,
                take: limit,
                order: {
                    created_at: "DESC",
                },
            });

            const productsWithTranslations = await Promise.all(
                products.map(product => this.getProductWithTranslations(product.id))
            );

            return { products: productsWithTranslations, total };
        } catch (error) {
            return this.handleError(error, "Error getting all products");
        }
    }

    async updateProduct(
        id: string,
        updateProductDTO: UpdateProductDTO,
        imageFile?: Express.Multer.File
    ): Promise<ProductDetails> {
        try {
            const product = await this.getProductById(id);

            if (updateProductDTO.price) {
                product.price = updateProductDTO.price;
            }

            if (updateProductDTO.stock) {
                product.stock = updateProductDTO.stock;
            }

            if (imageFile) {
                if (product.image_file_id) {
                    await this.filesService.deleteFile(product.image_file_id);
                }
                product.image_file_id = await this.filesService.uploadFile(
                    imageFile.buffer,
                    imageFile.originalname,
                    imageFile.mimetype,
                    FileCategory.PRODUCTS
                );
            }

            await this.productRepository.save(product);

            if (updateProductDTO.translations) {
                await this.translationFactory.updateEntityTranslations(
                    product.id,
                    EntityType.PRODUCT,
                    updateProductDTO.translations
                );
            }

            return await this.getProductWithTranslations(product.id);
        } catch (error) {
            return this.handleError(error, "Error updating product");
        }
    }

    async deleteProduct(id: string): Promise<void> {
        try {
            const product = await this.getProductById(id);
            await this.translationsService.deleteTranslationsByEntity(
                EntityType.PRODUCT,
                product.id
            );
            await this.productRepository.remove(product);
        } catch (error) {
            return this.handleError(error, "Error deleting product");
        }
    }

    private async createProduct(
        createProductDTO: CreateProductDTO & { imageFileId?: string | null }
    ): Promise<Product> {
        const product = this.productRepository.create({
            price: createProductDTO.price,
            stock: createProductDTO.stock,
            image_file_id: createProductDTO.imageFileId || null,
        });

        return await this.productRepository.save(product);
    }

    private async createProductTranslations(
        productId: string,
        translations: {
            [languageCode: string]: {
                [key: string]: string;
            };
        }
    ): Promise<void> {
        const product = { id: productId } as Product;
        await this.translationFactory.createEntityWithTranslations(
            product,
            EntityType.PRODUCT,
            translations
        );
    }

    private async getProductWithTranslations(productId: string): Promise<ProductDetails> {
        const product = await this.getProductById(productId);
        const translations = await this.translationsService.getTranslationsByEntity(
            EntityType.PRODUCT,
            product.id
        );

        const productDetails = ProductMapper.toProductDetails(product, translations);

        if (productDetails.imageFileId) {
            try {
                const fileBuffer = await this.filesService.downloadFile(productDetails.imageFileId);
                productDetails.imageUrl = `data:image/jpeg;base64,${fileBuffer.toString("base64")}`;
            } catch (error) {
                this.logger.warn(
                    `Failed to load image for product ${productId}: ${getErrorMessage(error)}`
                );
            }
        }

        return productDetails;
    }

    private async getProductById(id: string): Promise<Product> {
        const product = await this.productRepository.findOne({
            where: { id },
        });

        if (!product) {
            throw new NotFoundError("Product", id);
        }

        return product;
    }

    private validatePagination(page: number, limit: number): void {
        if (limit < 10 || limit > 100) {
            throw new ValidationError("Limit must be between 10 and 100");
        }

        if (page < 1) {
            throw new ValidationError("Page must be greater than 0");
        }
    }

    private handleError(error: any, message: string): never {
        if (error instanceof QueryFailedError) {
            throw new DatabaseError(`${message}: ${error.message}`);
        }

        if (error instanceof DomainError) {
            throw error;
        }

        throw new Error(error.message);
    }
}
