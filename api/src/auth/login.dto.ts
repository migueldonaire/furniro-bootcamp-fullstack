import { IsEmail, IsNotEmpty, IsString } from "class-validator";

export class LoginDto {
  @IsEmail({}, { message: "El email no es valido" })
  email!: string;

  @IsString()
  @IsNotEmpty({ message: "La contraseña es obligatoria" })
  password!: string;

  @IsString({ message: "Confirma que no eres un robot" })
  @IsNotEmpty({ message: "Confirma que no eres un robot" })
  captchaToken!: string;
}
