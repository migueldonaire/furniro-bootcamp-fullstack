import { IsIn } from "class-validator";

// The admin can only activate or deactivate: PENDING is set by the registration, not by hand
export class UpdateUserStatusDto {
  @IsIn(["ACTIVE", "INACTIVE"])
  status!: "ACTIVE" | "INACTIVE";
}
