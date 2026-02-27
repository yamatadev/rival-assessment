import {
  IsString,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsBoolean,
  IsOptional,
  Allow,
  ValidateIf,
} from 'class-validator';

export class UpdateBlogDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(200)
  @IsOptional()
  title?: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @IsOptional()
  content?: string;

  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;

  // null = remove image, string = set image URL, undefined = leave unchanged
  @ValidateIf((o: UpdateBlogDto) => o.coverImageUrl !== null)
  @IsString()
  @IsOptional()
  @Allow()
  coverImageUrl?: string | null;
}
