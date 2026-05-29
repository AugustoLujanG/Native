import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FilesModule } from "../files/files.module";
import { Bibliography } from "./entities/bibliography.entity";
import { BibliographyController } from "./bibliography.controller";
import { BibliographyService } from "./bibliography.service";

@Module({
    imports: [TypeOrmModule.forFeature([Bibliography]), FilesModule],
    controllers: [BibliographyController],
    providers: [BibliographyService],
    exports: [BibliographyService],
})
export class BibliographyModule {}
