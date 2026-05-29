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
import { In, MoreThan, MoreThanOrEqual, QueryFailedError, Repository } from "typeorm";
import { FileCategory } from "../files/enums/file-category.enum";
import { FilesService } from "../files/files.service";
import { EntityType } from "../translations/enums/entity-type.enum";
import { TranslationFactory } from "../translations/factories/translation.factory";
import { TranslationsService } from "../translations/translations.service";
import { BulkUpdateMemberOrderItemDTO, CreateMemberDTO, UpdateMemberDTO } from "./dto/member.dto";
import { Member } from "./entities/member.entity";
import { MemberDetails, MemberMapper } from "./mappers/member.mapper";

@Injectable()
export class MembersService {
    private readonly logger = new Logger(MembersService.name);

    constructor(
        @InjectRepository(Member)
        private readonly memberRepository: Repository<Member>,
        private readonly translationsService: TranslationsService,
        private readonly translationFactory: TranslationFactory,
        private readonly filesService: FilesService
    ) {}

    async create(
        createMemberDTO: CreateMemberDTO,
        imageFile?: Express.Multer.File
    ): Promise<MemberDetails> {
        try {
            let imageFileId: string | null = null;

            if (imageFile) {
                imageFileId = await this.filesService.uploadFile(
                    imageFile.buffer,
                    imageFile.originalname,
                    imageFile.mimetype,
                    FileCategory.MEMBERS
                );
            }

            const member = await this.createMember({ ...createMemberDTO, imageFileId });

            await this.createMemberTranslations(member.id, createMemberDTO.translations);

            return await this.getMemberWithTranslations(member.id);
        } catch (error) {
            return this.handleError(error, "Error creating member");
        }
    }

    async getMember(id: string): Promise<MemberDetails> {
        try {
            return await this.getMemberWithTranslations(id);
        } catch (error) {
            return this.handleError(error, "Error getting member");
        }
    }

