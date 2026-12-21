import { handle } from '@hono/vercel'
import { app } from './_lib/app'

const handler = handle(app)

export const GET = handler
export const POST = handler
export const OPTIONS = handler
export default handler
