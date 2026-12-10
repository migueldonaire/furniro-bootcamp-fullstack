import { IsNotEmpty, IsString } from "class-validator";

export class VerifyEmailDto {
  @IsString({ message: "El enlace no es válido" })
  @IsNotEmpty({ message: "El enlace no es válido" })
  token!: string;
}
