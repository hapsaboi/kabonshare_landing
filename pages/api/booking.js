import { siteConfig } from '../../config/siteConfig'

/**
 * The demo booking page, passed through from NexOps.
 *
 * NexOps answers browsers only on its own websites, so this site asks on the
 * visitor's behalf. GET is the page and its free times; POST books one. Every
 * rule (free times, required fields, double bookings) is checked by NexOps.
 *
 * NexOps limits submissions per address, and from there every visitor looks
 * like this server. So one address is held to a few tries here, or a single
 * script could use up everyone's.
 */
const { api, site, page } = siteConfig.booking
const URL_ = `${api}/${page}?host=${site}`

const FRESH_MS = 20_000
const WINDOW_MS = 10 * 60_000
const MAX_TRIES = 4

let cached = null            // { at, body }
const tries = new Map()      // address -> times

// nginx's own word for who is calling; the last hop, because earlier ones are
// whatever the caller typed. Null when we cannot tell, and then nobody is held
// back: treating every visitor as one address would lock them all out.
function addressOf(req) {
  const ip = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()
  // Next fills x-forwarded-for with the caller it sees, which behind nginx is
  // this machine, sometimes written the IPv6 way (::ffff:127.0.0.1).
  const plain = String(ip || '').replace(/^::ffff:/i, '')
  return plain && plain !== '127.0.0.1' && plain !== '::1' ? plain : null
}

function tooMany(ip) {
  if (!ip) return false
  const now = Date.now()
  if (tries.size > 5000) tries.clear()
  const list = (tries.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  list.push(now)
  tries.set(ip, list)
  return list.length > MAX_TRIES
}

export const config = { api: { bodyParser: { sizeLimit: '20kb' } } }

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method === 'GET') {
    if (cached && Date.now() - cached.at < FRESH_MS) return res.status(200).json(cached.body)
    try {
      const r = await fetch(URL_, { signal: AbortSignal.timeout(10_000) })
      const d = await r.json()
      if (!r.ok || !d.page) return res.status(503).json({ code: 'UNAVAILABLE' })
      cached = { at: Date.now(), body: { page: d.page, days: d.days } }
      return res.status(200).json(cached.body)
    } catch (err) {
      console.error('booking: could not load free times:', err.message)
      return res.status(503).json({ code: 'UNAVAILABLE' })
    }
  }

  if (req.method === 'POST') {
    if (tooMany(addressOf(req))) {
      return res.status(429).json({ code: 'RATE_LIMITED', error: 'Too many tries just now. Please wait a few minutes.' })
    }
    cached = null
    try {
      const r = await fetch(URL_, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body && typeof req.body === 'object' ? req.body : {}),
        signal: AbortSignal.timeout(30_000),
      })
      return res.status(r.status).json(await r.json())
    } catch (err) {
      // It may have been booked before the answer was lost, so never say it was not.
      console.error('booking: no answer to a booking:', err.message)
      return res.status(502).json({ code: 'UNSURE' })
    } finally {
      cached = null
    }
  }

  res.setHeader('Allow', 'GET, POST')
  return res.status(405).json({ code: 'METHOD_NOT_ALLOWED' })
}
