<!-- Generado desde la lección de ejercicio del módulo: no se edita a mano. -->

# Ejercicio FlowSync: observa la API y define su SLO

Consta de tres partes: instrumentar el backend (Parte A), definir un objetivo de nivel de servicio (Parte B) y escribir tres líneas sobre lo que has observado (Parte C).

> 📌 **Guarda cada prompt tal como lo envías, desde el primero.** Forman parte de la entrega: no sirve reconstruirlos de memoria al terminar. Lo que se revisa es cómo se lo pediste al agente, no una versión corregida después. El repositorio ya incluye `prompts.md` para guardarlos.

---

## 🔁 Cómo funciona este módulo

1. **Lo intentas tú.** Sobre el proyecto de abajo, con tu agente y un tiempo limitado. Entrega lo que consigas, aunque esté incompleto. No se puntúa por terminarlo: en el directo se revisan los problemas que encontraste.
2. **Lo ves resuelto en el directo.** El mentor instrumenta el mismo backend y define el mismo objetivo. Conviene mirar sin teclear: después tendrás tiempo para repetirlo.
3. **Lo replicas.** Recibirás por escrito los prompts del mentor para volver a tu entorno y repetir el proceso con calma.

> ⚠️ En el paso 3 no esperes resultados idénticos. La IA no es determinista: pueden cambiar los archivos modificados, la redacción del objetivo o la cantidad de trazas que aparecen. Además, la primera traza suele no llegar, y averiguar por qué forma parte del ejercicio. Lo importante es repetir el proceso, no obtener la misma salida.

---

## 🛠️ Deja el entorno listo

### 1. Comprueba lo que necesita tu máquina

- **Docker, en ejecución**: `docker ps`. Si aparece `Cannot connect to the Docker daemon`, está instalado y apagado, o no está instalado. Instalación: https://docs.docker.com/get-started/get-docker/
- **Node.js 24 o superior**: `node -v`. Con versiones anteriores la instalación avisa y el arranque puede fallar sin decir el motivo. https://nodejs.org
- **`make`**: `make --version`. En macOS: `xcode-select --install`; en Linux: `build-essential` o equivalente.
- **Una cuenta de GitHub**: la entrega es un pull request desde tu fork al repositorio del curso.

> 💻 En macOS y Linux, tal cual. En Windows, **dentro de WSL**: los atajos usan `cp`, `test` y `rm`, que en PowerShell no se comportan igual. Todo debe estar dentro de WSL (clon, Node, Docker y `make`), y el clon en `~/…`, no en `/mnt/c`.

> 📦 El destino de las trazas es el recolector de OpenTelemetry, con la imagen `otel/opentelemetry-collector-contrib:0.162.0` (unos 100 MB; medición del 20 de octubre de 2026: 103 MB en Mac ARM y 113 MB en Intel). Recibe trazas por el protocolo estándar y las escribe en sus propios registros con el exportador `debug`. Las consultarás con `docker compose logs`, no desde el navegador. Puedes descargarla antes: `docker pull otel/opentelemetry-collector-contrib:0.162.0`.

No necesitas instalar nada más. El analizador de seguridad se instalará más adelante, cuando repliques los prompts del mentor.

### 2. Haz un fork y clona el proyecto

No tienes permisos de escritura en el repositorio del curso, así que trabajas sobre tu fork.

1. Entra en https://github.com/LIDR-academy-temp/flowsync-ai4devs-202609-seniors-2 y pulsa **Fork**.
2. Clona **tu fork** y entra en la carpeta.
3. Añade el repositorio del curso como `upstream` y descarga la rama de partida:

```bash
git remote add upstream https://github.com/LIDR-academy-temp/flowsync-ai4devs-202609-seniors-2.git
git fetch upstream
git checkout -b s14/start upstream/s14/start
```

> 🚨 **La rama de partida se obtiene de `upstream`, no de tu fork.** El formulario de Fork trae marcada la casilla de copiar solo la rama por defecto, así que tu fork se lleva `main` y nada más. Un `git checkout s14/start` a secas falla con `did not match any file(s) known to git`, un error que no menciona el fork. Y aunque copies todas las ramas, un fork no incorpora las ramas publicadas después.

### 3. Instala y arranca el proyecto

