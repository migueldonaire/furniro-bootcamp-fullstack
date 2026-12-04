import { Transform, Type } from "class-transformer";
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
  @Transform(({ value }: { value: string | string[] }) => (Array.isArray(value) ? value : [value]))
  @IsUUID("all", { each: true })
  categoryId?: string[];
}
