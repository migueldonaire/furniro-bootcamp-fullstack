# Tests end-to-end (e2e)

Playwright abre un navegador de verdad, hace clic en la tienda y en el backoffice y comprueba lo que se ve. Todo contra la API y la base de datos del seed.

Cada test es un escenario de una tarjeta de Jira, con `// Dado`, `// Cuando`, `// Entonces`.

## Cómo se ejecutan

```bash
docker compose up -d           # en la raíz: la base de datos con el seed
cd e2e
npm install
npx playwright install chromium   # solo la primera vez: descarga el navegador
npm test                       # arranca la API, la tienda y el backoffice y pasa los tests
npm run test:ui                # lo mismo, viendo el navegador paso a paso
```

Si ya tienes la API o las webs arrancadas, Playwright usa las tuyas.

## Lo que hay que saber

- `tests/shop/` son los tests de la tienda y `tests/backoffice/` los del backoffice.
- Importa `test` y `expect` de `tests/fixtures.ts`, no de `@playwright/test`.
- `test.fixme(...)`: el escenario aún no está hecho en `main` (el comentario dice qué tarjeta falta). Cuando hagáis esa tarjeta, cambiadlo a `test(...)`.
- Los tests usan los datos del seed. Si vuestra base de datos ha cambiado mucho, empezad de cero: `docker compose down -v && docker compose up -d`.
- En el CI se ejecutan en cada PR (job `e2e`). De momento no bloquean.

Documentación: https://playwright.dev/docs/writing-tests
