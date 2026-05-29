import { Donation } from "../entities/donation.entity";

export interface DonationDetails {
    readonly id: string;
    readonly amount: number;
    readonly currency: string;
    readonly name: string;
    readonly email: string;
    readonly message: string | null;
    readonly profile_id: string | null;
    readonly created_at: Date;
}

export class DonationMapper {
    static toDonationDetails(donation: Donation): DonationDetails {
        return {
            id: donation.id,
            amount: donation.amount,
            currency: donation.currency,
            name: donation.name,
            email: donation.email,
            message: donation.message,
            profile_id: donation.profile_id,
            created_at: donation.created_at,
        };
    }
}
