import { describe, expect, it } from 'vitest'
import serverSource from '../../server/app.mjs?raw'
import { ERROR_MESSAGES } from './http'

// Codes the server sends that are deliberately shown with the generic message.
// Adding a code to server/app.mjs means giving it text in ERROR_MESSAGES or
// listing it here on purpose.
const GENERIC_CODES = [
  'body_too_large',
  'internal_error',
  'invalid_json',
  'invalid_message',
  'invalid_page_context',
  'not_found',
]

function serverErrorCodes(): string[] {
  const codes = new Set<string>()
  for (const match of serverSource.matchAll(
    /(?:HttpError\(\s*\d+,\s*|error:\s*)'([a-z_]+)'/g,
  )) {
    codes.add(match[1])
  }
  return [...codes].sort()
}

describe('server error codes', () => {
  const codes = serverErrorCodes()

  it('finds the codes the server can send', () => {
    expect(codes).toContain('rate_limited')
    expect(codes).toContain('internal_error')
  })

  it.each(codes)('%s has visitor text or is listed as generic', (code) => {
    expect(code in ERROR_MESSAGES || GENERIC_CODES.includes(code)).toBe(true)
  })

  it('does not list a generic code that now has its own text', () => {
    for (const code of GENERIC_CODES) {
      expect(ERROR_MESSAGES).not.toHaveProperty(code)
    }
  })

  it('does not keep text for a code the server no longer sends', () => {
    for (const code of Object.keys(ERROR_MESSAGES)) {
      expect(codes).toContain(code)
    }
  })
})
