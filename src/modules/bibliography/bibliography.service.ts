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
import { CreateBibliographyDTO, UpdateBibliographyDTO } from "./dto/bibliography.dto";
import { Bibliography } from "./entities/bibliography.entity";
import { CoverType } from "./enums/cover-type.enum";
import { BibliographyDetails, BibliographyMapper } from "./mappers/bibliography.mapper";

@Injectable()
export class BibliographyService {
    private readonly logger = new Logger(BibliographyService.name);

    constructor(
        @InjectRepository(Bibliography)
        private readonly bibliographyRepository: Repository<Bibliography>,
        private readonly filesService: FilesService
    ) {}

    async create(
        createBibliographyDTO: CreateBibliographyDTO,
        bookCoverFile?: Express.Multer.File
    ): Promise<BibliographyDetails> {
        try {
            let bookCoverFileId: string | null = null;

            if (bookCoverFile) {
                bookCoverFileId = await this.filesService.uploadFile(
                    bookCoverFile.buffer,
                    bookCoverFile.originalname,
                    bookCoverFile.mimetype,
                    FileCategory.BIBLIOGRAPHY
                );
            }

            this.validateBibliography(createBibliographyDTO, bookCoverFileId);
            const bibliography = await this.createBibliography({
                ...createBibliographyDTO,
                bookCoverFileId,
            });
            const bibliographyDetails = BibliographyMapper.toBibliographyDetails(bibliography);

            if (
                bibliographyDetails.bookCoverFileId &&
                bibliographyDetails.cover_type === CoverType.FILE
            ) {
                try {
                    const fileBuffer = await this.filesService.downloadFile(
                        bibliographyDetails.bookCoverFileId
                    );
                    bibliographyDetails.bookCoverUrl = `data:image/jpeg;base64,${fileBuffer.toString("base64")}`;
                } catch (error) {
                    this.logger.warn(
                        `Failed to load book cover for bibliography ${bibliography.id}: ${getErrorMessage(error)}`
                    );
                }
            }

            return bibliographyDetails;
        } catch (error) {
            return this.handleError(error, "Error creating bibliography");
        }
    }

    async getBibliography(id: string): Promise<BibliographyDetails> {
        try {
            const bibliography = await this.getBibliographyById(id);
            const bibliographyDetails = BibliographyMapper.toBibliographyDetails(bibliography);

            if (
                bibliographyDetails.bookCoverFileId &&
                bibliographyDetails.cover_type === CoverType.FILE
            ) {
                try {
                    const fileBuffer = await this.filesService.downloadFile(
                        bibliographyDetails.bookCoverFileId
                    );
                    bibliographyDetails.bookCoverUrl = `data:image/jpeg;base64,${fileBuffer.toString("base64")}`;
                } catch (error) {
                    this.logger.warn(
                        `Failed to load book cover for bibliography ${id}: ${getErrorMessage(error)}`
                    );
                }
            }

            return bibliographyDetails;
        } catch (error) {
            return this.handleError(error, "Error getting bibliography");
        }
    }

