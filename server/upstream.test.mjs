import { EventEmitter } from 'node:events'
import { describe, expect, it, vi } from 'vitest'
import { createHandler } from './app.mjs'

function call(handler, { method = 'GET', url = '/', body } = {}) {
  const req = new EventEmitter()
  req.method = method
  req.url = url
  req.headers = {}
  req.socket = { remoteAddress: '1.2.3.4' }
  req[Symbol.asyncIterator] = async function* () {
    if (body !== undefined) yield Buffer.from(body)
  }
  return new Promise((resolve) => {
    const res = {
      writeHead(status) {
        this.status = status
      },
      end(payload) {
        resolve({ status: this.status, body: JSON.parse(payload) })
      },
    }
    handler(req, res)
  })
}

const okJson = (body) => new Response(JSON.stringify(body), { status: 200 })

describe('Hive runs upstream edges', () => {
  it('maps a 403 from Hive to hive_auth_failed', async () => {
    const handler = createHandler({
      env: { HIVE_BASE_URL: 'http://hive' },
      fetchImpl: async () => new Response('', { status: 403 }),
    })
    const { status, body } = await call(handler, { url: '/api/hive/runs' })
    expect(status).toBe(502)
    expect(body).toEqual({ error: 'hive_auth_failed' })
  })

  it('sends no authorization header when no Hive token is set', async () => {
    const fetchImpl = vi.fn(async () => okJson([]))
    const handler = createHandler({
      env: { HIVE_BASE_URL: 'http://hive' },
      fetchImpl,
    })
    const { status, body } = await call(handler, { url: '/api/hive/runs' })
    expect(status).toBe(200)
    expect(body).toEqual({ runs: [] })
    expect(fetchImpl.mock.calls[0][1].headers).toEqual({})
  })

  it('defaults missing run fields instead of leaking undefined', async () => {
    const handler = createHandler({
      env: { HIVE_BASE_URL: 'http://hive' },
      fetchImpl: async () => okJson([{}]),
    })
    const { body } = await call(handler, { url: '/api/hive/runs' })
    expect(body.runs).toEqual([
      {
        key: '',
        title: '',
        repo: '',
        stage: '',
        waitingOn: 'none',
        assignee: null,
      },
    ])
  })

  it('maps a body that is not JSON to hive_error', async () => {
    const handler = createHandler({
      env: { HIVE_BASE_URL: 'http://hive' },
      fetchImpl: async () => new Response('<html>', { status: 200 }),
    })
    const { body } = await call(handler, { url: '/api/hive/runs' })
    expect(body).toEqual({ error: 'hive_error' })
  })
})

describe('CUGA chat upstream edges', () => {
  it('returns an empty answer when the stream has no Answer event', async () => {
    const handler = createHandler({
      env: { CUGA_BASE_URL: 'http://cuga' },
      fetchImpl: async () => new Response('event: Step\ndata: thinking\n\n'),
    })
    const { status, body } = await call(handler, {
      method: 'POST',
      url: '/api/cuga/chat',
      body: JSON.stringify({ message: 'Q', pageContext: 'ctx' }),
    })
    expect(status).toBe(200)
    expect(body.answer).toBe('')
    expect(body.events).toEqual([{ name: 'Step', data: 'thinking' }])
  })

  it('truncates each forwarded event to its display cap', async () => {
    const handler = createHandler({
      env: { CUGA_BASE_URL: 'http://cuga' },
      fetchImpl: async () =>
        new Response(`event: Step\ndata: ${'x'.repeat(2000)}\n\n`),
    })
    const { body } = await call(handler, {
      method: 'POST',
      url: '/api/cuga/chat',
      body: JSON.stringify({ message: 'Q', pageContext: 'ctx' }),
    })
    expect(body.events[0].data).toHaveLength(1500)
  })
})
