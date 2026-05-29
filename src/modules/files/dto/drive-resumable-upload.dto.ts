import {
    IsEnum,
    IsInt,
    IsOptional,
    IsString,
    MaxLength,
    Min,
    MinLength,
} from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { FileCategory } from "../enums/file-category.enum";

export class CreateDriveResumableSessionDTO {
    @ApiProperty({ example: "clip.mp4" })
    @IsString()
    @MinLength(1)
    @MaxLength(500)
    filename: string;

    @ApiProperty({ example: "video/mp4" })
    @IsString()
    @MinLength(3)
    @MaxLength(200)
    mimeType: string;

    @ApiProperty({
        enum: FileCategory,
        example: FileCategory.VIDEOS,
        description:
            "Same category as API multipart upload (subfolder under Files/ or Imagenes/ depending on type).",
    })
    @IsEnum(FileCategory)
    category: FileCategory;

    @ApiProperty({
        required: false,
        description:
            "Size in bytes (recommended; validated against MAX_FILE_SIZE_BYTES / MAX_VIDEO_FILE_SIZE_BYTES).",
    })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    contentLength?: number;
}

export class CreateDriveResumableSessionResponseDTO {
    @ApiProperty({
        description:
            "Google resumable session URL: the client must PUT the full binary body (no Authorization header on that request).",
    })
    uploadUrl: string;
}

/** Swagger-only shape for multipart `resumable-upload` (validated: `file` via Multer, `category` via `DriveResumableUploadFormDTO`). */
export class DriveResumableUploadMultipartApiDTO {
    @ApiProperty({ type: "string", format: "binary" })
    file: any;

    @ApiProperty({
        enum: FileCategory,
        example: FileCategory.VIDEOS,
        description: "Same as other Drive uploads (e.g. Videos, YouthEducation).",
    })
    category: FileCategory;
}

export class DriveResumableUploadResponseDTO {
    @ApiProperty({
        description: "Google Drive file id; send as `driveFileId` on video or youth VIDEO_FILE.",
    })
    id: string;
}
