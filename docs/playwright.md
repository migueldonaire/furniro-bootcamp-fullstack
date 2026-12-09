# Tests end-to-end con Playwright

## ¿Qué es Playwright?

Es una herramienta que **abre un navegador de verdad** y hace lo mismo que haría una persona: entra en la web, escribe en los campos, pulsa botones y comprueba lo que sale en pantalla.

```ts
test("Credenciales incorrectas", async ({ page }) => {
  await page.goto("/login");                                 // abre la página
  await page.getByLabel("Email").fill("luis@furniro.com");   // escribe
  await page.getByLabel("Contraseña", { exact: true }).fill("otra");
  await page.getByRole("button", { name: "Entrar" }).click(); // pulsa
  await expect(page.getByRole("alert")).toHaveText("Credenciales no válidas"); // comprueba
});
```

## ¿Qué es un test end-to-end (e2e)?

Un test que prueba la aplicación **de punta a punta**: web + API + base de datos, todo junto y arrancado.

| Test | Qué prueba | Ejemplo |
|---|---|---|
| Unitario | Una pieza suelta | ¿El reducer suma bien el carrito? |
| End-to-end | Todo junto, como un usuario | ¿Ana entra, rellena la dirección y le sale «Dirección guardada»? |

## ¿Por qué se usa tanto ahora con la IA?

- **La IA escribe mucho código muy rápido.** Hace falta algo que compruebe rápido que la aplicación sigue funcionando.
- **Los escenarios de la tarjeta se convierten casi tal cual en tests.** El *Dado / Cuando / Entonces* pasa a ser `goto`, `fill`, `click` y `expect`. Es fácil comprobar que el test dice lo mismo que la tarjeta.
- **Detecta lo que los unitarios no ven:** una pieza puede funcionar sola y romperse al unirla con las demás.
- **La IA también lo usa para revisar su propio trabajo:** abre el navegador, prueba la pantalla y ve si funciona.

Ejemplo real de hoy: al juntar en `main` la paginación del catálogo (FUR-112), los tests e2e fallaron porque la «Silla Nora» ya no salía en la primera página. **El test avisó antes que ninguna persona.**

## Qué hace la PR #68 (FUR-135)

- **Carpeta nueva `e2e/`** en la raíz. Con `npm test`, Playwright arranca la API, la tienda y el backoffice y pasa los tests contra los datos del seed.
- **Un test por escenario** de las tarjetas ya hechas: login, catálogo, carrito vacío, dirección de entrega y detalle de pedido (17 tests).
- **`test.fixme`**: son escenarios que aún no funcionan (por ejemplo, añadir al carrito necesita FUR-35). No se ejecutan. Cuando hagáis esa tarjeta, cambiáis `test.fixme` por `test`.
- **Job `e2e` en el CI**: se ejecuta en cada PR y **bloquea**: está dentro de `ci-ok`, así que una PR con un test e2e en rojo no se puede fusionar.
- **En `CLAUDE.md`**: en cada tarjeta con pantalla, Claude escribe también el test e2e del escenario principal.

## Algo especial

- **El límite de 5 inicios de sesión por minuto.** Los tests inician sesión muchas veces, así que cada test se hace pasar por un ordenador distinto (cabecera `X-Forwarded-For` en `tests/fixtures.ts`). Esto solo funciona en local; en Render no se puede engañar así.
- **Los tests dependen del seed.** Si vuestra base de datos ha cambiado mucho, empezad de cero: `docker compose down -v && docker compose up -d`.

## Cómo ejecutarlo

```bash
docker compose up -d        # en la raíz
cd e2e
npm install
npm run install:browser     # solo la primera vez
npm test                    # o npm run test:ui para verlo en el navegador
```

Documentación: https://playwright.dev/docs/intro
