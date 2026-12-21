import { EventEmitter } from 'node:events'
import { describe, expect, it, vi } from 'vitest'
import { createHandler, parseSse } from './app.mjs'

function call(handler, { method = 'GET', url = '/', headers = {}, body } = {}) {
  const req = new EventEmitter()
  req.method = method
  req.url = url
  req.headers = headers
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

const okStream = () =>
  new Response('event: Answer\ndata: ok\n\n', { status: 200 })

describe('parseSse edge cases', () => {
  it('accepts CRLF line endings and strips one leading space from data', () => {
    expect(
      parseSse('event: Answer\r\ndata:  two\r\n\r\ndata:x\r\n\r\n'),
    ).toEqual([
      { name: 'Answer', data: ' two' },
      { name: 'message', data: 'x' },
    ])
  })

  it('defaults the event name and drops blocks without data', () => {
    expect(parseSse('data: hi\n\nevent: Ping\n\n: comment\n\n')).toEqual([
      { name: 'message', data: 'hi' },
    ])
    expect(parseSse('')).toEqual([])
  })
})

describe('chat input limits', () => {
  const handler = () =>
    createHandler({
      env: { CUGA_BASE_URL: 'http://cuga' },
      fetchImpl: async () => okStream(),
    })
  const post = (h, payload) =>
    call(h, {
      method: 'POST',
      url: '/api/cuga/chat',
      body: JSON.stringify(payload),
    })

  it('rejects a whitespace-only or non-string message', async () => {
    const h = handler()
    const ctx = 'page'
    expect(
      (await post(h, { message: '   ', pageContext: ctx })).body.error,
    ).toBe('invalid_message')
    expect((await post(h, { message: 5, pageContext: ctx })).body.error).toBe(
      'invalid_message',
    )
    expect((await post(h, null)).body.error).toBe('invalid_message')
  })

  it('rejects a message over 2000 characters but accepts exactly 2000', async () => {
    const h = handler()
    const tooLong = await post(h, {
      message: 'a'.repeat(2001),
      pageContext: 'page',
    })
    expect(tooLong.status).toBe(400)
    expect(tooLong.body.error).toBe('invalid_message')
    const atLimit = await post(h, {
      message: 'a'.repeat(2000),
      pageContext: 'page',
    })
    expect(atLimit.status).toBe(200)
  })

  it('rejects page context that is missing, not a string or over 6000 characters', async () => {
    const h = handler()
    expect((await post(h, { message: 'hi' })).body.error).toBe(
      'invalid_page_context',
    )
    expect((await post(h, { message: 'hi', pageContext: 7 })).body.error).toBe(
      'invalid_page_context',
    )
    expect(
      (await post(h, { message: 'hi', pageContext: 'a'.repeat(6001) })).body
        .error,
    ).toBe('invalid_page_context')
    expect(
      (await post(h, { message: 'hi', pageContext: 'a'.repeat(6000) })).status,
    ).toBe(200)
  })

  it('does not call CUGA when validation fails', async () => {
    const fetchImpl = vi.fn(async () => okStream())
    const h = createHandler({
      env: { CUGA_BASE_URL: 'http://cuga' },
      fetchImpl,
    })
    await post(h, { message: '', pageContext: 'page' })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('sends the trimmed question and page text to CUGA /stream', async () => {
    const fetchImpl = vi.fn(async () => okStream())
    const h = createHandler({
      env: { CUGA_BASE_URL: 'http://cuga/' },
      fetchImpl,
    })
    await post(h, { message: '  What is this?  ', pageContext: 'About page' })
    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toBe('http://cuga/stream')
    expect(init.method).toBe('POST')
    const { query } = JSON.parse(init.body)
    expect(query).toContain(
      '--- PAGE TEXT ---\nAbout page\n--- END PAGE TEXT ---',
    )
    expect(query).toContain('Question: What is this?')
  })
})

describe('routing and access token', () => {
  it('returns 404 for a known path with the wrong method', async () => {
    const h = createHandler({ env: {} })
    expect((await call(h, { method: 'POST', url: '/api/status' })).status).toBe(
      404,
    )
    expect(
      (await call(h, { method: 'GET', url: '/api/cuga/chat' })).status,
    ).toBe(404)
  })

  it('ignores the query string when routing', async () => {
    const h = createHandler({ env: {} })
    const { status, body } = await call(h, { url: '/api/status?x=1' })
    expect(status).toBe(200)
    expect(body.cugaApi.configured).toBe(false)
  })

  it('accepts the configured access token', async () => {
    const h = createHandler({ env: { BFF_ACCESS_TOKEN: 'secret' } })
    const ok = await call(h, {
      url: '/api/status',
      headers: { 'x-access-token': 'secret' },
    })
    expect(ok.status).toBe(200)
  })
})
