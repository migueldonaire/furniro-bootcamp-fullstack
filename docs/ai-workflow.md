# Furniro: cómo trabajamos con la IA

> **Desde el 1 de diciembre** trabajamos así. Sustituye a la forma anterior de usar la IA (apartado 9 de [`how-we-work.md`](how-we-work.md)).

Ya sabéis programar: lleváis una semana haciéndolo a mano. Ahora vais a trabajar como en una empresa: **la IA escribe el código y vosotros lo dirigís, lo revisáis y respondéis de él.**

Programar ya no es teclear. Es saber **qué** hay que hacer, **pedirlo bien** y **detectar cuándo está mal**.

---

## El flujo de una tarjeta

| Paso | Quién | Qué se hace |
|---|---|---|
| 1. Tarjeta | Pareja | Leéis la tarjeta de Jira y sus escenarios. Rama `feature/FUR-n`, tarjeta **En curso**. |
| 2. Plan | IA + pareja | En *plan mode*, pegáis la tarjeta a Claude. Propone un plan. Lo leéis y lo corregís hasta **entenderlo entero**. Si os parece complejo, pedid uno más simple. |
| 3. Tests | IA + pareja | Claude escribe un test por escenario y, si la tarjeta tiene pantalla, un test end-to-end (`e2e/`) del escenario principal. Comprobáis que **entendéis cada test** y que dice lo mismo que su escenario. |
| 4. Código | IA | Pasáis a *auto mode* y Claude programa hasta que los tests pasan. |
| 5. Revisión | Pareja | Leéis el diff entero, ejecutáis los tests y probáis la pantalla. Si algo no os gusta, se lo pedís. |
| 6. PR | Pareja | Commit, push y PR con la plantilla, contando qué habéis cambiado del plan o del código de la IA. |
| 7. Defensa | Pareja | Os revisa otra pareja (y el revisor de Claude). Os puede preguntar por cualquier línea, por el plan o por los tests. **Si no sabéis explicarlo, la PR no se aprueba.** |

---

## Lo más importante: entender el plan y los tests

No pasáis a *auto mode* hasta que **los dos** entendéis el plan. Si algo no lo entendéis, no es culpa vuestra: es que el plan es demasiado complicado. Pedidle a Claude:

- "Explícame el paso 3 con palabras sencillas."
- "Hazlo más simple, con lo que hemos visto en clase."
- "¿Qué comprueba este test? ¿Qué pasa si lo quito?"

Repetid hasta que lo entendáis.

---

## Los modos de Claude Code

Se cambia con `Shift + Tab`:

- **Plan mode**: Claude lee, explica y propone, pero **no toca ficheros**. Aquí empieza siempre.
- **Auto mode**: Claude escribe y ejecuta comandos sin pediros permiso cada vez. Solo con el plan aprobado.

Si no os aparece *auto mode*, usad **accept edits** (aceptar ediciones): hace lo mismo, pero os pregunta antes de ejecutar comandos.

---

## Cómo revisar lo que hace la IA

Antes de hacer commit, la pareja responde a estas preguntas:

- [ ] ¿Cada escenario de la tarjeta tiene su test? ¿Pasan todos?
- [ ] ¿Ha tocado solo ficheros de la tarjeta?
- [ ] ¿Valida los datos que llegan? ¿Los errores dan el código HTTP correcto?
- [ ] ¿Las rutas privadas tienen guard? ¿Las de admin exigen rol `ADMIN`?
- [ ] ¿He probado la pantalla a mano y funciona?
- [ ] ¿Sé explicar **cada línea** del diff?

Si una línea no la entendéis, preguntadle a Claude: "explícame esta línea con palabras sencillas".

---

## Lo que sigue igual

- Trabajáis en **pareja** y una tarjeta en curso por pareja.
- PRs pequeñas (menos de 1000 líneas sin contar tests) y `ci-ok` en verde.
- No se instalan librerías ni se toca configuración sin preguntar al profesor.
- El commit y la PR los hacéis vosotros. **Lo que firmáis es vuestro**, lo haya escrito quien lo haya escrito.

---

## Si algo va mal

- **El plan no os convence**: decídselo a Claude y que lo rehaga. No paséis a *auto mode* con dudas.
- **La IA da vueltas sin arreglarlo**: paradla (`Esc`), volved a *plan mode* y pedidle que explique qué falla.
- **Os habéis perdido**: volved a *plan mode* sin *auto mode*, id paso a paso, y si en 30 minutos no avanzáis, avisad al profesor.