No hay `package.json` en la raíz: los comandos de `npm` van dentro de `backend/` y `frontend/`, y el `Makefile` de la raíz ya lo hace por ti.

```bash
make setup   # solo la primera vez: instala dependencias, crea los .env, levanta las bases y migra
make db-up   # levanta las dos bases de datos y espera a que estén sanas
make start   # levanta backend y frontend a la vez; Ctrl-C para los dos
make help    # lista todos los atajos
```

`make start` mantiene ocupada esa terminal: abre otra para lo demás. **Debes arrancar la aplicación después de instrumentarla**, porque la instrumentación se carga al iniciar el servidor. Si ya estaba funcionando, detenla con Ctrl-C y ejecuta `make start` cuando el agente termine.

Comprueba que todo vive:

- **Backend**: http://localhost:3333 → `curl -s http://localhost:3333`
- **Frontend**: http://localhost:5173. Ábrelo y regístrate; después buscarás en las trazas el tráfico que generes.
- **Bases de datos**: puertos 54410 (desarrollo) y 54411 (pruebas). Se evita el 5432 para no chocar con un PostgreSQL local.

Antes de modificar nada, corre las pruebas del backend:

```bash
make test        # migra la base de pruebas y corre la suite entera del backend
make test-unit   # solo la unitaria
make test-e2e    # solo la funcional: peticiones reales contra la API
```

### 4. Lo que NO hay antes de empezar

⚠️ **Todavía no hay instrumentación.** El backend escribe registros con Pino, pero no exporta trazas, no propaga un identificador entre las operaciones de cada petición y no tiene destino configurado.

Abre `backend/bin/server.ts` antes de empezar: el arranque cambiará durante el ejercicio y conviene ver cómo estaba.

> ℹ️ El repositorio ya trae una imagen de la API (`backend/Dockerfile`, `make image`, `make image-run`) y un `ci.yml`, resultado del módulo anterior. **No los uses en este ejercicio**: dentro del contenedor, `localhost:4318` es el propio contenedor y las trazas no llegarían al recolector.

### 5. Crea tu rama

Trabaja en una rama propia, no en `s14/start`. Créala **antes del primer prompt**:

```bash
git checkout -b slo-<tus-iniciales>
```

🔀 El proyecto le prohíbe al agente commitear en las ramas `sN/*`, así que puede crear otra rama (`feat/…`) para guardar sus commits. No es un error. Usa `git branch` y `git log --oneline` para ver dónde están (`git status` saldrá limpio aunque haya cambios, porque ya están commiteados). Si los commits están en otra rama, tráelos a la tuya con `git merge <esa-rama>` antes de hacer push.

---

## 📋 La tarea

**Instrumenta el backend con OpenTelemetry, envía las trazas a un servicio que se ejecuta en tu máquina, comprueba que una petición tuya llega y define un objetivo de nivel de servicio para la API, con su ventana y su presupuesto de error.**

Es el mismo ejercicio que resolverá el mentor en el directo, sobre el mismo proyecto y con los mismos requisitos. Los prompts los escribes tú.

Trabajas sobre el backend (`backend/`) con el paquete oficial de AdonisJS, `@adonisjs/otel`, que se instala **desde `backend/` con `node ace add @adonisjs/otel`**, no con `npm install`. Las trazas van a un recolector local configurado con el exportador `debug`, como servicio adicional de `compose.yaml`.

También defines un SLO en `docs/slo/api.md`, exclusivamente para las rutas de `/api/v1/tasks`:

- **Indicador (SLI):** fracción de peticiones a esas rutas que responden con un código inferior a 500 **y** tardan menos de 500 milisegundos.
- **Objetivo:** al menos el 99 % de esas peticiones cumplen el indicador durante una ventana móvil de 28 días.
- **Presupuesto de error:** cuántas peticiones pueden incumplir el objetivo, suponiendo 20.000 peticiones en la ventana.

**No cambies las rutas ni los valores.** En el directo compararás tu resultado con el del mentor.

> ✋ **El ejercicio termina con el SLO escrito, los tres hallazgos y el pull request.** No pidas al agente que lea ni resuma los registros del recolector, no crees un subagente auditor ni modifiques la integración continua más allá de las tres variables indicadas. Eso se ve en el directo.

