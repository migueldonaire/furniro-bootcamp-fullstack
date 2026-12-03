import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  Min,
} from "class-validator";

export class CreateAdminProductDto {
  @IsString({ message: "Name must be a string" })
  @IsNotEmpty({ message: "Name cannot be empty" })
  name: string;

  @IsString({ message: "SKU must be a string" })
  @IsNotEmpty({ message: "SKU cannot be empty" })
  sku: string;

  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: "Base price must be a number with up to 2 decimal places" },
  )
  @IsPositive({ message: "Base price must be a positive number" })
  basePrice: number;

  @IsInt({ message: "Stock must be an integer" })
  @Min(0, { message: "Stock must be a non-negative integer" })
  stock: number;

  @IsUUID("4", { message: "Category ID must be a valid UUID" })
  categoryId: string;

  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: "Tax rate must be a number with up to 2 decimal places" },
  )
  @Min(0, { message: "Tax rate must be a non-negative number" })
  @Max(100, { message: "Tax rate cannot exceed 100%" })
  taxRate?: number;
}
