import { ACTIONS_CORS_HEADERS } from '@solana/actions'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { previewCatalog } from '../../shared/preview-data.js'
import { env } from './env.js'
import { actionRoutes } from './routes/actions.js'
import { authRoutes } from './routes/auth.js'
import { paymentRoutes } from './routes/payments.js'
import { poolRoutes } from './routes/pools.js'

const app = new Hono()

const allowedOrigins = new Set(
  [
    env.publicAppUrl,
    !env.isProduction ? 'http://localhost:5173' : '',
    !env.isProduction ? 'http://localhost:3001' : '',
  ].filter(Boolean),
)

// Security headers for all API responses
app.use('*', async (c, next) => {
  await next()
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin')
  if (!c.req.path.startsWith('/api/actions') && c.req.path !== '/actions.json') {
    c.header('X-Frame-Options', 'DENY')
  }
})

// Strict origin allowlist for credentialed API routes (prevents cross-site credential reflection)
app.use(
  '/api/*',
  cors({
    origin: (origin) => {
      if (!origin) return env.publicAppUrl
      if (allowedOrigins.has(origin)) return origin
      return ''
    },
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  }),
)

const health = {
  status: 'ok',
  service: 'chippota',
  phase: 2,
  network: `solana-${env.solanaNetwork}`,
} as const

app.get('/api/health', (c) => c.json(health))
app.get('/health', (c) => c.json(health))

// Solana Actions / Blinks manifest (requires public CORS per Solana Actions spec)
const actionsJson = {
  rules: [
    { pathPattern: '/p/*', apiPath: '/api/actions/pay/*' },
    { pathPattern: '/api/actions/pay/*', apiPath: '/api/actions/pay/*' },
  ],
}

app.get('/actions.json', (c) => c.json(actionsJson, 200, ACTIONS_CORS_HEADERS))
app.get('/api/actions.json', (c) => c.json(actionsJson, 200, ACTIONS_CORS_HEADERS))

// Legacy Phase 1 preview endpoint (kept for landing page fallback)
app.get('/api/pools/preview', (c) => c.json(previewCatalog))
app.get('/pools/preview', (c) => c.json(previewCatalog))

// Phase 2 API routes
app.route('/api/auth', authRoutes)
app.route('/api/pools', poolRoutes)
app.route('/api/payments', paymentRoutes)
app.route('/api/actions', actionRoutes)

app.notFound((c) =>
  c.json(
    {
      error: 'Not found',
      path: c.req.path,
    },
    404,
  ),
)

export { app }
