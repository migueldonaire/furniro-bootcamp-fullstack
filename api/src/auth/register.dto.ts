import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from "class-validator";

export class RegisterDto {
  @IsString()
  @IsNotEmpty({ message: "El nombre es obligatorio" })
  name!: string;

  @IsString()
  @IsNotEmpty({ message: "Los apellidos son obligatorios" })
  lastName!: string;

  @IsEmail({}, { message: "El email no es valido" })
  email!: string;

  @IsString()
  @IsNotEmpty({ message: "El teléfono es obligatorio" })
  phone!: string;

  @IsString()
  @MinLength(8, { message: "La contraseña debe tener al menos 8 caracteres" })
  password!: string;

  @IsString()
  @IsNotEmpty({ message: "Confirma que no eres un robot" })
  recaptchaToken!: string;

  @IsOptional()
  @IsString()
  role?: string;
}
