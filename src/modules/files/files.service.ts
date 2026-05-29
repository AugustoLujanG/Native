import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import {
    DatabaseError,
    DomainError,
    ExternalServiceError,
    InvalidOperationError,
    NotFoundError,
    ValidationError,
} from "src/errors/domain.error";
import { QueryFailedError, Repository } from "typeorm";
import { FileEntity } from "./entities/file.entity";
import { getMaxStandardFileSizeBytes, getMaxVideoUploadSizeBytes } from "./file-upload-limits";
import { FileStorageStrategy } from "./interfaces/file-storage-strategy.interface";
import { DatabaseFileStorageStrategy } from "./strategies/database-file-storage.strategy";
import {
    GoogleDriveFileStorageStrategy,
    sanitizeDriveFilenameForDownload,
} from "./strategies/google-drive-file-storage.strategy";

@Injectable()
export class FilesService {
    private readonly maxStandardFileBytes = getMaxStandardFileSizeBytes();
    private readonly maxVideoFileBytes = getMaxVideoUploadSizeBytes();
    private readonly ALLOWED_MIME_TYPES = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "video/mp4",
        "video/webm",
        "video/ogg",
    ];

    constructor(
        private readonly fileStorageStrategy: FileStorageStrategy,
        @InjectRepository(FileEntity)
        private readonly fileRepository: Repository<FileEntity>
    ) {}

    async uploadFile(
        file: Buffer,
        filename: string,
        mimetype: string,
        category?: string
    ): Promise<string> {
        try {
            this.validateFile(file, mimetype);
            return await this.fileStorageStrategy.upload(file, filename, mimetype, category);
        } catch (error) {
            return this.handleError(error, "Error uploading file");
        }
    }

    async downloadFile(fileId: string): Promise<Buffer> {
        try {
            this.validateFileId(fileId);
            return await this.fileStorageStrategy.download(fileId);
        } catch (error) {
            return this.handleDownloadError(error, fileId);
        }
    }

    /**
     * Original filename (with extension when present) and MIME for Content-* headers.
     */
    async getFileMetadataForDownload(
        fileId: string
    ): Promise<{ name: string; mimeType: string } | null> {
        try {
            this.validateFileId(fileId);

            if (this.fileStorageStrategy instanceof GoogleDriveFileStorageStrategy) {
                return await this.fileStorageStrategy.getFileMetadata(fileId);
            }

            if (this.fileStorageStrategy instanceof DatabaseFileStorageStrategy) {
                const entity = await this.fileRepository.findOne({
                    where: { id: fileId },
                    select: { filename: true, mimetype: true },
                });

                if (!entity) {
                    return null;
                }

                return {
                    name: sanitizeDriveFilenameForDownload(entity.filename),
                    mimeType: entity.mimetype?.trim() || "application/octet-stream",
                };
            }

            return null;
        } catch (error) {
            if (error instanceof DomainError) {
                throw error;
            }

            return null;
        }
    }

    /** Google Drive preview URL, or null if unavailable / storage is not Drive. */
    async getDriveThumbnailLink(fileId: string): Promise<string | null> {
        try {
            this.validateFileId(fileId);

            if (!(this.fileStorageStrategy instanceof GoogleDriveFileStorageStrategy)) {
                return null;
            }

            return await this.fileStorageStrategy.getThumbnailLink(fileId);
        } catch (error) {
            if (error instanceof DomainError) {
                throw error;
            }

            return null;
        }
    }

    async deleteFile(fileId: string): Promise<void> {
        try {
            this.validateFileId(fileId);
            await this.fileStorageStrategy.delete(fileId);
        } catch (error) {
            return this.handleError(error, "Error deleting file");
        }
    }

    /**
     * Google Drive storage only. The client PUTs the file bytes to the returned URL.
     */
    async createResumableUploadSession(
        filename: string,
        mimetype: string,
        category: string | undefined,
        contentLength?: number
    ): Promise<{ uploadUrl: string }> {
        try {
            this.assertAllowedMimeType(mimetype);

            if (contentLength != null) {
                const maxBytes = mimetype.startsWith("video/")
                    ? this.maxVideoFileBytes
                    : this.maxStandardFileBytes;

                if (contentLength > maxBytes) {
                    throw new ValidationError(
                        `Declared content length exceeds maximum allowed size of ${maxBytes} bytes`
                    );
                }
            }

            if (!(this.fileStorageStrategy instanceof GoogleDriveFileStorageStrategy)) {
                throw new InvalidOperationError(
                    "Direct upload to Google Drive is not available (storage is not Google Drive)."
                );
            }

            const uploadUrl = await this.fileStorageStrategy.createResumableUploadSession(
                filename,
                mimetype,
                category,
                contentLength
            );

            return { uploadUrl };
        } catch (error) {
            return this.handleError(error, "Error creating resumable upload session");
        }
    }

    /**
     * Creates a resumable session and streams the file from disk to Google (avoids browser CORS).
     * Uses disk + streaming so large videos do not fill the container heap (OOM → 503 on ACA).
     */
    async completeDriveResumableUploadFromPath(
        absolutePath: string,
        filename: string,
        mimetype: string,
        category: string | undefined
    ): Promise<{ id: string }> {
        try {
            const st = await stat(absolutePath);
            this.validateFileConstraints(st.size, mimetype);

            if (!(this.fileStorageStrategy instanceof GoogleDriveFileStorageStrategy)) {
                throw new InvalidOperationError(
                    "Direct upload to Google Drive is not available (storage is not Google Drive)."
                );
            }

            const uploadUrl = await this.fileStorageStrategy.createResumableUploadSession(
                filename,
                mimetype,
                category,
                st.size
            );

            const stream = createReadStream(absolutePath);
            try {
                const putRes = await fetch(uploadUrl, {
                    method: "PUT",
                    headers: {
                        "Content-Type": mimetype,
                        "Content-Length": String(st.size),
                    },
                    duplex: "half",
                    body: stream,
                } as unknown as Parameters<typeof fetch>[1]);

                if (!putRes.ok) {
                    const text = await putRes.text();
                    throw new ExternalServiceError(
                        "Google Drive",
                        `Resumable PUT failed: ${putRes.status} ${text}`
                    );
                }

                const json = (await putRes.json()) as { id?: string };

                if (!json?.id) {
                    throw new ExternalServiceError(
                        "Google Drive",
                        "Resumable upload response did not include file id"
                    );
                }

                return { id: json.id };
            } finally {
                stream.destroy();
            }
        } catch (error) {
            return this.handleError(error, "Error completing Drive resumable upload");
        }
    }

    /** After uploading bytes to the resumable URL, validates the id before persisting on the video entity. */
    async verifyDriveVideoFile(fileId: string): Promise<void> {
        try {
            this.validateFileId(fileId);

            if (!(this.fileStorageStrategy instanceof GoogleDriveFileStorageStrategy)) {
                throw new InvalidOperationError(
                    "driveFileId is only supported when file storage is Google Drive."
                );
            }

            await this.fileStorageStrategy.verifyUploadedVideoFile(fileId, this.maxVideoFileBytes);
        } catch (error) {
            return this.handleError(error, "Error verifying Google Drive file");
        }
    }

    private assertAllowedMimeType(mimetype: string): void {
        if (!mimetype) {
            throw new ValidationError("File mimetype is required");
        }

        if (!this.ALLOWED_MIME_TYPES.includes(mimetype)) {
            throw new ValidationError(
                `File type ${mimetype} is not allowed. Allowed types: ${this.ALLOWED_MIME_TYPES.join(", ")}`
            );
        }
    }

    private validateFileConstraints(byteLength: number, mimetype: string): void {
        if (byteLength <= 0) {
            throw new ValidationError("File is required");
        }

        const maxBytes = mimetype.startsWith("video/")
            ? this.maxVideoFileBytes
            : this.maxStandardFileBytes;

        if (byteLength > maxBytes) {
            throw new ValidationError(
                `File size exceeds maximum allowed size of ${maxBytes} bytes`
            );
        }

        this.assertAllowedMimeType(mimetype);
    }

    private validateFile(file: Buffer, mimetype: string): void {
        if (!file || file.length === 0) {
            throw new ValidationError("File is required");
        }

        this.validateFileConstraints(file.length, mimetype);
    }

    private validateFileId(fileId: string): void {
        if (!fileId) {
            throw new ValidationError("File ID is required");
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

    private handleDownloadError(error: any, fileId: string): never {
        if (error instanceof QueryFailedError) {
            throw new DatabaseError(`Error downloading file: ${error.message}`);
        }

        if (error instanceof DomainError) {
            throw error;
        }

        if (error.message?.includes("not found")) {
            throw new NotFoundError("File", fileId);
        }

        throw new Error(error.message);
    }
}
