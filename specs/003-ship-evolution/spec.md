# Feature Specification: Evolución de nave por niveles

**Feature Branch**: `003-ship-evolution`

**Created**: 2026-11-19

**Status**: Draft

**Input**: User description: "Implementar un sistema de evolución de nave de 3 niveles permanente hasta que el jugador pierda una vida. Usar la imagen ubicada en "assets/naves.jpeg" (que contiene las 3 naves alineadas horizontalmente de izquierda a derecha: Nivel 1, Nivel 2 y Nivel 3). Recortar (sprite sheet) y mostrar únicamente la nave correspondiente al nivel actual del jugador, eliminando el fondo negro/sólido de la imagen al renderizarla (o usando mezcla/procesamiento en canvas offscreen) para que se integre limpio sobre el fondo del espacio. Mecánicas requeridas: 1) El jugador inicia en Nivel 1 (disparo simple central). 2) Al destruir naves enemigas, existe una probabilidad de que suelten un ítem coleccionable (power-up) que cae verticalmente. 3) Al recoger el power-up, la nave evoluciona permanentemente al siguiente nivel hasta perder una vida: Nivel 2 cambia al segundo sprite de la imagen y dispara 2 proyectiles paralelos; Nivel 3 cambia al tercer sprite de la imagen y dispara 3 proyectiles simultáneos (central y dos laterales). Si ya está en Nivel 3, recoger otro power-up otorga puntos extra. 4) Cuando el jugador recibe daño y pierde una vida, su nave regresa inmediatamente al Nivel 1 (sprite 1 y disparo simple)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Evolución visual y patrón de disparo (Priority: P1)

El jugador empieza con la nave de Nivel 1 y un disparo central. Al recoger un
ítem de evolución, la nave cambia al siguiente sprite y su patrón de disparo
mejora de forma permanente: Nivel 2 dispara dos proyectiles paralelos y Nivel 3
dispara tres proyectiles simultáneos, uno central y dos laterales. La evolución
se conserva entre oleadas y solo se pierde al perder una vida.

**Why this priority**: Es el corazón de la funcionalidad: sin la progresión
visual y el cambio de disparo no existe el sistema de evolución.

**Independent Test**: Se puede validar iniciando una partida, recogiendo o
concediendo ítems de evolución y comprobando que el sprite y el número de
proyectiles cambian en el orden 1 → 2 → 3, que el nivel se conserva entre
oleadas y que en Nivel 3 los ítems adicionales solo suman puntos.

**Acceptance Scenarios**:

1. **Given** una partida nueva, **When** el jugador comienza a jugar, **Then** la
   nave muestra el sprite de Nivel 1 y cada disparo produce un único proyectil
   central.
2. **Given** una nave en Nivel 1, **When** recoge un ítem de evolución, **Then**
   pasa inmediatamente a Nivel 2, muestra el segundo sprite y cada disparo
   produce dos proyectiles paralelos.
3. **Given** una nave en Nivel 2, **When** recoge un ítem de evolución, **Then**
   pasa inmediatamente a Nivel 3, muestra el tercer sprite y cada disparo
   produce tres proyectiles simultáneos: uno central y dos laterales.
4. **Given** una nave en Nivel 3, **When** recoge otro ítem de evolución,
   **Then** permanece en Nivel 3 y recibe la bonificación de puntos definida.
5. **Given** una nave evolucionada, **When** cambia de oleada o pasa el tiempo,
   **Then** conserva su nivel y su patrón de disparo.
6. **Given** una nave en cualquier nivel, **When** se muestra en pantalla,
   **Then** solo se ve la nave correspondiente, sin el fondo sólido ni los haces
   decorativos de la imagen de origen.

---

### User Story 2 - Obtención del ítem de evolución (Priority: P2)

Al destruir naves enemigas, algunas sueltan un ítem de evolución que cae
verticalmente por el campo. El jugador lo recoge al tocarlo con la nave; si no lo
recoge, desaparece al salir por el borde inferior.

