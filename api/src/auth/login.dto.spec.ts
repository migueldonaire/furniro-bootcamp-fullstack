import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { LoginDto } from "./login.dto";

async function errorMessages(body: Record<string, string>) {
  const dto = plainToInstance(LoginDto, body);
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
});