    async queryMembers(
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[MemberDetails[], number]> {
        try {
            const { q, ...rest } = filter as Record<string, any>;
            const queryParams = parseQuery(this.memberRepository, rest, pagination);

            const andFilters = queryParams.parsedFilters ?? {};
            const needle = q?.toString().trim();

            const searchConditions = buildSearchConditions({
                needle: needle || "",
                andFilters,
                searchFields: [
                    { field: "name", type: "string" },
                    { field: "type", type: "string" },
                ],
            });

            const baseWhere = needle ? searchConditions : andFilters;

            const isArrayWhere = Array.isArray(baseWhere);

            const rowsPromise = this.memberRepository.find({
                where: isArrayWhere ? baseWhere : baseWhere,
                skip: queryParams.skip,
                take: queryParams.take,
                order: queryParams.order || { created_at: "DESC" },
            });

            const totalPromise = this.memberRepository.count({
                where: isArrayWhere ? baseWhere : baseWhere,
            });

            const [rows, total] = await Promise.all([rowsPromise, totalPromise]);

            const details = await Promise.all(
                rows.map(member => this.getMemberWithTranslations(member.id))
            );

            return [details, total];
        } catch (error) {
            return this.handleError(error, "Error querying members");
        }
    }

    async getAllMembers(
        page: number,
        limit: number
    ): Promise<{ members: MemberDetails[]; total: number }> {
        try {
            this.validatePagination(page, limit);

            const skip = (page - 1) * limit;
            const [members, total] = await this.memberRepository.findAndCount({
                skip,
                take: limit,
                order: {
                    created_at: "DESC",
                },
            });

            const membersWithTranslations = await Promise.all(
                members.map(member => this.getMemberWithTranslations(member.id))
            );

            return { members: membersWithTranslations, total };
        } catch (error) {
            return this.handleError(error, "Error getting all members");
        }
    }

    async updateMember(
        id: string,
        updateMemberDTO: UpdateMemberDTO,
        imageFile?: Express.Multer.File
    ): Promise<MemberDetails> {
        try {
            const member = await this.getMemberById(id);

            if (updateMemberDTO.type) {
                member.type = updateMemberDTO.type;
            }

            if (updateMemberDTO.name) {
                member.name = updateMemberDTO.name;
            }

            if (updateMemberDTO.order) {
                const currentOrder = member.order;
                const newOrder = updateMemberDTO.order;

                if (currentOrder !== newOrder) {
                    // Move current member to a temporary order before shifting others
                    const tempOrder = -9999; // Unique temporary value for the primary member

                    member.order = tempOrder;

                    await this.memberRepository.save(member);

                    // Shift the other members
                    await this.shiftOrdersForUpdate(currentOrder, newOrder, member.id);

                    // Finally assign the final order to the primary member
                    member.order = newOrder;

                    await this.memberRepository.save(member);
                }
            }

            if (imageFile) {
                if (member.image_file_id) {
                    await this.filesService.deleteFile(member.image_file_id);
                }
                member.image_file_id = await this.filesService.uploadFile(
                    imageFile.buffer,
                    imageFile.originalname,
                    imageFile.mimetype,
                    FileCategory.MEMBERS
                );
            }

            await this.memberRepository.save(member);

            if (updateMemberDTO.translations) {
                await this.translationFactory.updateEntityTranslations(
                    member.id,
                    EntityType.MEMBER,
                    updateMemberDTO.translations
                );
            }

            return await this.getMemberWithTranslations(member.id);
        } catch (error) {
            return this.handleError(error, "Error updating member");
        }
    }

    async deleteMember(id: string): Promise<void> {
        try {
            const member = await this.getMemberById(id);

            const deletedOrder = member.order;

            // Delete translations and file
            await this.translationsService.deleteTranslationsByEntity(EntityType.MEMBER, member.id);

            if (member.image_file_id) {
                await this.filesService.deleteFile(member.image_file_id);
            }

            // Remove the member
            await this.memberRepository.remove(member);

            // Adjust orders: subtract 1 from every member with order greater than the deleted one
            const membersToUpdate = await this.memberRepository.find({
                where: { order: MoreThan(deletedOrder) },
                order: { order: "ASC" }, // Ascending to avoid conflicts
            });

            for (const memberToUpdate of membersToUpdate) {
                memberToUpdate.order = memberToUpdate.order - 1;

                await this.memberRepository.save(memberToUpdate);
            }
        } catch (error) {
            return this.handleError(error, "Error deleting member");
        }
    }

    /** Returns the next available display order. */
    private async getNextAvailableOrder(): Promise<number> {
        try {
            const members = await this.memberRepository.find({
                order: { order: "DESC" },
                take: 1,
            });

            const maxOrder = members.length > 0 ? members[0].order : 0;

            return maxOrder + 1;
        } catch (error) {
            throw this.handleError(error, "Error getting next available order");
        }
    }

    /** Shifts existing members to make room for a new order value. */
    private async makeSpaceForOrder(requestedOrder: number): Promise<void> {
        try {
            // All rows with order >= requestedOrder
            const membersToUpdate = await this.memberRepository.find({
                where: { order: MoreThanOrEqual(requestedOrder) },
                order: { order: "DESC" }, // Descending to avoid unique constraint conflicts
            });

            // Increment each matching row by 1
            for (const member of membersToUpdate) {
                member.order = member.order + 1;

                await this.memberRepository.save(member);
            }
        } catch (error) {
            throw this.handleError(error, "Error making space for order");
        }
    }

    /** Shifts orders when a member's order is updated. */
    private async shiftOrdersForUpdate(
        currentOrder: number,
        newOrder: number,
        memberId: string
    ): Promise<void> {
        try {
            if (newOrder > currentOrder) {
                // New order is greater: shift rows between currentOrder and newOrder down
                // e.g. currentOrder=2, newOrder=5, existing 3,4,5 become 2,3,4
                const allMembers = await this.memberRepository.find({
                    order: { order: "ASC" },
                });

                // Rows in range (excluding the member being updated)
                const filteredMembers = allMembers.filter(
                    m => m.id !== memberId && m.order > currentOrder && m.order <= newOrder
                );

                // Process ascending to avoid conflicts
                for (const member of filteredMembers) {
                    member.order = member.order - 1;
                    await this.memberRepository.save(member);
                }
            } else {
                // New order is smaller: shift rows between newOrder and currentOrder up
                // e.g. currentOrder=4, newOrder=1, existing 1,2,3 become 2,3,4
                // Use temporary values to avoid unique constraint conflicts
                const allMembers = await this.memberRepository.find();

                // Rows in range (excluding the member being updated)
                const membersToShift = allMembers.filter(
                    m => m.id !== memberId && m.order >= newOrder && m.order < currentOrder
                );

                if (membersToShift.length === 0) {
                    return; // Nothing to shift
                }

                // Keep original orders before moving to temporaries
                const originalOrders = new Map<string, number>();

                for (const member of membersToShift) {
                    originalOrders.set(member.id, member.order);
                }

                // Step 1: move affected members to negative temporary orders
                for (let i = 0; i < membersToShift.length; i++) {
                    const member = membersToShift[i];

                    member.order = -(i + 1); // temporaries: -1, -2, -3, ...

                    await this.memberRepository.save(member);
                }

                // Step 2: set each member to final order (original + 1)
                // Ascending by original order
                const sortedMembers = [...membersToShift].sort((a, b) => {
                    const orderA = originalOrders.get(a.id) || 0;

                    const orderB = originalOrders.get(b.id) || 0;

                    return orderA - orderB;
                });

                // Reload from DB to get current (temporary) orders
                const reloadedMembers = await this.memberRepository.find({
                    where: { id: In(sortedMembers.map(m => m.id)) },
                });

                const reloadedMap = new Map(reloadedMembers.map(m => [m.id, m]));

                // Apply final orders in the correct sequence
                for (const sortedMember of sortedMembers) {
                    const reloadedMember = reloadedMap.get(sortedMember.id);

                    if (reloadedMember) {
                        const originalOrder = originalOrders.get(reloadedMember.id) || 0;
                        reloadedMember.order = originalOrder + 1;
                        await this.memberRepository.save(reloadedMember);
                    }
                }
            }
        } catch (error) {
            throw this.handleError(error, "Error shifting orders for update");
        }
    }

    /** Resolves the order to assign: makes space if another member already uses it. */
    private async resolveRequestedOrder(requestedOrder: number): Promise<number> {
        try {
            const existingMember = await this.memberRepository.findOne({
                where: { order: requestedOrder },
            });

            if (existingMember) {
                // Slot taken: shift everyone with order >= requested up by 1
                // e.g. requested 4 with existing 4,5,6 -> becomes 5,6,7
                await this.makeSpaceForOrder(requestedOrder);
            }

            return requestedOrder;
        } catch (error) {
            throw this.handleError(error, "Error resolving requested order");
        }
    }

    private async createMember(
        createMemberDTO: CreateMemberDTO & { imageFileId?: string | null }
    ): Promise<Member> {
        try {
            const orderToAssign = createMemberDTO.order
                ? await this.resolveRequestedOrder(createMemberDTO.order)
                : await this.getNextAvailableOrder();

            const member = this.memberRepository.create({
                type: createMemberDTO.type,
                name: createMemberDTO.name,
                image_file_id: createMemberDTO.imageFileId || null,
                order: orderToAssign, // always set (from DTO or computed)
            });

            return await this.memberRepository.save(member);
        } catch (error) {
            throw this.handleError(error, "Error creating member");
        }
    }

    private async createMemberTranslations(
        memberId: string,
        translations: {
            [languageCode: string]: {
                [key: string]: string;
            };
        }
    ): Promise<void> {
        try {
            const member = { id: memberId } as Member;

            await this.translationFactory.createEntityWithTranslations(
                member,
                EntityType.MEMBER,
                translations
            );
        } catch (error) {
            throw this.handleError(error, "Error creating member translations");
        }
    }

    private async getMemberWithTranslations(memberId: string): Promise<MemberDetails> {
        try {
            const member = await this.getMemberById(memberId);

            const translations = await this.translationsService.getTranslationsByEntity(
                EntityType.MEMBER,
                member.id
            );

            const memberDetails = MemberMapper.toMemberDetails(member, translations);

            if (memberDetails.imageFileId) {
                try {
                    const fileBuffer = await this.filesService.downloadFile(
                        memberDetails.imageFileId
                    );

                    memberDetails.imageUrl = `data:image/jpeg;base64,${fileBuffer.toString("base64")}`;
                } catch (error) {
                    this.logger.warn(
                        `Failed to load image for member ${memberId}: ${getErrorMessage(error)}`
                    );
                }
            }

            return memberDetails;
        } catch (error) {
            throw this.handleError(error, "Error getting member with translations");
        }
    }

    private async getMemberById(id: string): Promise<Member> {
        try {
            const member = await this.memberRepository.findOne({
                where: { id },
            });

            if (!member) {
                throw new NotFoundError("Member", id);
            }

            return member;
        } catch (error) {
            if (error instanceof NotFoundError) {
                throw error;
            }
            throw this.handleError(error, "Error getting member by id");
        }
    }

    private validatePagination(page: number, limit: number): void {
        if (limit < 10 || limit > 100) {
            throw new ValidationError("Limit must be between 10 and 100");
        }

        if (page < 1) {
            throw new ValidationError("Page must be greater than 0");
        }
    }

    async bulkUpdateMemberOrder(updates: BulkUpdateMemberOrderItemDTO[]): Promise<MemberDetails[]> {
        try {
            // Ensure all IDs exist
            const memberIds = updates.map(u => u.id);

            const existingMembers = await this.memberRepository.find({
                where: { id: In(memberIds) },
            });

            if (existingMembers.length !== memberIds.length) {
                const existingIds = new Set(existingMembers.map(m => m.id));

                const missingIds = memberIds.filter(id => !existingIds.has(id));

                throw new NotFoundError("Member", missingIds.join(", "));
            }

            // No duplicate requested orders
            const requestedOrders = updates.map(u => u.order);

            const uniqueOrders = new Set(requestedOrders);

            if (uniqueOrders.size !== requestedOrders.length) {
                throw new ValidationError(
                    "Duplicate order values are not allowed. Each member must have a unique order."
                );
            }

            // Map current order -> new order per member
            const currentOrderMap = new Map<string, number>();

            const newOrderMap = new Map<string, number>();

            for (const member of existingMembers) {
                const update = updates.find(u => u.id === member.id);

                if (update) {
                    currentOrderMap.set(member.id, member.order);

                    newOrderMap.set(member.id, update.order);
                }
            }

            // Members not included in the bulk update payload
            const allMembers = await this.memberRepository.find();

            const otherMembers = allMembers.filter(m => !memberIds.includes(m.id));

            // Negative temporaries to avoid unique constraint conflicts
            // Step 1: move all members being updated to negative temporary orders
            for (let i = 0; i < existingMembers.length; i++) {
                const member = existingMembers[i];

                const tempOrder = -(i + 1); // -1, -2, -3, ...

                member.order = tempOrder;

                await this.memberRepository.save(member);
            }

            // Step 2: shift members not in the update list but affected by reordering
            // Sort updates by new order for correct processing
            const sortedUpdates = [...updates].sort((a, b) => a.order - b.order);

            for (const update of sortedUpdates) {
                const currentOrder = currentOrderMap.get(update.id) || 0;

                const newOrder = update.order;

                if (currentOrder !== newOrder) {
                    // Affected members outside the update list
                    if (newOrder > currentOrder) {
                        // Moving "up": shift down those in (currentOrder, newOrder]
                        const membersToShift = otherMembers.filter(
                            m => m.order > currentOrder && m.order <= newOrder
                        );
                        membersToShift.sort((a, b) => a.order - b.order);

                        for (const affectedMember of membersToShift) {
                            affectedMember.order = affectedMember.order - 1;

                            await this.memberRepository.save(affectedMember);
                        }
                    } else {
                        // Moving "down": shift up those in [newOrder, currentOrder)
                        const membersToShift = otherMembers.filter(
                            m => m.order >= newOrder && m.order < currentOrder
                        );

                        membersToShift.sort((a, b) => b.order - a.order);

                        for (const affectedMember of membersToShift) {
                            affectedMember.order = affectedMember.order + 1;

                            await this.memberRepository.save(affectedMember);
                        }
                    }

                    // Keep currentOrderMap in sync (consistency)
                    currentOrderMap.set(update.id, newOrder);
                }
            }

            // Step 3: persist final order for each updated member
            for (const update of updates) {
                const member = existingMembers.find(m => m.id === update.id);
                if (member) {
                    member.order = update.order;

                    await this.memberRepository.save(member);
                }
            }

            // Return updated members with translations
            const updatedMembers = await Promise.all(
                memberIds.map(id => this.getMemberWithTranslations(id))
            );

            return updatedMembers;
        } catch (error) {
            return this.handleError(error, "Error bulk updating member order");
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
