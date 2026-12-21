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

app.use(
  '*',
  cors({
    origin: (origin) => origin || '*',
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'Accept-Encoding'],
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

// Solana Actions / Blinks manifest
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
