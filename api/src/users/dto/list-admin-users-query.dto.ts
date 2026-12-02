import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";
import { type UserStatus } from "../admin-user";

export class ListAdminUsersQueryDto {
  @IsOptional()
  @IsIn(["PENDING", "ACTIVE", "INACTIVE"])
  status?: UserStatus;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
