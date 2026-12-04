# Catálogo de personajes

Fuente de datos: `src/app/data/guests/guests.data.ts` (40 invitados + novios). Todos son ficticios.

## Representación actual
Retratos SVG procedurales (`hq-character`), coherentes en estilo: cabeza grande, sombreado radial suave, contorno fino, vestuario de gala. Poses: `busto` (retrato/avatar) y `cuerpo` (cuerpo completo). Expresiones: tranquilidad, felicidad, enojo, celos, sorpresa, preocupación.

Cada invitado define `appearance`: edad (niño/joven/adulto/mayor), tono de piel (1–4), peinado (corto, lado, calvo, rizado, largo, bob, moño, coleta, ondas), color de cabello (chocolate, borgoña, dorado, canas), vestuario (traje, smoking, vestido, novia), color de vestuario y accesorios (gafas, bigote, barba, perlas, pendientes, flor, pajarita, corbata, velo).

### Rasgos faciales (Fase 03.1)
Para que no haya «la misma cara con otros colores», cada personaje define `appearance.features`: forma de cabeza (6), nariz (5), ojos (forma), separación de ojos (juntos, normales, separados), grosor de cejas, ancho de boca y marca (pecas, lunar, ojeras o ninguna). Los niños llevan nariz de botón o respingada; los mayores, ojeras. La prueba `appearance-diversity.spec.ts` exige que **cualquier par** de los 43 personajes (40 invitados y 3 sorpresas) difiera en al menos dos rasgos de forma.

## Familia de la novia
0 Roberto (papá) · 1 Patricia (mamá) · 2 Marcela (madrastra) · 3 Fernando (padrastro) · 4 Camila (hermana) · 5 Nicolás (hermano) · 6 Teresa (abuela) · 7 Eduardo (abuelo) · 8 Mauricio (tío) · 9 Claudia (tía) · 10 Daniela (prima) · 11 Andrés (pareja de Daniela) · 12 Ricardo (tío abuelo) · 13 Lucía (prima) · 14 Sofía (sobrina, menor) · 30 Juliana · 31 Manuela · 33 Valeria · 35 Alejandra (primas) · 37 Viviana (tía)

## Familia del novio
15 Jorge (papá) · 16 Beatriz (mamá) · 17 Sandra (madrastra) · 18 Óscar (padrastro) · 19 Felipe (hermano) · 20 Mariana (hermana) · 21 Gloria (abuela) · 22 Alberto (abuelo) · 23 Verónica (tía) · 24 Esteban (tío) · 25 Santiago (primo) · 26 Isabella (prima) · 27 Martín (pareja de Isabella) · 28 Carolina (tía) · 29 Samuel (sobrino, menor) · 32 Salomé · 36 Daniel · 39 Gabriela (primos) · 38 Hernán (tío)

## Amigos y allegados
34 Catalina: amiga de la familia del novio y expareja de Sebastián. Conserva el id 34, pero **no** tiene parentesco con nadie de la boda (corrección de la Fase 03.1: antes figuraba como prima). En el mapa de relaciones aparece en la zona «externos», con borde discontinuo.

## Invitados sorpresa (escenarios demostrativos)
Cristina, Estefanía y Vanessa en `data/demonstration-scenarios/surprise-guests.data.ts`.

## Recursos gráficos pendientes
Por personaje: retrato definitivo, cuerpo completo, sprite isométrico, hoja de expresiones, avatar pequeño. Destino previsto: `public/characters/{portraits,sprites,expressions}/<id>.*`. La sustitución se hará dentro de `hq-character` (mismo contrato de entradas).


## Historias y expedientes (Fase 03)
Cada invitado tiene una breve historia en `data/guests/guest-stories.data.ts`. El expediente (`GuestDossier`) muestra retrato con selector de expresión, historia, conflictividad (En calma, Tensión, Drama, Explosivo según el número de conflictos), conflictos, uniones, ubicación especial y parentescos. La mesa asignada queda «Sin asignar» hasta que el motor Java entregue `sol[]`.


## Uso en el laboratorio (Fase 04)
Los escenarios educativos reutilizan a Roberto (0), Patricia (1), Marcela (2), Fernando (3), Juliana (30), Alejandra (35) y a Cristina (sorpresa, sin id). El panel de invitados muestra su `pos` en la búsqueda y su id estable.
