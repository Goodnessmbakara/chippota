import { app } from './_lib/app.js'

function fetch(request: Request) {
  return app.fetch(request)
}

export { fetch as GET, fetch as OPTIONS, fetch as POST }
export default { fetch }
