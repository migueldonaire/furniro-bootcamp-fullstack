import { PartialType } from "@nestjs/swagger";
import { CreateAdminProductDto } from "./create-admin-product.dto";

// The same fields and validations as create, but all optional (PATCH only sends what changes)
export class UpdateAdminProductDto extends PartialType(CreateAdminProductDto) {}
