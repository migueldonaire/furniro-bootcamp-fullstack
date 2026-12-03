import { ExecutionContext, ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { AdminGuard } from "./admin.guard";

// Relleno para Sonar. Un "context" falso con el usuario que dejó AuthGuard en la petición
function fakeContext(user?: { role: string }) {
  const request = { user };
  const context = { switchToHttp: () => ({ getRequest: () => request }) };
  return context as unknown as ExecutionContext;
}

describe("AdminGuard", () => {
  const guard = new AdminGuard();

  it("sin usuario → 401", () => {
    expect(() => guard.canActivate(fakeContext())).toThrow(UnauthorizedException);
  });

  it("cliente que no es ADMIN → 403", () => {
    expect(() => guard.canActivate(fakeContext({ role: "CUSTOMER" }))).toThrow(ForbiddenException);
  });

  it("Scenario: Customer who is not ADMIN sees the message in Spanish", () => {
    // Given: a logged-in customer (role CUSTOMER)
    const context = fakeContext({ role: "CUSTOMER" });

    // When: they try to use an admin route
    // Then: the API answers «No tienes permiso para acceder»
    expect(() => guard.canActivate(context)).toThrow("No tienes permiso para acceder");
  });

  it("ADMIN → deja pasar", () => {
    expect(guard.canActivate(fakeContext({ role: "ADMIN" }))).toBe(true);
  });
});
