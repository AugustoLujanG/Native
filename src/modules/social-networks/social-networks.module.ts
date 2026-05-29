import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TranslationsModule } from "../translations/translations.module";
import { SocialNetwork } from "./entities/social-network.entity";
import { SocialNetworksController } from "./social-networks.controller";
import { SocialNetworksService } from "./social-networks.service";

@Module({
    imports: [TypeOrmModule.forFeature([SocialNetwork]), TranslationsModule],
    controllers: [SocialNetworksController],
    providers: [SocialNetworksService],
    exports: [SocialNetworksService],
})
export class SocialNetworksModule {}