    async queryBibliography(
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[BibliographyDetails[], number]> {
        try {
            const { q, ...rest } = filter as Record<string, any>;
            const queryParams = parseQuery(this.bibliographyRepository, rest, pagination);

            const andFilters = queryParams.parsedFilters ?? {};
            const needle = q?.toString().trim();

            const searchConditions = buildSearchConditions({
                needle: needle || "",
                andFilters,
                searchFields: [
                    { field: "author", type: "string" },
                    { field: "description", type: "string" },
                    { field: "isbn", type: "string" },
                    { field: "link", type: "string" },
                    { field: "pages", type: "integer" },
                    { field: "price", type: "float" },
                    { field: "title", type: "string" },
                    { field: "year", type: "integer" },
                ],
            });

            const baseWhere = needle ? searchConditions : andFilters;

            const isArrayWhere = Array.isArray(baseWhere);

            const rowsPromise = this.bibliographyRepository.find({
                where: isArrayWhere ? baseWhere : baseWhere,
                skip: queryParams.skip,
                take: queryParams.take,
                order: queryParams.order || { created_at: "DESC" },
            });

            const totalPromise = this.bibliographyRepository.count({
                where: isArrayWhere ? baseWhere : baseWhere,
            });

            const [rows, total] = await Promise.all([rowsPromise, totalPromise]);

            const details = await Promise.all(
                rows.map(async bib => {
                    const bibliographyDetails = BibliographyMapper.toBibliographyDetails(bib);
                    if (
                        bibliographyDetails.bookCoverFileId &&
                        bibliographyDetails.cover_type === CoverType.FILE
                    ) {
                        try {
                            const fileBuffer = await this.filesService.downloadFile(
                                bibliographyDetails.bookCoverFileId
                            );
                            bibliographyDetails.bookCoverUrl = `data:image/jpeg;base64,${fileBuffer.toString("base64")}`;
                        } catch (error) {
                            this.logger.warn(
                                `Failed to load book cover for bibliography ${bib.id}: ${getErrorMessage(error)}`
                            );
                        }
                    }
                    return bibliographyDetails;
                })
            );

            return [details, total];
        } catch (error) {
            return this.handleError(error, "Error querying bibliography");
        }
    }

    async updateBibliography(
        id: string,
        updateBibliographyDTO: UpdateBibliographyDTO,
        bookCoverFile?: Express.Multer.File
    ): Promise<BibliographyDetails> {
        try {
            const bibliography = await this.getBibliographyById(id);

            if (updateBibliographyDTO.title) {
                bibliography.title = updateBibliographyDTO.title;
            }

            if (updateBibliographyDTO.author) {
                bibliography.author = updateBibliographyDTO.author;
            }

            if (updateBibliographyDTO.description) {
                bibliography.description = updateBibliographyDTO.description;
            }

            if (bookCoverFile) {
                if (bibliography.book_cover_file_id) {
                    await this.filesService.deleteFile(bibliography.book_cover_file_id);
                }
                bibliography.book_cover_file_id = await this.filesService.uploadFile(
                    bookCoverFile.buffer,
                    bookCoverFile.originalname,
                    bookCoverFile.mimetype,
                    FileCategory.BIBLIOGRAPHY
                );
                bibliography.cover_type = CoverType.FILE;
                bibliography.book_cover_url = null;
            }

            if (updateBibliographyDTO.bookCoverUrl) {
                bibliography.book_cover_url = updateBibliographyDTO.bookCoverUrl;
            }

            if (updateBibliographyDTO.coverType) {
                bibliography.cover_type = updateBibliographyDTO.coverType;
            }

            if (updateBibliographyDTO.link) {
                bibliography.link = updateBibliographyDTO.link;
            }

            if (updateBibliographyDTO.price) {
                bibliography.price = updateBibliographyDTO.price;
            }

            if (updateBibliographyDTO.currency) {
                bibliography.currency = updateBibliographyDTO.currency;
            }

            if (updateBibliographyDTO.isbn) {
                bibliography.isbn = updateBibliographyDTO.isbn;
            }

            if (updateBibliographyDTO.year) {
                bibliography.year = updateBibliographyDTO.year;
            }

            if (updateBibliographyDTO.pages) {
                bibliography.pages = updateBibliographyDTO.pages;
            }

            const updatedBibliography = await this.bibliographyRepository.save(bibliography);
            const bibliographyDetails =
                BibliographyMapper.toBibliographyDetails(updatedBibliography);

            if (
                bibliographyDetails.bookCoverFileId &&
                bibliographyDetails.cover_type === CoverType.FILE
            ) {
                try {
                    const fileBuffer = await this.filesService.downloadFile(
                        bibliographyDetails.bookCoverFileId
                    );
                    bibliographyDetails.bookCoverUrl = `data:image/jpeg;base64,${fileBuffer.toString("base64")}`;
                } catch (error) {
                    this.logger.warn(
                        `Failed to load book cover for bibliography ${id}: ${getErrorMessage(error)}`
                    );
                }
            }

            return bibliographyDetails;
        } catch (error) {
            return this.handleError(error, "Error updating bibliography");
        }
    }

    async deleteBibliography(id: string): Promise<void> {
        try {
            const bibliography = await this.getBibliographyById(id);
            await this.bibliographyRepository.remove(bibliography);
        } catch (error) {
            return this.handleError(error, "Error deleting bibliography");
        }
    }

    private validateBibliography(
        createBibliographyDTO: CreateBibliographyDTO,
        bookCoverFileId?: string | null
    ): void {
        if (bookCoverFileId && createBibliographyDTO.bookCoverUrl) {
            throw new ValidationError(
                "Cannot provide both a book cover file and bookCoverUrl. Provide only one."
            );
        }

        if (
            (bookCoverFileId || createBibliographyDTO.bookCoverUrl) &&
            !createBibliographyDTO.coverType
        ) {
            throw new ValidationError(
                "coverType is required when providing a book cover file or bookCoverUrl"
            );
        }
    }

    private async createBibliography(
        createBibliographyDTO: CreateBibliographyDTO & { bookCoverFileId?: string | null }
    ): Promise<Bibliography> {
        const bibliography = this.bibliographyRepository.create({
            title: createBibliographyDTO.title,
            author: createBibliographyDTO.author,
            description: createBibliographyDTO.description || null,
            book_cover_file_id: createBibliographyDTO.bookCoverFileId || null,
            book_cover_url: createBibliographyDTO.bookCoverUrl || null,
            cover_type: createBibliographyDTO.coverType || null,
            link: createBibliographyDTO.link,
            price: createBibliographyDTO.price,
            currency: createBibliographyDTO.currency,
            isbn: createBibliographyDTO.isbn || null,
            year: createBibliographyDTO.year || null,
            pages: createBibliographyDTO.pages || null,
        });

        return await this.bibliographyRepository.save(bibliography);
    }

    private async getBibliographyById(id: string): Promise<Bibliography> {
        const bibliography = await this.bibliographyRepository.findOne({
            where: { id },
        });

        if (!bibliography) {
            throw new NotFoundError("Bibliography", id);
        }

        return bibliography;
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
