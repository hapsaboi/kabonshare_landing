import { siteConfig } from '../config/siteConfig'
import { renderMarkdown } from './blog'

/**
 * Our jobs, read from NexOps on the server (siteConfig.careers). Used only
 * inside getServerSideProps; nothing here ships to the browser.
 *
 * An answer is kept for a minute. When NexOps cannot be reached the last good
 * one is used, so a hiccup there never empties the page here.
 */
const { api, site } = siteConfig.careers
const FRESH_MS = 60_000
const SLUG = /^[a-z0-9-]{1,80}$/

const kept = new Map() // path -> { at, answer: { status, body } }

async function read(path) {
  const had = kept.get(path)
  if (had && Date.now() - had.at < FRESH_MS) return had.answer
  try {
    const r = await fetch(`${api}${path}?host=${encodeURIComponent(site)}`, { signal: AbortSignal.timeout(8_000) })
    const body = await r.json()
    // 404 and 410 are answers too: switched off, never there, or closed.
    if (!r.ok && ![404, 410].includes(r.status)) throw new Error(`HTTP ${r.status}`)
    const answer = { status: r.status, body }
    if (r.status !== 404) {
      if (kept.size > 200) kept.clear()
      kept.set(path, { at: Date.now(), answer })
    } else kept.delete(path)
    return answer
  } catch (err) {
    console.error(`careers: could not read ${path || '/'}:`, err.message)
    return had ? had.answer : null
  }
}

/** { state: 'ok', title, intro, noOpenings, jobs } | { state: 'off' } | { state: 'unreachable' } */
export async function getJobs() {
  const a = await read('')
  if (!a) return { state: 'unreachable' }
  if (a.status === 200 && a.body.jobs) return { state: 'ok', ...a.body }
  return { state: 'off' }
}

/** { state: 'live', job, form, posting } | { state: 'closed', title } | { state: 'none' } | { state: 'unreachable' } */
export async function getJob(slug) {
  if (!SLUG.test(slug || '')) return { state: 'none' }
  const a = await read(`/${slug}`)
  if (!a) return { state: 'unreachable' }
  if (a.status === 410) return { state: 'closed', title: a.body.title || 'this job' }
  if (a.status !== 200 || !a.body.job) return { state: 'none' }
  const { job, form, posting } = a.body
  const [description, requirements] = await Promise.all([html(job.description), html(job.requirements)])
  return { state: 'live', job: { ...job, description, requirements }, form, posting }
}

// NexOps keeps a line break inside a paragraph; markdown would join the lines.
const html = async (text) => (text ? (await renderMarkdown(text.replace(/([^\n])\n(?!\n)/g, '$1  \n'))).html : '')