**Why this priority**: Conecta la destrucción de enemigos con la progresión y
convierte la evolución en una recompensa que el jugador debe buscar y recoger.

**Independent Test**: Se puede validar destruyendo enemigos hasta que aparezca un
ítem, comprobando su caída vertical, su recogida por contacto, el avance de un
solo nivel y su desaparición si cruza el borde inferior.

**Acceptance Scenarios**:

1. **Given** una partida en curso, **When** se destruye una nave enemiga,
   **Then** existe una probabilidad de que suelte un ítem de evolución.
2. **Given** un ítem de evolución en el campo, **When** cae sin ser recogido,
   **Then** desciende verticalmente y desaparece al cruzar el borde inferior sin
   afectar la partida.
3. **Given** un ítem de evolución en el campo, **When** la nave lo toca,
   **Then** el ítem se consume y la nave avanza exactamente un nivel.
4. **Given** una nave en Nivel 3, **When** recoge un ítem de evolución,
   **Then** el ítem se consume y se suman puntos extra sin superar el Nivel 3.
5. **Given** varios ítems de evolución en el campo, **When** el jugador los
   recoge en el mismo instante, **Then** cada uno se procesa una sola vez y el
   nivel nunca supera 3.

---

### User Story 3 - Reinicio de la evolución al perder una vida (Priority: P3)

Cuando el jugador recibe un impacto que le cuesta una vida, la nave vuelve
inmediatamente al Nivel 1: recupera el primer sprite y el disparo simple. Los
impactos absorbidos por el escudo o por la invulnerabilidad no reinician la
evolución.

**Why this priority**: Define la regla de permanencia y evita que la mejora se
convierta en una ventaja sin riesgo; además mantiene la coherencia con las vidas.

**Independent Test**: Se puede validar evolucionando la nave a Nivel 2 o 3,
provocando la pérdida de una vida y comprobando el regreso inmediato al Nivel 1;
después, repetir con escudo o invulnerabilidad activos y verificar que el nivel
no cambia.

**Acceptance Scenarios**:

1. **Given** una nave en Nivel 2 o 3, **When** pierde una vida por un impacto,
   **Then** vuelve inmediatamente al Nivel 1, muestra el primer sprite y dispara
   un solo proyectil central.
2. **Given** una nave evolucionada con escudo activo, **When** recibe un
   impacto, **Then** no pierde la vida y conserva su nivel de evolución.
3. **Given** una nave evolucionada con invulnerabilidad activa, **When** recibe
   un impacto, **Then** no pierde la vida y conserva su nivel de evolución.
4. **Given** una nave en Nivel 1, **When** pierde una vida, **Then** permanece en
   Nivel 1 y mantiene el disparo simple.
5. **Given** una partida nueva o una recarga de la página, **When** el jugador
   empieza a jugar, **Then** la nave comienza siempre en Nivel 1.

---

### Edge Cases

- Si un ítem de evolución se recoge en el mismo instante en que el jugador pierde
  una vida, la pérdida de vida tiene prioridad y la nave termina en Nivel 1.
- Si el jugador recoge varios ítems en el mismo paso, cada uno avanza como máximo
  un nivel; los que llegan con la nave ya en Nivel 3 solo otorgan puntos.
- Un ítem que cae fuera del campo no debe reaparecer ni bloquear la aparición de
  nuevos ítems.
- La evolución no se pierde al cambiar de oleada, al aparecer un jefe, al perder
  un efecto temporal ni al recoger escudos o vidas extra.
- La evolución no se conserva entre partidas ni tras recargar la página.
- La nave evolucionada debe mantener la misma caja de colisión, velocidad y
  controles que la nave de Nivel 1.
- La imagen de origen contiene tres naves y elementos decorativos; el recorte no
  debe incluir partes de la nave vecina, fondo sólido ni haces de la imagen.
- Si el jugador está en Nivel 3 y la puntuación alcanza el máximo permitido, la
  bonificación extra no debe romper el límite de puntuación existente.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El jugador MUST comenzar cada partida en Nivel 1, con el primer
  sprite y un disparo simple central.
