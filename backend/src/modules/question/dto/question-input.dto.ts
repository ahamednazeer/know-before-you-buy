import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min
} from "class-validator";

export class QuestionInputDto {
  @IsString()
  category!: string;

  @IsInt()
  @Min(1000)
  budgetMin!: number;

  @IsInt()
  @Min(1000)
  budgetMax!: number;

  @IsString()
  usage!: string;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  preferredBrands?: string[];

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  preferredFeatures?: string[];

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  maxResults?: number;

  @IsOptional()
  @IsBoolean()
  forceRefresh?: boolean;
}
