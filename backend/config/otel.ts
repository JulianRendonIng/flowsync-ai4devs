import { defineConfig, destinations } from '@adonisjs/otel'
import env from '#start/env'

const otlpEndpoint = env.get('OTEL_EXPORTER_OTLP_ENDPOINT')

/**
 * OpenTelemetry (@adonisjs/otel). Trazas, métricas y logs salen por OTLP/HTTP
 * hacia grafana/otel-lgtm, el servicio `otel` de compose.yaml (`make otel-up`),
 * que los guarda en Tempo, Prometheus y Loki y los enseña en Grafana
 * (http://localhost:3000).
 *
 * - En `NODE_ENV=test` el paquete no arranca el SDK: la suite no exporta nada.
 * - El destino solo se activa si `OTEL_EXPORTER_OTLP_ENDPOINT` está definida
 *   (.env.example la trae apuntando a localhost:4318). CI y la imagen de
 *   producción no la definen y no exportan a ningún sitio.
 * - Con el destino activo y el contenedor parado, el exportador avisa en el log;
 *   la API sigue contestando. Para no cargar nada: `OTEL_SDK_DISABLED=true`.
 * - El SLO de la API (docs/slo/api.md) se mide sobre los spans de servidor HTTP
 *   que crea esta instrumentación.
 */
export default defineConfig({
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
   * necesita: solo viaja el id.
   */
  userContext: {
    resolver: async (ctx) => {
      const user = ctx.auth?.user
      return user ? { id: user.id } : null
    },
  },
})