- **FR-002**: El sistema MUST definir exactamente tres niveles de evolución, en
  el orden izquierda → derecha de la imagen proporcionada: Nivel 1, Nivel 2 y
  Nivel 3.
- **FR-003**: Al destruir una nave enemiga, el sistema MUST tener una
  probabilidad de generar un ítem de evolución coleccionable.
- **FR-004**: El ítem de evolución MUST caer verticalmente, MUST poder recogerse
  por contacto con la nave y MUST desaparecer al cruzar el borde inferior.
- **FR-005**: Recoger un ítem de evolución MUST avanzar exactamente un nivel,
  sin saltar niveles y sin superar el Nivel 3.
- **FR-006**: En Nivel 1, cada disparo MUST producir un único proyectil central.
- **FR-007**: En Nivel 2, cada disparo MUST producir dos proyectiles paralelos y
  el sprite MUST ser el segundo de la imagen.
- **FR-008**: En Nivel 3, cada disparo MUST producir tres proyectiles
  simultáneos: uno central y dos laterales, y el sprite MUST ser el tercero de la
  imagen.
- **FR-009**: El patrón de disparo MUST corresponder siempre al nivel actual y
  MUST respetar el límite existente de una salva activa por disparo.
- **FR-010**: El nivel de evolución MUST conservarse entre oleadas y durante
  toda la partida hasta que el jugador pierda una vida.
- **FR-011**: Cuando el jugador pierde una vida, la nave MUST volver
  inmediatamente al Nivel 1, con el primer sprite y un disparo simple central.
- **FR-012**: Los impactos absorbidos por el escudo o por la invulnerabilidad
  MUST NOT reiniciar la evolución, porque no implican pérdida de vida.
- **FR-013**: En Nivel 3, recoger un ítem de evolución adicional MUST otorgar una
  bonificación fija de puntos y MUST mantener el nivel en 3.
- **FR-014**: El ítem de evolución MUST ser visualmente distinguible de los
  demás objetos coleccionables.
- **FR-015**: El ítem de evolución MUST integrarse en el sistema de objetos
  coleccionables existente; el escudo y la vida extra MUST conservarse, mientras
  que el antiguo objeto de disparo doble temporal queda sustituido por la
  evolución permanente.
- **FR-016**: Todas las fuentes actuales de objetos coleccionables, incluida la
  recompensa del jefe, MUST usar el conjunto actualizado de objetos y MUST poder
  otorgar un ítem de evolución si la selección lo determina.
- **FR-017**: El sprite visible MUST corresponder al nivel actual y MUST
  obtenerse de la imagen local proporcionada; el fondo sólido, los haces
  decorativos y cualquier parte de las naves vecinas MUST quedar fuera del
  sprite final renderizado (recorte más máscaras de haces).
- **FR-018**: La nave evolucionada MUST mantener la misma caja de colisión,
  velocidad, controles y comportamiento de invulnerabilidad que la nave de
  Nivel 1.
- **FR-019**: La bonificación de puntos del Nivel 3 MUST sumarse a la puntuación
  normal y MUST reflejarse en el mejor puntaje y en la tabla de mejores puntajes
  existente.
- **FR-020**: El sistema MUST NOT añadir controles nuevos; el disparo MUST seguir
  usando la misma acción de disparo existente.
- **FR-021**: La evolución MUST NOT alterar el funcionamiento existente de
  oleadas, jefes, escudo, vidas extra, puntuación, récord, tabla de puntajes,
  sonido o pantallas de inicio y fin.
- **FR-022**: Si en el mismo instante coinciden la recogida de un ítem y una
  pérdida de vida, la pérdida de vida MUST prevalecer y la nave MUST terminar en
  Nivel 1.

### Key Entities *(include if feature involves data)*

- **Nivel de evolución**: Estado del jugador entre 1 y 3; determina el sprite
  visible y el patrón de disparo. Persiste durante la partida y se reinicia con
  cada vida perdida.
