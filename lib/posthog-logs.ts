import { BatchLogRecordProcessor, LoggerProvider } from '@opentelemetry/sdk-logs'
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http'
import { SeverityNumber, type Logger } from '@opentelemetry/api-logs'
import { resourceFromAttributes } from '@opentelemetry/resources'

// Server-only. A dedicated logger for PostHog Logs: only lines emitted through
// `logPostHog` are exported. The app's existing console output is untouched.

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com'

let loggerProvider: LoggerProvider | null = null
let logger: Logger | null = null

if (token) {
  // Take the logger from this provider rather than the global `logs` API
  loggerProvider = new LoggerProvider({
    resource: resourceFromAttributes({ 'service.name': 'x100-nextjs-theme' }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host.replace(/\/$/, '')}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
      }),
    ],
  })
  logger = loggerProvider.getLogger('x100-posthog-logs')
} else if (process.env.NODE_ENV !== 'production') {
  console.warn(
    'NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured'
  )
}

type Level = 'info' | 'warn' | 'error'

const severity: Record<Level, SeverityNumber> = {
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
  error: SeverityNumber.ERROR,
}

/** Emit a log line to PostHog Logs. No-op when PostHog is not configured. */
export function logPostHog(
  level: Level,
  body: string,
  attributes: Record<string, string | number | boolean> = {}
): void {
  try {
    logger?.emit({
      body,
      severityNumber: severity[level],
      severityText: level.toUpperCase(),
      attributes,
    })
  } catch {
    // Logging must never affect the app's own work
  }
}

/** Flush pending logs with a bounded wait. Call after the response (e.g. in `after()`) or at shutdown. */
export async function flushPostHogLogs(): Promise<void> {
  try {
    await loggerProvider?.forceFlush()
  } catch {
    // Ignore delivery errors
  }
}
