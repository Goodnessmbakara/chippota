import { app } from './_lib/app.js'

function fetch(request: Request) {
  return app.fetch(request)
}

export {
  fetch as DELETE,
  fetch as GET,
  fetch as OPTIONS,
  fetch as PATCH,
  fetch as POST,
  fetch as PUT,
}
export default { fetch }
