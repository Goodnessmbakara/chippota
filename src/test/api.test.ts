import { describe, expect, it } from 'vitest'
import { app } from '../../api/_lib/app'

describe('Hono API', () => {
  it('returns health status', async () => {
    const response = await app.request('/api/health')
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      status: 'ok',
      service: 'chippota',
      phase: 1,
    })
  })

  it('returns interactive preview pools', async () => {
    const response = await app.request('/api/pools/preview')
    expect(response.status).toBe(200)
    const payload = await response.json()
    expect(payload.demo).toBe(true)
    expect(payload.lodge.title).toMatch(/Lodge B/)
    expect(payload.tutorial.title).toMatch(/CSC 301/)
  })
})
