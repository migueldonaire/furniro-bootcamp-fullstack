# Furniro: cómo trabajamos con la IA

Ya sabéis programar: lleváis una semana haciéndolo a mano. Ahora vais a trabajar como en una empresa: **la IA escribe el código y vosotros lo dirigís, lo revisáis y respondéis de él.**

Programar ya no es teclear. Es saber **qué** hay que hacer, **pedirlo bien** y **detectar cuándo está mal**.

---

## El flujo de una tarjeta

| Paso | Quién | Qué se hace |
|---|---|---|
| 1. Tarjeta | Pareja | Leéis la tarjeta de Jira y sus escenarios. Rama `feature/FUR-n`, tarjeta **En curso**. |
| 2. Plan | IA + pareja | En *plan mode*, pegáis la tarjeta a Claude. Propone un plan. Lo leéis y lo corregís hasta que os convenza. |
| 3. Tests | IA + pareja | Claude escribe un test por escenario. Comprobáis que cada test dice lo mismo que su escenario. |
| 4. Código | IA | Pasáis a *auto mode* y Claude programa hasta que los tests pasan. |
| 5. Revisión | Pareja | Leéis el diff entero, ejecutáis los tests y probáis la pantalla. Si algo no os gusta, se lo pedís. |
| 6. PR | Pareja | Commit, push y PR con la plantilla. La revisa otra pareja, el revisor de Claude y el profesor. |
| 7. Defensa | Pareja | El profesor os pregunta por cualquier línea. **Si no sabéis explicarla, la PR no se aprueba.** |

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
