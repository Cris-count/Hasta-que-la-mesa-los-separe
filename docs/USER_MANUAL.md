# Manual de uso

Para arrancar la aplicación, ver `RUNBOOK.md`. Con la API y Angular encendidos, abre **http://localhost:4200**.

## Mapa de la aplicación

El menú **«Programa»** de la cabecera organiza la velada en actos.

| Ruta | Pantalla | Para qué |
|---|---|---|
| `/` | Portada | Presentación de la boda de Valentina y Sebastián |
| `/historia` | Historia del problema | El enunciado contado como historia |
| `/familia` | La familia imposible | Galería de los invitados con búsqueda, filtros y expedientes |
| `/relaciones` | Mapa de relaciones | Grafo de parentescos, uniones y conflictos (normales y graves) |
| `/aprende` | El algoritmo al rescate | Laboratorio de backtracking en 5 niveles |
| `/simulador` | Panel del simulador | Editar invitados y restricciones y llamar al motor Java |
| `/visualizador` | Visualizador del algoritmo | Traza paso a paso de la última búsqueda real |
| `/resultados` | ¡Que vivan los novios! | Resultado vigente y comparación antes/después |
| `/salon` | El salón | La distribución en un salón isométrico |
| `/detras-del-algoritmo` | Detrás del algoritmo | Explicación académica completa (17 secciones) |
| `/sistema-de-diseno` | Sistema de diseño | Referencia de colores, tipografía y componentes |

## Flujo principal: «el profesor inventa una persona»

1. **Calcular la boda inicial.**
   - Entra en **`/simulador`** y comprueba que el panel «Motor de backtracking» diga «Conectado a la API Java».
   - Si dice «Motor Java no disponible», enciende la API. La aplicación **no** calcula nada en el navegador.
   - Pulsa **«Calcular distribución inicial»**. El panel muestra el estado, las métricas exactas de Java y la validación
     independiente.
2. **Inventar una persona.**
   - Pulsa **«Agregar invitado»**. Se abre el formulario «Tenemos un pequeño problema...».
   - Rellena nombre, apodo, parentesco, familia, historia, edad y apariencia (tono de piel, cabello, vestuario, colores,
     expresión).
   - Si es menor de edad, debe tener un adulto responsable.
3. **Asignarle conflictos en el mismo formulario.**
   - **«Agregar conflicto»**: elige a la persona y la gravedad. Un conflicto *grave* impide además las mesas vecinas.
   - **«Agregar unión»**: con quién debe compartir mesa.
   - **«Agregar regla»**: evitar o preferir una zona.
4. **Agregar a la boda.** Pulsa **«Agregar a la boda»**. Si una regla contradice otra, por ejemplo una unión con alguien
   en conflicto, aparece un aviso de «Contradicción».
5. **Reorganizar.**
   - Pulsa **«Reorganizar con mínimos cambios»**.
   - El motor primero mira si la persona cabe **sin mover a nadie** (bloque «Primer intento: ubicar a los nuevos sin
     mover a nadie», con el motivo de cada mesa). Si no cabe, busca la
     distribución con **menos movimientos** y dice si ese mínimo quedó demostrado.
6. **Ver el resultado.**
   - En **`/resultados`**: quién permanece, quién cambia y quién es nuevo.
   - En **`/salon`**: pulsa **«Sentar según el motor»** y solo caminan quienes cambian de mesa.
   - En el **modo Educativo** del simulador, o en **`/visualizador`**: cada paso real del algoritmo.

**Sorpresas del enunciado.** «Llega Cristina», «Llega Estefanía» y «Llega Vanessa» abren el formulario ya relleno con
sus restricciones.

## Panel del simulador

- **Modo de trabajo:**
  - *Simulación* muestra resultados y cambios;
  - *Educativo* añade la traza paso a paso.
- **Invitados.** Lista con buscador, mesa actual, **Editar** y **Retirar** (el segundo clic confirma). Los ids nunca se
  reutilizan.
- **Restricciones.** Pestañas **Conflictos**, **Uniones**, **Ubicación** y **Mesas**.
  - Las relaciones son simétricas: no se pueden duplicar ni crear con uno mismo.
  - Los avisos de coherencia (contradicciones, capacidad insuficiente) se muestran arriba.
- **Mesas.**
  - Cambiar la capacidad y marcar o desmarcar mesas vecinas.
  - **«Agregar mesa»** (capacidad y zona) hasta 12 mesas.
  - **«Quitar mesa»** pide confirmación.
  - Tras cambiar las mesas, hay que volver a ejecutar el motor.
- **Motor de backtracking.**
  - Estrategia *Optimizada* o *Básica*. La básica es la versión de pizarra: no atiende tiempo ni cancelación.
  - Límites de tiempo, nodos y eventos guardados.
  - «Comprobar» la conexión.
  - **«Cancelar búsqueda»** mientras el motor trabaja.
- **Volver al caso inicial.** Borra los cambios guardados en este navegador (pide confirmación).

## Cómo leer los resultados

| Mensaje en pantalla | Significa |
|---|---|
| Primera solución válida encontrada | Distribución válida; no se buscó ninguna mejor |
| Solución óptima demostrada | Válida y con el mínimo de movimientos **demostrado** |
| Mejor solución hasta el límite (optimalidad no demostrada) | Válida, pero un límite impidió demostrar que es la mínima |
| Ni el algoritmo pudo con esta familia: no existe distribución válida | **Demostrado**: por análisis previo («Demostrado sin buscar») o recorriendo todo el árbol podado |
| Se alcanzó el límite sin encontrar solución (no significa que no exista) | Sube los límites y vuelve a intentarlo |
| Búsqueda cancelada | Pulsaste «Cancelar búsqueda»; no se muestra ninguna solución parcial |
| Los datos enviados no son válidos / Error interno del motor | Revisa los hallazgos que acompañan al mensaje |
| Los datos cambiaron: la distribución está desactualizada | Hay que volver a ejecutar el motor |

## El salón

- **Cámara.** Ctrl + rueda o los botones +/− para el zoom; arrastrar para desplazar; «Ajustar» para ver todo.
- **Selección.** Clic en una mesa o en un invitado para ver sus datos y conflictos.
- **Motor Java.** «Sentar según el motor» y «Reproducir la traza real».
- **Demostraciones (no usan el motor).**
  - «Llega Cristina (escena)»;
  - «Demostración de movimiento»;
  - «Secuencia de estados»;
  - «Distribución ilustrativa» / «Vaciar el salón»;
  - «Ver vecindad y zonas»;
  - «Restaurar escena».

  Están rotuladas y no cambian la distribución confirmada.

## Laboratorio `/aprende`

Cinco niveles:
1. recursividad;
2. árbol completo;
3. poda;
4. retroceso con prueba de escritorio de 41 pasos;
5. invitado inesperado y reorganización.

Cada nivel tiene código Java resaltado, `sol[]`, `ocupacion[]`, pila de llamadas y árbol. Son guiones verificados con
fines didácticos; el motor real es Java.

## Accesibilidad

- Todo se puede usar con teclado.
- Los estados se indican con icono y texto, no solo con color.
- Se respeta «reducir movimiento» del sistema operativo.
- Las demostraciones están rotuladas.
