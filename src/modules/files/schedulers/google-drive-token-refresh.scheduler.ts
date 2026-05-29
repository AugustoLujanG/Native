import { Inject, Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { FileStorageStrategy } from "../interfaces/file-storage-strategy.interface";

@Injectable()
export class GoogleDriveTokenRefreshScheduler {
    private readonly logger = new Logger(GoogleDriveTokenRefreshScheduler.name);

    constructor(
        @Inject(FileStorageStrategy)
        private readonly fileStorageStrategy: FileStorageStrategy
    ) {}

    /**
     * Refreshes the Google Drive token daily at 3 AM to keep it active.
     * This prevents the token from expiring due to inactivity.
     * The refreshToken() method is a no-op for non-Google Drive strategies.
     */
    @Cron(CronExpression.EVERY_DAY_AT_3AM)
    async refreshGoogleDriveToken(): Promise<void> {
        try {
            this.logger.log("Starting daily Google Drive token refresh");

            await this.fileStorageStrategy.refreshToken();

            this.logger.log("Daily Google Drive token refresh completed");
        } catch (error: any) {
            this.logger.error(
                `Error in daily Google Drive token refresh: ${error?.message || "Unknown error"}`
            );
            // Don't throw - let the scheduler continue
        }
    }
}
