import { IsEnum } from "@nestjs/class-validator";
import { FileCategory } from "../enums/file-category.enum";

/** Multipart field `category` (string enum value) alongside binary `file`. */
export class DriveResumableUploadFormDTO {
    @IsEnum(FileCategory)
    category: FileCategory;
}
