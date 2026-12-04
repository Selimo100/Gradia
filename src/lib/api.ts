import { problems } from '../locales/de-CH'

const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '') + '/api/v1'

export class ApiError extends Error {
  constructor(public status: number, public code: string) {
    super(problems[code] ?? problems.unknown)
  }
}

async function request(path: string, method = 'GET', body?: unknown, signal?: AbortSignal) {
  const headers: Record<string, string> = {}
  if (method !== 'GET') headers['X-Gradia-Request'] = '1'
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  let res: Response
  try {
    res = await fetch(base + path, {
      method, credentials: 'include', cache: 'no-store', signal, headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError(0, 'network')
  }
  if (!res.ok) {
    const problem = await res.json().catch(() => ({})) as { code?: string }
    const error = new ApiError(res.status, problem.code ?? (res.status === 401 ? 'session_required' : 'unknown'))
    if (res.status === 401 && error.code === 'session_required') window.dispatchEvent(new Event('gradia-session-ended'))
    throw error
  }
  return res
}
export async function api<T = void>(path: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<T> {
  const res = await request(path, method, body, signal)
  return res.status === 204 ? undefined as T : res.json()
}
export async function download(path: string, filename: string) {
  const objectUrl = URL.createObjectURL(await (await request(path)).blob())
  const link = document.createElement('a')
  link.download = filename
  link.href = objectUrl
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}
export function errorText(error: unknown) {
  return error instanceof ApiError ? error.message : problems.unknown
}
