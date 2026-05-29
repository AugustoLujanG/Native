import { Injectable, Logger } from "@nestjs/common";
import { OAuth2Client } from "google-auth-library";
import { drive_v3, google } from "googleapis";
import { ExternalServiceError, NotFoundError, ValidationError } from "src/errors/domain.error";
import { Readable } from "stream";
import {
    ensureFolderPath,
    FolderCache,
    getFolderPath,
} from "../helpers/google-drive-folder.helper";
import { FileStorageStrategy } from "../interfaces/file-storage-strategy.interface";

@Injectable()
export class GoogleDriveFileStorageStrategy extends FileStorageStrategy {
    private readonly logger = new Logger(GoogleDriveFileStorageStrategy.name);
    private readonly drive: drive_v3.Drive;
    private readonly oauth2Client: OAuth2Client;
    private readonly rootFolderId: string;
    private readonly folderCache: FolderCache = {};
    private rootFolderVerified: boolean = false;

    constructor(
        clientId: string,
        clientSecret: string,
        refreshToken: string,
        rootFolderId: string
    ) {
        super();

        if (!clientId || clientId.trim() === "") {
            throw new Error(
                "Google Drive client ID is required. Please set GOOGLE_DRIVE_CLIENT_ID environment variable."
            );
        }

        if (!clientSecret || clientSecret.trim() === "") {
            throw new Error(
                "Google Drive client secret is required. Please set GOOGLE_DRIVE_CLIENT_SECRET environment variable."
            );
        }

        if (!refreshToken || refreshToken.trim() === "") {
            throw new Error(
                "Google Drive refresh token is required. Please set GOOGLE_DRIVE_REFRESH_TOKEN environment variable."
            );
        }

        if (!rootFolderId || rootFolderId.trim() === "") {
            throw new Error(
                "Google Drive root folder ID is required. Please set GOOGLE_DRIVE_ROOT_FOLDER_ID environment variable."
            );
        }

        this.rootFolderId = rootFolderId.trim();

        try {
            this.oauth2Client = new OAuth2Client(clientId, clientSecret);
            this.oauth2Client.setCredentials({
                refresh_token: refreshToken,
            });

            this.drive = google.drive({ version: "v3", auth: this.oauth2Client });
        } catch (error: any) {
            const errorMessage = error?.message || "Unknown error";
            throw new Error(`Failed to initialize Google Drive client: ${errorMessage}`);
        }
    }

    private async ensureValidToken(): Promise<void> {
        try {
            // getAccessToken() automatically refreshes the token if it's expired
            await this.oauth2Client.getAccessToken();
        } catch (error: any) {
            const errorMessage = error?.message || "Unknown error";
            this.logger.error(`Failed to get/refresh Google Drive access token: ${errorMessage}`);
            throw new Error(`Failed to refresh Google Drive access token: ${errorMessage}`);
        }
    }

    /**
     * Public method to refresh the Google Drive access token.
     * This is called by the scheduler to keep the token active.
     */
    async refreshToken(): Promise<void> {
        try {
            await this.ensureValidToken();
            this.logger.log("Google Drive token refreshed successfully");
        } catch (error: any) {
            this.logger.error(
                `Failed to refresh Google Drive token: ${error?.message || "Unknown error"}`
            );
            // Don't throw - let the scheduler continue even if refresh fails
            // The error will be caught when actually using the token
        }
    }

    private async verifyRootFolder(): Promise<void> {
        if (this.rootFolderVerified) {
            return;
        }

        try {
            await this.ensureValidToken();
            await this.drive.files.get({
                fileId: this.rootFolderId,
                fields: "id, name, mimeType",
            });

            this.rootFolderVerified = true;
        } catch (error: any) {
            if (error?.code === 404 || error?.response?.status === 404) {
                throw new Error(
                    `Root folder with ID "${this.rootFolderId}" not found in Google Drive. Please verify GOOGLE_DRIVE_ROOT_FOLDER_ID is correct.`
                );
            }
            throw new Error(`Failed to verify root folder: ${error?.message || "Unknown error"}`);
        }
    }

    async upload(
        file: Buffer,
        filename: string,
        mimetype: string,
        category?: string
    ): Promise<string> {
        try {
            // Ensure token is valid before making API calls
            await this.ensureValidToken();

            // Verify root folder exists (lazy verification)
            await this.verifyRootFolder();

            const isImage = mimetype.startsWith("image/");
            const folderPath = getFolderPath(isImage, category);
            const targetFolderId = await ensureFolderPath(
                this.drive,
                this.rootFolderId,
                folderPath,
                this.folderCache
            );

            const fileMetadata = {
                name: filename,
                parents: [targetFolderId],
            };

            // Convert Buffer to Readable stream for Google Drive API
            const fileStream = Readable.from(file);

            const media = {
                mimeType: mimetype,
                body: fileStream,
            };

            const uploadedFile = await this.drive.files.create({
                requestBody: fileMetadata,
                media: media,
                fields: "id",
            });

            const fileId = uploadedFile.data.id;

            if (!fileId) {
                throw new Error("Failed to upload file to Google Drive");
            }

            return fileId;
        } catch (error: any) {
            const errorMessage = error?.message || "Unknown error";

            this.logger.error(`Error uploading file to Google Drive: ${errorMessage}`);

            throw new ExternalServiceError(
                "Google Drive",
                `Failed to upload file: ${errorMessage}`
            );
        }
    }

