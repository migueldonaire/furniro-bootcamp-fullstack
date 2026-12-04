import { Transform } from "class-transformer";
import { IsEmail, IsNotEmpty, IsString } from "class-validator";

export class LoginDto {
  // Removes the spaces around the email (autocomplete or copy-paste can add them)
  @Transform(({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value))
  @IsEmail({}, { message: "El email no es válido" })
  email!: string;

  @IsString()
  @IsNotEmpty({ message: "La contraseña es obligatoria" })
  password!: string;

  @IsString({ message: "Confirma que no eres un robot" })
  @IsNotEmpty({ message: "Confirma que no eres un robot" })
  captchaToken!: string;
}
