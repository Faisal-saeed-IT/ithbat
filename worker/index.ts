import { isBook, merge, type Book } from '../src/merge'

type KV = { get(k: string): Promise<string | null>; put(k: string, v: string): Promise<void> }
type Env = { BOOKS?: KV; ASSETS: { fetch(r: Request): Promise<Response> } }

const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } })

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (new URL(req.url).pathname !== '/api/sync') return env.ASSETS.fetch(req)
    if (req.method !== 'POST') return reply({ error: 'method' }, 405)
    if (!env.BOOKS) return reply({ error: 'not-configured' }, 503)
    const code = req.headers.get('x-sync-code') ?? ''
    if (!/^[a-z2-9]{24}$/.test(code)) return reply({ error: 'code' }, 400)
    const raw = await req.text()
    if (raw.length > 8_000_000) return reply({ error: 'too-large' }, 413)
    let incoming: unknown
    try { incoming = JSON.parse(raw) } catch { return reply({ error: 'json' }, 400) }
    if (!isBook(incoming)) return reply({ error: 'data' }, 400)
    const saved = await env.BOOKS.get(code)
    const next = saved ? merge(JSON.parse(saved) as Book, incoming) : merge(incoming, incoming)
    const out = JSON.stringify(next)
    if (out !== saved) await env.BOOKS.put(code, out)
    return reply(next)
  },
}
