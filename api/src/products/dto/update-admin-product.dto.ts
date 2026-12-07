import { PartialType } from "@nestjs/swagger";
import { IsIn, IsOptional } from "class-validator";
import { CreateAdminProductDto } from "./create-admin-product.dto";
import type { ProductStatus } from "../admin-products.service";

// The same fields and validations as create, but all optional (PATCH only sends what changes)
export class UpdateAdminProductDto extends PartialType(CreateAdminProductDto) {
  // To reactivate a product: { status: "ACTIVE" } (to deactivate there is DELETE /:id)
  @IsOptional()
  @IsIn(["ACTIVE", "INACTIVE"], { message: "Status must be ACTIVE or INACTIVE" })
  status?: ProductStatus;
}