### 🅰️ Parte A: instrumenta el backend y comprueba las trazas

Abre tu agente en la raíz del proyecto y pídele que instrumente el backend con el paquete oficial y que añada a `compose.yaml` un servicio llamado **`observability`**, con la imagen `otel/opentelemetry-collector-contrib:0.162.0`. Debe publicar los puertos **4317 y 4318** y tener un archivo de configuración con un receptor `otlp` para ambos protocolos y un exportador `debug` con `verbosity: detailed` en la tubería de trazas.

Con `detailed`, cada tramo muestra su identificador de traza, nombre y horas de inicio y fin. El nivel predeterminado solo muestra un recuento. El nombre del servicio importa: `docker compose up -d observability` lo arranca sin tocar las bases de datos.

1. Arranca el recolector: `docker compose up -d observability`. Debe mostrar `Everything is ready. Begin running and processing data.` en `docker compose logs observability`.
2. Instrumenta el backend y ejecuta `make start`.
3. Genera tráfico desde el navegador: regístrate, crea **dos tareas** y **cambia el estado de una**.
4. Mira las trazas: `docker compose logs observability`. Cada bloque identifica el servicio (`service.name: Str(flowsync-api)`). Los tramos empiezan por `Span #` e incluyen `Trace ID`, `Name`, `Kind`, `Start time` y `End time`.
5. **Anota cuántas trazas distintas llegaron:**
   ```bash
   docker compose logs observability | grep "Trace ID" | sort -u | wc -l
   ```
6. Busca una petición a `/api/v1/tasks` y compara la duración del tramo de la petición (`Kind: Server`) con la de sus consultas a la base de datos.

**Tres detalles que debes vigilar:**

- **La importación de OpenTelemetry debe ser lo primero que se carga.** El instalador añade `import '../otel.js'` al principio de `backend/bin/server.ts`. Si el agente la mueve o carga otros módulos antes, la instrumentación puede no activarse: no hay error, pero tampoco llegan trazas.
- **Tres variables nuevas en todos los entornos.** El instalador añade `APP_NAME`, `APP_VERSION` y `APP_ENV` a la validación. Deben estar en `backend/.env`, `backend/.env.example`, `backend/.env.test` y en el bloque `env:` de `.github/workflows/openapi.yml`, que arranca la aplicación en cada pull request. Si falta alguna, el arranque falla y la comprobación del PR sale en rojo. Usa `APP_NAME=flowsync-api`.
- **El puerto correcto.** Configura `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318` en `backend/.env`. El 4318 es OTLP sobre HTTP; el 4317 es gRPC. Con el puerto equivocado las trazas pueden no llegar sin error evidente.

**Restricciones:**

- Instala el paquete con el comando del framework (`node ace add`), no con `npm install`: la instalación manual no genera ni registra todos los componentes.
- **No modifiques el frontend.**
- **No corrijas a mano los problemas.** Si no llegan las trazas, pide al agente que investigue la causa y guarda también ese prompt en `prompts.md`: puede ser de los más interesantes de revisar.

### 🅱️ Parte B: define el objetivo de nivel de servicio

Pide al agente que escriba el SLO en `docs/slo/api.md` con los valores indicados. El documento debe incluir:

1. **El indicador como fracción**, con numerador y denominador, usando la ruta, el código de respuesta y la duración de cada petición.
2. **El objetivo del 99 %** y su ventana móvil de 28 días.
3. **El presupuesto de error en peticiones**, calculado con el volumen supuesto de 20.000. Debe quedar claro que ese volumen se sustituirá por el real.
4. **Una única alerta** basada en un problema que percibe el usuario, no en una causa interna. Avisa cuando el ritmo de consumo del presupuesto indique que se agotará antes de terminar la ventana.

Debe indicar también qué rutas quedan **fuera** del objetivo: todas las que no pertenezcan a `/api/v1/tasks`, como el registro y el inicio de sesión. Si necesitas medirlas, necesitarán su propio objetivo y presupuesto.

### 🅲 Parte C: tus tres hallazgos

Rellena `HALLAZGOS.md` en la raíz con **una línea por punto**, con tus palabras y con lo que mediste:

