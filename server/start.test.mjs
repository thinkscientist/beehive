import net from 'node:net'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { startServer } from './app.mjs'

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close(() => resolve(port))
    })
  })
}

describe('startServer', () => {
  let server

  afterEach(async () => {
    vi.restoreAllMocks()
    await new Promise((resolve) => server.close(resolve))
  })

  it('listens on loopback at the configured port and serves the API', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const port = await freePort()
    server = startServer({ PORT: String(port) })
    await new Promise((resolve) => server.once('listening', resolve))

    // Loopback by default: the BFF must not be exposed unless HOST says so.
    expect(server.address()).toMatchObject({
      address: '127.0.0.1',
      port,
    })
    const res = await fetch(`http://127.0.0.1:${port}/api/status`)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      cugaApi: { configured: false, reachable: false },
      hiveApi: { configured: false, reachable: false },
    })
    expect(console.log).toHaveBeenCalledWith(
      `Agentic Field Lab server listening on http://127.0.0.1:${port}`,
    )
  })
})
