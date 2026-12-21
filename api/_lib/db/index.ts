import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { env } from '../env.js'
import * as schema from './schema.js'

const globalForDb = globalThis as unknown as {
  __chippotaPgPool?: Pool
}

function getPool() {
  if (!globalForDb.__chippotaPgPool) {
    globalForDb.__chippotaPgPool = new Pool({
      connectionString: env.databaseUrl,
      max: 10,
    })
  }
  return globalForDb.__chippotaPgPool
}

export const pgPool = getPool()
export const db = drizzle(pgPool, { schema })
export { schema }
