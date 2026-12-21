import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { previewCatalog } from '../../shared/preview-data.js'

const app = new Hono()

app.use(
  '*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'OPTIONS'],
  }),
)

const health = {
  status: 'ok',
  service: 'chippota',
  phase: 1,
  network: 'solana-devnet-preview',
} as const

app.get('/api/health', (c) => c.json(health))
app.get('/health', (c) => c.json(health))

app.get('/api/pools/preview', (c) => c.json(previewCatalog))
app.get('/pools/preview', (c) => c.json(previewCatalog))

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
