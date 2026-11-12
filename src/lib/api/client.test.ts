import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import client, { get } from './client'

const originalAdapter = client.defaults.adapter
let location: { href: string; pathname: string; reload: () => void }

/** Adapter answering every request with the given status/body; rejects like axios for status >= 400. */
function respondWith(status: number, data: unknown): AxiosAdapter {
  return (config: InternalAxiosRequestConfig) => {
    const response = { data, status, statusText: '', headers: {}, config }
    if (status >= 400) {
      return Promise.reject(new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, response))
    }
    return Promise.resolve(response)
  }
}

beforeEach(() => {
  location = { href: '/current', pathname: '/current', reload: vi.fn() }
  vi.stubGlobal('location', location)
})

afterEach(() => {
  client.defaults.adapter = originalAdapter
  vi.unstubAllGlobals()
})

describe('response envelope', () => {
  it('unwraps result from {code,message,result}', async () => {
    client.defaults.adapter = respondWith(200, { code: 1000, message: 'Success', result: { id: 7 } })
    await expect(get('/anything')).resolves.toEqual({ id: 7 })
  })
})

describe('request auth header', () => {
  it('sends the stored token as a Bearer header', async () => {
    localStorage.setItem('token', 'abc.def.ghi')
    let seen: unknown
    client.defaults.adapter = (config) => {
      seen = config.headers.Authorization
      return respondWith(200, { result: null })(config)
    }
    await get('/x')
    expect(seen).toBe('Bearer abc.def.ghi')
  })
})

describe('401 interceptor (C5)', () => {
  beforeEach(() => {
    localStorage.setItem('token', 't')
    localStorage.setItem('role', 'CITIZEN')
    localStorage.setItem('userId', '12')
  })

  it('clears the session and redirects to /login on an expired token', async () => {
    client.defaults.adapter = respondWith(401, { code: 1008, message: 'Unauthorized' })
    await expect(get('/citizens/me')).rejects.toBeDefined()
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('role')).toBeNull()
    expect(localStorage.getItem('userId')).toBeNull()
    expect(location.href).toBe('/login')
  })

  it.each(['/auth/login', '/auth/register'])('does NOT redirect or clear the session for %s', async (url) => {
    client.defaults.adapter = respondWith(401, { code: 1003, message: 'Invalid phone or password' })
    await expect(client.post(url, {})).rejects.toBeDefined()
    expect(location.href).toBe('/current')
    expect(localStorage.getItem('token')).toBe('t')
  })

  it('on a public page, clears the session and reloads instead of redirecting to /login', async () => {
    location.pathname = '/'
    client.defaults.adapter = respondWith(401, { code: 1008, message: 'Unauthorized' })
    await expect(get('/vaccines')).rejects.toBeDefined()
    expect(localStorage.getItem('token')).toBeNull()
    expect(location.href).toBe('/current')
    expect(location.reload).toHaveBeenCalledTimes(1)
  })

  it('on a public page without a token, does not reload (no loop)', async () => {
    localStorage.removeItem('token')
    location.pathname = '/vaccines/3'
    client.defaults.adapter = respondWith(401, { code: 1008 })
    await expect(get('/vaccines/3')).rejects.toBeDefined()
    expect(location.reload).not.toHaveBeenCalled()
  })

  it('does not redirect on 403', async () => {
    client.defaults.adapter = respondWith(403, { code: 1006 })
    await expect(get('/x')).rejects.toBeDefined()
    expect(location.href).toBe('/current')
  })
})
