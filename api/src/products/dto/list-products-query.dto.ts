import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsUUID, Min } from "class-validator";

export class ListProductsQueryDto {
  @IsOptional()
  @IsIn(["price_asc", "price_desc"])
  sort?: "price_asc" | "price_desc";

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @IsUUID()
  categoryId?: string;
}
