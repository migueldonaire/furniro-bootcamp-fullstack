import { Transform } from "class-transformer";
import { IsEmail, IsIn, IsOptional } from "class-validator";

export class ForgotPasswordDto {
  // Removes the spaces around the email, like in LoginDto
  @Transform(({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value))
  @IsEmail({}, { message: "El email no es válido" })
  email!: string;

  // Which web asks for the email: the link opens the shop or the backoffice
  @IsOptional()
  @IsIn(["shop", "backoffice"], { message: "La aplicación no es válida" })
  app?: string;
}
