import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { FileEntity } from "../entities/file.entity";
import { FileStorageStrategy } from "../interfaces/file-storage-strategy.interface";

@Injectable()
export class DatabaseFileStorageStrategy extends FileStorageStrategy {
    constructor(
        @InjectRepository(FileEntity)
        private readonly fileRepository: Repository<FileEntity>
    ) {
        super();
    }

    async upload(
        file: Buffer,
        filename: string,
        mimetype: string,
        _category?: string
    ): Promise<string> {
        const fileEntity = this.fileRepository.create({
            filename,
            mimetype,
            data: file,
        });

        const savedFile = await this.fileRepository.save(fileEntity);
        return savedFile.id;
    }

    async download(fileId: string): Promise<Buffer> {
        const fileEntity = await this.fileRepository.findOne({
            where: { id: fileId },
        });

        if (!fileEntity) {
            throw new Error(`File with id ${fileId} not found`);
        }

        return fileEntity.data;
    }

    async delete(fileId: string): Promise<void> {
        await this.fileRepository.delete(fileId);
    }
}
