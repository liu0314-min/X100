export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Load lazily so the exporter is only bundled for the Node.js runtime.
    // Emit and move on: never wait on log delivery during boot.
    const { logPostHog, flushPostHogLogs } = await import('./lib/posthog-logs')
    logPostHog('info', 'Next.js server started', {
      node_env: process.env.NODE_ENV ?? 'unknown',
    })

    // Flush only at shutdown, with a bounded wait
    process.once('SIGTERM', () => {
      void Promise.race([flushPostHogLogs(), new Promise((resolve) => setTimeout(resolve, 3000))])
    })
  }
}
