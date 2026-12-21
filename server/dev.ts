import { serve } from '@hono/node-server'
import { app } from '../api/_lib/app.js'

const port = Number(process.env.PORT ?? 3001)

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`Chippota API listening on http://localhost:${info.port}`)
  },
)
