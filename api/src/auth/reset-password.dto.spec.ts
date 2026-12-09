import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { ResetPasswordDto } from "./reset-password.dto";

describe("ResetPasswordDto", () => {
  it("Scenario: New password too short", async () => {
    // Given: Ana writes "1234567" as the new password
    const dto = plainToInstance(ResetPasswordDto, { token: "abc", password: "1234567" });

    // When: the API validates it
    const errors = await validate(dto);

    // Then: it says «La contraseña debe tener al menos 8 caracteres»
    expect(errors[0].constraints).toEqual({
      minLength: "La contraseña debe tener al menos 8 caracteres",
    });
  });

  it("accepts a password with 8 characters", async () => {
    // Given: a token and a password with 8 characters
    const dto = plainToInstance(ResetPasswordDto, { token: "abc", password: "12345678" });

    // When: the API validates it
    const errors = await validate(dto);

    // Then: there are no errors
    expect(errors).toEqual([]);
  });
});