1. Cuántas trazas aparecieron y qué tramo consumió más tiempo en la más lenta.
2. Qué cambiaste para que llegaran (o si funcionó al primer intento).
3. Cuánto presupuesto de error obtuviste, en peticiones, y si te parece mucho o poco para un mes de uso real de FlowSync.

No necesitas una instrumentación perfecta para entregar: una Parte A incompleta con los tres hallazgos permite revisar qué ocurrió y dónde te atascaste.

### ✅ Cómo saber que has terminado

- Has visto trazas reales en el recolector y anotado cuántas llegaron. Si no apareció ninguna, has documentado qué intentaste.
- La importación de OpenTelemetry sigue siendo lo primero que se carga en `backend/bin/server.ts`.
- Las tres variables nuevas están en los tres archivos de entorno y en `openapi.yml`.
- El SLO incluye sus cuatro elementos, con el presupuesto en peticiones, y dice qué rutas quedan fuera.
- No has modificado el frontend: compruébalo con `git diff --stat`.

---

## 📤 Cómo se entrega

1. Trabaja en `slo-<tus-iniciales>`, no en `s14/start`.
2. Guarda todos tus prompts en **`prompts.md`**, en la raíz, con ese nombre y esa ubicación (la herramienta de revisión los usa). Cada prompt en su propio bloque de código, con el modelo y la herramienta.
3. Sube la rama a tu fork: `git push -u origin slo-<tus-iniciales>`.
4. Abre un pull request **desde tu fork hacia `LIDR-academy-temp/flowsync-ai4devs-202609-seniors-2`**. Comprueba que GitHub haya elegido el repositorio del curso como destino, no tu fork.
5. El cambio debe incluir `HALLAZGOS.md`, `docs/slo/api.md` y `prompts.md`. **No incluyas `backend/.env`**: está ignorado por Git y debe seguir así.

**Plazo:** antes del directo.

> 📚 Si vas justo de tiempo, prioriza la lección sobre monitorizar frente a observar y la que explica por qué una alerta útil describe lo que percibe el usuario. Si tienes muy poco tiempo, céntrate en la Parte B: puedes definir el SLO aunque no hayas conseguido recibir trazas, y documentar por qué no llegaron también forma parte del ejercicio.

### Antes de conectarte, comprueba

- [ ] Estás en tu fork, en `slo-<tus-iniciales>` creada desde `s14/start`, y `git push` funciona.
- [ ] `docker ps` devuelve una tabla, `node -v` muestra 24 o superior y `make --version` responde.
- [ ] El recolector arranca: `docker compose logs observability` muestra `Everything is ready. Begin running and processing data.`
- [ ] Has generado tráfico: registro, dos tareas nuevas y un cambio de estado.
- [ ] Has anotado cuántas trazas aparecieron y qué tramo consumió más tiempo en la más lenta (o qué probaste si no apareció ninguna).
- [ ] `HALLAZGOS.md` tiene las tres líneas, `docs/slo/api.md` está en los cambios y `backend/.env` no.
- [ ] `prompts.md` contiene todos tus prompts, con modelo y herramienta.
- [ ] Has abierto el pull request desde `slo-<tus-iniciales>` hacia el repositorio del curso.

Trae los archivos tal como quedaron, sin corregirlos después: los problemas que encontraste también son parte de lo que revisaremos.

## 🎯 Qué te llevas del Módulo 14

- **Monitorizar** permite responder preguntas previstas; **observar**, investigar preguntas nuevas sin desplegar cambios. Lo que podrás analizar mañana depende de los datos que guardes hoy.
- Con OpenTelemetry, la instrumentación y el destino de las trazas son independientes: instrumentas una vez y cambias el destino con una variable de entorno.
- Las alertas avisan de problemas que afectan al usuario; las trazas ayudan a identificar sus causas.
- Un SLO mide la fiabilidad con un indicador, una ventana y un presupuesto de error.
- En seguridad, cada herramienta automática detecta ciertas clases de fallos, pero las reglas de negocio se definen antes de escribir el código. Comprueba también las licencias de las herramientas y qué información envían fuera de tu máquina.

**Lo que queda en el proyecto:** un backend instrumentado con el paquete oficial y configurado por variable de entorno; un servicio `observability` en `compose.yaml`; un SLO en `docs/slo/api.md`; `HALLAZGOS.md` con tus tres observaciones y `prompts.md` con tus instrucciones al agente.
