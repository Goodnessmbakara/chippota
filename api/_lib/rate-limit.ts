import type { MiddlewareHandler } from 'hono'

type Bucket = {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

export function rateLimit(options: { max: number; windowMs: number }): MiddlewareHandler {
  return async (c, next) => {
    if (process.env.NODE_ENV === 'test' || process.env.VITEST) {
      await next()
      return
    }

    const ip =
      c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
      c.req.header('x-real-ip') ||
      'local'
    const key = `${ip}:${c.req.method}:${c.req.path}`
    const now = Date.now()
    const existing = buckets.get(key)

    if (!existing || now > existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs })
      await next()
      return
    }

    if (existing.count >= options.max) {
      return c.json(
        { error: 'Too many requests. Please wait a moment and try again.' },
        429,
      )
    }

    existing.count += 1
    await next()
  }
}
