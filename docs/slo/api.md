# SLO de la API de tareas (`/api/v1/tasks`)

Objetivo de nivel de servicio (Service Level Objective, SLO) de las rutas de tareas del backend de FlowSync. Fecha de redacción: 2026-12-18.

## Alcance

Todas las rutas bajo el prefijo `/api/v1/tasks`, tal como están hoy en `backend/start/routes.ts`:

| Método | Ruta |
|---|---|
| GET | `/api/v1/tasks` |
| POST | `/api/v1/tasks` |
| GET | `/api/v1/tasks/trash` |
| GET | `/api/v1/tasks/:id` |
| DELETE | `/api/v1/tasks/:id` |
| POST | `/api/v1/tasks/:id/restore` |
| PATCH | `/api/v1/tasks/:id/status` |
| PUT | `/api/v1/tasks/:id/due-date` |
| GET | `/api/v1/tasks/:id/comments` |
| POST | `/api/v1/tasks/:id/comments` |

Una ruta nueva bajo `/api/v1/tasks/` entra en el SLO sin tocar este documento: la consulta filtra por `/api/v1/tasks` y lo que cuelga de `/api/v1/tasks/`, no por cualquier ruta que empiece por esas letras.

## Indicador (SLI)

> **Fracción de peticiones a esas rutas contestadas con un código menor de 500 y en menos de 500 milisegundos.**

```
SLI = peticiones buenas / peticiones totales

buena  = http.response.status_code < 500  Y  duración < 500 ms
```

- **Cuenta como buena** cualquier respuesta 2xx, 3xx o 4xx que salga a tiempo. Un 401 sin token, un 404 de una tarea que no existe o un 422 de validación son la API funcionando bien: el error es de quien llama.
- **Cuenta como mala** un 5xx, aunque sea rápido, y cualquier respuesta que tarde 500 ms o más, aunque sea un 200.
- Una petición que no llega a contestarse (el proceso caído, colgado o sin arrancar) no deja span ni métrica y no entra en el denominador: **una caída total no gasta presupuesto**. Es el hueco del SLI medido en el servidor. Cerrarlo pide una sonda externa contra `/api/v1/tasks` cuyas respuestas fallidas cuenten como malas; queda pendiente.

### De dónde sale

De la instrumentación OpenTelemetry del backend (`@adonisjs/otel`, `backend/config/otel.ts`). Cada petición produce:

- un span de servidor HTTP con `http.route` (la plantilla, p. ej. `/api/v1/tasks/:id`), `http.request.method` y `http.response.status_code`;
- una observación en el histograma `http.server.request.duration` (segundos), con los mismos atributos. En Prometheus se llama `http_server_request_duration_seconds` y las etiquetas pasan a `http_route` y `http_response_status_code`.

El SLI se calcula sobre el histograma, no sobre las trazas: las trazas se pueden muestrear (`samplingRatio`) y las métricas no.

**Precisión del umbral.** Los límites de los cubos del histograma son los de la convención semántica de OpenTelemetry (…, 0,25, **0,5**, 0,75, 1, … s). El cubo `le="0.5"` cuenta las peticiones de **0,5 s o menos**, así que una petición de exactamente 500 ms cuenta como buena aunque el texto diga «menos de 500». La diferencia es de una frontera de un milisegundo y se acepta.

### Consultas (PromQL)

Peticiones totales en la ventana:

```promql
sum(increase(http_server_request_duration_seconds_count{
  service_name="flowsync-backend", http_route=~"/api/v1/tasks(/.*)?"
}[28d]))
```

Peticiones buenas (por debajo de 500 ms y sin 5xx):

```promql
sum(increase(http_server_request_duration_seconds_bucket{
  service_name="flowsync-backend", http_route=~"/api/v1/tasks(/.*)?",
  le="0.5", http_response_status_code!~"5.."
}[28d]))
```

SLI = buenas / totales.

## Objetivo

> **99 % de peticiones buenas, sobre una ventana móvil de 28 días.**

- **Móvil:** en cada momento se miran los 28 días inmediatamente anteriores, no un mes natural. No hay «reinicio» el día 1.
- **28 días** son cuatro semanas exactas: cada ventana contiene el mismo número de lunes, de fines de semana, etc., y dos ventanas se pueden comparar.

## Presupuesto de error

El presupuesto es lo que el objetivo deja fallar: **1 %** de las peticiones de la ventana (100 % − 99 %).

Para un volumen supuesto de **20.000 peticiones en 28 días**:

| Concepto | Cálculo | Valor |
|---|---|---|
| Peticiones en la ventana | supuesto | 20.000 |
| Buenas exigidas (99 %) | 20.000 × 0,99 | 19.800 |
| **Presupuesto de error** | 20.000 × 0,01 | **200 peticiones malas** |
| Media diaria de peticiones | 20.000 / 28 | ≈ 714 |
| Gasto sostenible al día | 200 / 28 | ≈ 7 peticiones malas |

Con 20.000 peticiones, la petición mala número 201 dentro de cualquier ventana de 28 días incumple el SLO. Si el volumen real cambia, el presupuesto en peticiones cambia con él (siempre el 1 % de lo que haya entrado), y el porcentaje no.

Ejemplos de cómo se gasta:

- Una caída de la base que devuelva 500 en todas las peticiones durante 10 minutos, a la media de ≈ 30 peticiones/hora, consume ≈ 5: un 2,5 % del presupuesto.
- Una consulta lenta que ponga **todas** las llamadas a `GET /api/v1/tasks` por encima de 500 ms se come el presupuesto entero en menos de un día si ese listado es, por ejemplo, la mitad del tráfico (≈ 357 peticiones al día).

### Qué se hace con él

- **Queda presupuesto:** se despliega con normalidad.
- **Se ha gastado más de la mitad (más de 100 peticiones malas en la ventana):** los cambios que toquen las rutas de tareas, sus consultas o la base llevan revisión explícita de rendimiento antes de desplegar.
- **Agotado:** se congelan los cambios funcionales sobre estas rutas; solo entran correcciones de fiabilidad o de rendimiento hasta que la ventana vuelva por debajo de 200.

## Dónde se mide

- **En desarrollo:** `make otel-up` levanta `grafana/otel-lgtm` (servicio `observability` de `compose.yaml`; sin make, `docker compose up -d observability`, que no toca las bases) y el backend le manda trazas, métricas y logs por OTLP/HTTP a `http://localhost:4318` (`OTEL_EXPORTER_OTLP_ENDPOINT`). Las consultas de arriba se ejecutan en Grafana (http://localhost:3000, *Explore → Prometheus*). Ese contenedor **no tiene volumen** y su tráfico es el de una persona probando: sirve para comprobar que la medida funciona (con `[1h]` en lugar de `[28d]`), no para dar por bueno ni por malo el SLO. Un `[28d]` ahí solo ve lo que haya desde el último arranque del contenedor, y `increase()` se reinicia con cada reinicio del backend.
- **En producción:** el SLO solo tiene sentido con tráfico real y un almacén que retenga al menos 28 días. Hoy la imagen de producción no define `OTEL_EXPORTER_OTLP_ENDPOINT` y el SDK no arranca (`enabled` en `backend/config/otel.ts`). Elegir ese destino queda pendiente.
