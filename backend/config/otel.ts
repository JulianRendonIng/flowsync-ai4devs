import { defineConfig, destinations } from '@adonisjs/otel'
import env from '#start/env'

const otlpEndpoint = env.get('OTEL_EXPORTER_OTLP_ENDPOINT')

/**
 * OpenTelemetry (@adonisjs/otel). Trazas, métricas y logs salen por OTLP/HTTP
 * hacia grafana/otel-lgtm, el servicio `observability` de compose.yaml (`make otel-up`),
 * que los guarda en Tempo, Prometheus y Loki y los enseña en Grafana
 * (http://localhost:3000).
 *
 * - En `NODE_ENV=test` el paquete no arranca el SDK: la suite no exporta nada.
 * - El SDK solo arranca si `OTEL_EXPORTER_OTLP_ENDPOINT` está definida
 *   (.env.example la trae apuntando a localhost:4318). Va en `enabled` raíz y no
 *   solo en el destino: un NodeSDK sin processors cae a su exportador OTLP por
 *   defecto (localhost:4318). CI y la imagen de producción no la definen.
 *   `make image-run` la redirige a host.docker.internal.
 * - Con el destino activo y el contenedor parado, el exportador avisa en el log;
 *   la API sigue contestando. Para no cargar nada: `OTEL_SDK_DISABLED=true`.
 * - El SLO de la API (docs/slo/api.md) se mide sobre los spans de servidor HTTP
 *   que crea esta instrumentación.
 */
export default defineConfig({
  enabled: Boolean(otlpEndpoint),
  serviceName: env.get('APP_NAME', 'flowsync-backend'),
  serviceVersion: env.get('APP_VERSION', '0.0.0'),
  environment: env.get('APP_ENV', 'development'),

  destinations: {
    lgtm: destinations.otlp({
      enabled: Boolean(otlpEndpoint),
      endpoint: otlpEndpoint,
      signals: 'all',
    }),
  },

  /**
   * Por defecto el middleware copia `id`, `email` y `role` del usuario
   * autenticado a cada span. El correo es un dato personal y una traza no lo
   * necesita: el resolver limita el máximo al id.
   *
   * Hoy no viaja ni el id: otel_middleware va el primero en start/kernel.ts y
   * resuelve el usuario antes de que corra la autenticación (ctx.auth.user aún
   * vacío). Moverlo detrás de auth es una decisión aparte, no de este cambio.
   */
  userContext: {
    resolver: async (ctx) => {
      const user = ctx.auth?.user
      return user ? { id: user.id } : null
    },
  },
})
