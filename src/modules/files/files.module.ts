import { Logger, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { getRepositoryToken, TypeOrmModule } from "@nestjs/typeorm";
import { getErrorMessage } from "src/helpers/error-message";
import { Repository } from "typeorm";
import { FileEntity } from "./entities/file.entity";
import { FilesController } from "./files.controller";
import { FilesService } from "./files.service";
import { FileStorageStrategy } from "./interfaces/file-storage-strategy.interface";
import { GoogleDriveTokenRefreshScheduler } from "./schedulers/google-drive-token-refresh.scheduler";
import { DatabaseFileStorageStrategy } from "./strategies/database-file-storage.strategy";
import { GoogleDriveFileStorageStrategy } from "./strategies/google-drive-file-storage.strategy";

@Module({
    imports: [TypeOrmModule.forFeature([FileEntity])],
    controllers: [FilesController],
    providers: [
        FilesService,
        {
            provide: FileStorageStrategy,
            useFactory: (configService: ConfigService, fileRepository: Repository<FileEntity>) => {
                const logger = new Logger("FilesModule");
                const clientId = configService.get<string>("GOOGLE_DRIVE_CLIENT_ID");
                const clientSecret = configService.get<string>("GOOGLE_DRIVE_CLIENT_SECRET");
                const refreshToken = configService.get<string>("GOOGLE_DRIVE_REFRESH_TOKEN");
                const rootFolderId = configService.get<string>("GOOGLE_DRIVE_ROOT_FOLDER_ID");

                if (
                    clientId &&
                    clientSecret &&
                    refreshToken &&
                    rootFolderId &&
                    rootFolderId.trim() !== ""
                ) {
                    try {
                        logger.log(
                            `Using Google Drive storage with root folder ID: ${rootFolderId.substring(0, 10)}...`
                        );
                        return new GoogleDriveFileStorageStrategy(
                            clientId,
                            clientSecret,
                            refreshToken,
                            rootFolderId
                        );
                    } catch (error) {
                        logger.error(
                            `Failed to initialize Google Drive storage: ${getErrorMessage(error)}`
                        );
                        throw new Error(
                            `Failed to initialize Google Drive storage: ${getErrorMessage(error)}`
                        );
                    }
                }

                if (!clientId) {
                    logger.warn("GOOGLE_DRIVE_CLIENT_ID not configured, using database storage");
                } else if (!clientSecret) {
                    logger.warn(
                        "GOOGLE_DRIVE_CLIENT_SECRET not configured, using database storage"
                    );
                } else if (!refreshToken) {
                    logger.warn(
                        "GOOGLE_DRIVE_REFRESH_TOKEN not configured, using database storage"
                    );
                } else if (!rootFolderId || rootFolderId.trim() === "") {
                    logger.warn(
                        "GOOGLE_DRIVE_ROOT_FOLDER_ID not configured or empty, using database storage"
                    );
                }

                logger.log("Using database file storage");
                return new DatabaseFileStorageStrategy(fileRepository);
            },
            inject: [ConfigService, getRepositoryToken(FileEntity)],
        },
        GoogleDriveTokenRefreshScheduler,
    ],
    exports: [FilesService],
})
export class FilesModule {}