- **Ítem de evolución**: Objeto coleccionable que cae verticalmente; puede estar
  activo o consumido. Al recogerse avanza un nivel o, en Nivel 3, otorga puntos.
- **Nave del jugador**: Entidad controlada por el jugador; conserva posición,
  caja de colisión, velocidad y controles, y añade su nivel de evolución actual.
- **Partida**: Sesión de juego que contiene vidas, puntuación, oleada, nivel de
  evolución y estado de los objetos coleccionables.
- **Imagen de naves**: Recurso local con tres naves alineadas horizontalmente;
  es la fuente autorizada de los sprites de los tres niveles.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En el 100% de las partidas nuevas, el jugador comienza en Nivel 1
  con un único proyectil central por disparo.
- **SC-002**: En el 100% de las recogidas válidas, un ítem de evolución avanza
  exactamente un nivel y el sprite y el patrón de disparo cambian en el mismo
  instante.
- **SC-003**: Los Niveles 1, 2 y 3 producen exactamente 1, 2 y 3 proyectiles por
  disparo, respectivamente, con la disposición central/paralela/lateral descrita.
- **SC-004**: En el 100% de las pérdidas de vida, la nave vuelve al Nivel 1 de
  inmediato; los impactos bloqueados por escudo o invulnerabilidad producen 0
  reinicios de nivel.
- **SC-005**: El nivel de evolución se conserva durante al menos 10 oleadas
  consecutivas sin perder una vida, y se reinicia en cada partida nueva.
- **SC-006**: En Chrome y Firefox, los tres sprites se muestran sin rectángulo
  negro, fondo sólido, halo oscuro, haces decorativos ni partes de la nave
  vecina en el 100% de las comprobaciones visuales.
- **SC-007**: En Nivel 3, el 100% de los ítems de evolución adicionales otorgan
  la bonificación fija sin superar el nivel 3.
- **SC-008**: La funcionalidad existente de jefes, escudo, vida extra, puntuación,
  récord y tabla de mejores puntajes sigue funcionando sin regresiones
  observables.
- **SC-009**: La partida mantiene una experiencia fluida de 60 FPS con varios
  ítems y efectos activos, sin errores de consola ni peticiones de red. Se mide
  con `tests/performance/fps-harness.html` (ver `quickstart.md`).

## Assumptions

- La imagen `assets/naves.jpeg` es la fuente autorizada y contiene exactamente
  tres naves alineadas de izquierda a derecha: Nivel 1, Nivel 2 y Nivel 3.
- Los haces y el fondo negro forman parte de la composición de la imagen, no de
  la nave jugable; se excluyen del sprite final. El recorte debe conservar el
  aspecto y los detalles de cada nave sin arrastrar píxeles del fondo.
- El ítem de evolución sustituye al antiguo objeto temporal de disparo doble. El
  escudo y la vida extra se mantienen sin cambios. Esta decisión evita que la
  mejora temporal contradiga los patrones exactos de 1, 2 y 3 proyectiles.
- La probabilidad de aparición del ítem de evolución reutiliza la probabilidad
  actual de objetos coleccionables (15%), así como su velocidad de caída y su
  límite de objetos activos.
- La bonificación por recoger un ítem de evolución en Nivel 3 es de 250 puntos.
- La recompensa del jefe sigue entregando un objeto coleccionable del conjunto
  actualizado, por lo que puede otorgar evolución si la selección lo decide.
- Solo la pérdida real de una vida reinicia la evolución; el escudo, la
  invulnerabilidad y los cambios de oleada no la reinician.
- La evolución no se guarda entre sesiones: recargar la página o reiniciar la
  partida devuelve al Nivel 1.
- El tamaño visual de cada nave puede adaptarse para encajar en el espacio
  existente, pero la caja de colisión y la velocidad no cambian.
- No se añaden controles, imágenes, sonidos ni servicios externos; se reutilizan
  los recursos y la estética neón existentes.
- El alcance sigue limitado a escritorio con Chrome o Firefox, apertura directa
  de `index.html` y funcionamiento completamente offline.
