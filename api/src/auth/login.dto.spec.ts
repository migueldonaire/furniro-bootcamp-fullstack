import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { LoginDto } from "./login.dto";

// Builds the DTO like Nest does with the body of the request
function toLoginDto(body: Record<string, unknown>) {
  return plainToInstance(LoginDto, body);
}

async function errorMessages(body: Record<string, string>) {
  const dto = toLoginDto(body);
  const errors = await validate(dto);
  return errors.flatMap((error) => Object.values(error.constraints ?? {}));
}

describe("LoginDto", () => {
  it("Escenario: Saltarse la web y llamar a la API sin captchaToken", async () => {
    // Dado: un login sin captchaToken
    const body = { email: "ana@mail.com", password: "Secreta123" };

    // Cuando: la API lo valida
    const messages = await errorMessages(body);

    // Entonces: lo rechaza con «Confirma que no eres un robot»
    expect(messages).toContain("Confirma que no eres un robot");
  });

  it("acepta un login con captchaToken", async () => {
    // Dado: un login completo
    const body = { email: "ana@mail.com", password: "Secreta123", captchaToken: "token" };

    // Cuando: la API lo valida
    const messages = await errorMessages(body);

    // Entonces: no hay errores
    expect(messages).toEqual([]);
  });

  // FUR-120 tests (lost when solving the conflicts with main)
  it("Scenario: Email with spaces", async () => {
    // Given: an email with spaces around it
    const body = { email: " ana@mail.com ", password: "any", captchaToken: "token" };

    // When: the body becomes a LoginDto
    const dto = toLoginDto(body);

    // Then: the spaces are gone and there are no errors
    expect(dto.email).toBe("ana@mail.com");
    expect(await validate(dto)).toEqual([]);
  });

  it("Scenario: Invalid email shows the message with accent", async () => {
    // Given: a text that is not an email
    const dto = toLoginDto({ email: "not-an-email", password: "any", captchaToken: "token" });

    // When: it is validated
    const errors = await validate(dto);

    // Then: the message is «El email no es válido»
    expect(errors[0].constraints).toEqual({ isEmail: "El email no es válido" });
  });

  it("Scenario: Email that is not a text is left as it is (and fails)", async () => {
    // Given: an email that is a number
    const dto = toLoginDto({ email: 123, password: "any", captchaToken: "token" });

    // When: it is validated
    const errors = await validate(dto);

    // Then: it is not changed and it fails as an invalid email
    expect(dto.email).toBe(123);
    expect(errors.map((error) => error.property)).toEqual(["email"]);
  });
});
