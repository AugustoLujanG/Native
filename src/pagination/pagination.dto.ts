import { IsOptional, IsString } from "@nestjs/class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";

export class PaginationQueryDTO {
    @ApiProperty({ required: false, default: 1 })
    @IsOptional()
    @Transform(({ value }) => Number.parseInt(value) || 1)
    page?: number = 1;

    @ApiProperty({ required: false, default: 10 })
    @IsOptional()
    @Transform(({ value }) => Number.parseInt(value) || 10)
    limit?: number = 10;

    @ApiProperty({ required: false, example: "mail:asc" })
    @IsOptional()
    @IsString()
    sort?: string;
}
