import { IsEmail } from "class-validator";

export class ResendVerificationDto {
  @IsEmail({}, { message: "El email no es válido" })
  email!: string;
}
