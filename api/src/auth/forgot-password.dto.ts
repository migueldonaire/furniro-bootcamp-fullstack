import { Transform } from "class-transformer";
import { IsEmail } from "class-validator";

export class ForgotPasswordDto {
  // Removes the spaces around the email, like in LoginDto
  @Transform(({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value))
  @IsEmail({}, { message: "El email no es válido" })
  email!: string;
}
