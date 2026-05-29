import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProfileModule } from "../profile/profile.module";
import { Donation } from "./entities/donation.entity";
import { DonationsController } from "./donations.controller";
import { DonationsService } from "./donations.service";

@Module({
    imports: [TypeOrmModule.forFeature([Donation]), ProfileModule],
    controllers: [DonationsController],
    providers: [DonationsService],
    exports: [DonationsService],
})
export class DonationsModule {}
