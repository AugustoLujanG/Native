import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FilesModule } from "../files/files.module";
import { TranslationsModule } from "../translations/translations.module";
import { Member } from "./entities/member.entity";
import { MembersController } from "./members.controller";
import { MembersService } from "./members.service";

@Module({
    imports: [TypeOrmModule.forFeature([Member]), TranslationsModule, FilesModule],
    controllers: [MembersController],
    providers: [MembersService],
    exports: [MembersService],
})
export class MembersModule {}