    /**
     * Starts a resumable upload (metadata on server; client PUTs the binary to the returned URL).
     * @see https://developers.google.com/drive/api/guides/manage-uploads#resumable
     */
    async createResumableUploadSession(
        filename: string,
        mimetype: string,
        category: string | undefined,
        contentLength?: number
    ): Promise<string> {
        await this.ensureValidToken();

        await this.verifyRootFolder();

        const isImage = mimetype.startsWith("image/");

        const folderPath = getFolderPath(isImage, category);

        const targetFolderId = await ensureFolderPath(
            this.drive,
            this.rootFolderId,
            folderPath,
            this.folderCache
        );

        const tokenResponse = await this.oauth2Client.getAccessToken();

        const accessToken =
            typeof tokenResponse === "string" ? tokenResponse : tokenResponse?.token;

        if (!accessToken) {
            throw new ExternalServiceError("Google Drive", "No access token for resumable upload");
        }

        const headers: Record<string, string> = {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json; charset=UTF-8",
            "X-Upload-Content-Type": mimetype,
        };

        if (contentLength != null && Number.isFinite(contentLength) && contentLength >= 0) {
            headers["X-Upload-Content-Length"] = String(Math.floor(contentLength));
        }

        const initRes = await fetch(
            "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable",
            {
                method: "POST",
                headers,
                body: JSON.stringify({
                    name: filename,
                    parents: [targetFolderId],
                }),
            }
        );

        if (!initRes.ok) {
            const text = await initRes.text();
            throw new ExternalServiceError(
                "Google Drive",
                `Resumable session failed: ${initRes.status} ${text}`
            );
        }

        const location = initRes.headers.get("Location");

        if (!location) {
            throw new ExternalServiceError(
                "Google Drive",
                "Resumable upload: missing Location header"
            );
        }

        return location;
    }

    /**
     * Ensures the file exists in Drive, is not trashed, is a video, and does not exceed maxBytes.
     */
    async verifyUploadedVideoFile(fileId: string, maxBytes: number): Promise<void> {
        await this.ensureValidToken();

        const meta = await this.drive.files.get({
            fileId,
            fields: "id, mimeType, size, trashed",
        });

        const data = meta.data;

        if (data.trashed) {
            throw new NotFoundError("File", fileId);
        }

        const mime = data.mimeType ?? "";

        if (!mime.startsWith("video/")) {
            throw new ValidationError(
                `driveFileId does not reference a video file (mime: ${mime || "unknown"})`
            );
        }

        const size = data.size != null ? Number.parseInt(String(data.size), 10) : 0;

        if (Number.isFinite(size) && size > maxBytes) {
            throw new ValidationError(
                `Video file exceeds maximum allowed size of ${maxBytes} bytes`
            );
        }
    }

    /**
     * URL corta de una miniatura generada por Drive (suele caducar; pedir de nuevo al listar).
     */
    async getThumbnailLink(fileId: string): Promise<string | null> {
        try {
            await this.ensureValidToken();

            const meta = await this.drive.files.get({
                fileId,
                fields: "id, thumbnailLink, trashed",
            });

            if (meta.data.trashed) {
                return null;
            }

            return meta.data.thumbnailLink ?? null;
        } catch (error: any) {
            if (error?.code === 404 || error?.response?.status === 404) {
                return null;
            }

            throw error;
        }
    }

    /**
     * Name and MIME as stored in Drive (name usually includes extension, e.g. ".docx").
     */
    async getFileMetadata(fileId: string): Promise<{ name: string; mimeType: string } | null> {
        try {
            await this.ensureValidToken();

            const meta = await this.drive.files.get({
                fileId,
                fields: "name, mimeType, trashed",
            });

            if (meta.data.trashed) {
                return null;
            }

            const rawName = meta.data.name?.trim();

            if (!rawName) {
                return null;
            }

            const name = sanitizeDriveFilenameForDownload(rawName);
            const mimeType = meta.data.mimeType?.trim() || "application/octet-stream";

            return { name, mimeType };
        } catch (error: any) {
            if (error?.code === 404 || error?.response?.status === 404) {
                return null;
            }

            throw error;
        }
    }

    async download(fileId: string): Promise<Buffer> {
        try {
            await this.ensureValidToken();

            const response = await this.drive.files.get(
                {
                    fileId: fileId,
                    alt: "media",
                },
                {
                    responseType: "arraybuffer",
                }
            );

            return Buffer.from(response.data as ArrayBuffer);
        } catch (error: any) {
            if (error?.code === 404 || error?.response?.status === 404) {
                throw new NotFoundError("File", fileId);
            }

            const errorMessage = error?.message || "Unknown error";

            this.logger.error(`Error downloading file from Google Drive: ${errorMessage}`);

            throw new ExternalServiceError(
                "Google Drive",
                `Failed to download file: ${errorMessage}`
            );
        }
    }

    async delete(fileId: string): Promise<void> {
        try {
            await this.ensureValidToken();

            await this.drive.files.delete({
                fileId: fileId,
            });
        } catch (error: any) {
            if (error?.code === 404 || error?.response?.status === 404) {
                throw new NotFoundError("File", fileId);
            }

            const errorMessage = error?.message || "Unknown error";

            this.logger.error(`Error deleting file from Google Drive: ${errorMessage}`);

            throw new ExternalServiceError(
                "Google Drive",
                `Failed to delete file: ${errorMessage}`
            );
        }
    }
}

export function sanitizeDriveFilenameForDownload(name: string): string {
    const cleaned = name
        .replace(/[<>:"/\\|?*"\x00-\x1f]/g, "_")
        .trim()
        .slice(0, 200);

    return cleaned.length > 0 ? cleaned : "attachment";
}
