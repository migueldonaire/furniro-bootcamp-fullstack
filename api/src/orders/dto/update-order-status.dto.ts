import { IsIn } from "class-validator";
import { type OrderStatus } from "../admin-order";

export class UpdateOrderStatusDto {
  @IsIn(["PENDING", "SHIPPED", "DELIVERED", "CANCELLED"])
  status!: OrderStatus;
}
