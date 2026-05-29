import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DatabaseError, DomainError, ValidationError } from "src/errors/domain.error";
import { QueryFailedError, Repository } from "typeorm";
import { ProfilesService } from "../profile/profile.service";
import { CreateDonationDTO } from "./dto/donation.dto";
import { Donation } from "./entities/donation.entity";
import { DonationDetails, DonationMapper } from "./mappers/donation.mapper";

@Injectable()
export class DonationsService {
    private readonly logger = new Logger(DonationsService.name);

    constructor(
        @InjectRepository(Donation)
        private readonly donationRepository: Repository<Donation>,
        private readonly profilesService: ProfilesService
    ) {}

    async create(createDonationDTO: CreateDonationDTO): Promise<DonationDetails> {
        try {
            const profileId = await this.findProfileByEmail(createDonationDTO.email);
            const donation = await this.createDonation(createDonationDTO, profileId);
            return DonationMapper.toDonationDetails(donation);
        } catch (error) {
            return this.handleError(error, "Error creating donation");
        }
    }

    async getAllDonations(
        page: number,
        limit: number
    ): Promise<{ donations: DonationDetails[]; total: number }> {
        try {
            this.validatePagination(page, limit);

            const skip = (page - 1) * limit;
            const [donations, total] = await this.donationRepository.findAndCount({
                skip,
                take: limit,
                order: {
                    created_at: "DESC",
                },
            });

            const donationDetails = donations.map(donation =>
                DonationMapper.toDonationDetails(donation)
            );

            return { donations: donationDetails, total };
        } catch (error) {
            return this.handleError(error, "Error getting all donations");
        }
    }

    private async findProfileByEmail(email: string): Promise<string | null> {
        try {
            const profile = await this.profilesService.getProfile({ mail: email });
            return profile.id;
        } catch (error) {
            return null;
        }
    }

    private async createDonation(
        createDonationDTO: CreateDonationDTO,
        profileId: string | null
    ): Promise<Donation> {
        const donation = this.donationRepository.create({
            amount: createDonationDTO.amount,
            currency: createDonationDTO.currency,
            name: createDonationDTO.name,
            email: createDonationDTO.email,
            message: createDonationDTO.message || null,
            profile_id: profileId,
        });

        return await this.donationRepository.save(donation);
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
