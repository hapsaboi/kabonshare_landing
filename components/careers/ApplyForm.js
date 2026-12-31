import { useRef, useState } from 'react'
import Link from 'next/link'
import { FiCheck, FiLoader, FiPaperclip } from 'react-icons/fi'
import { siteConfig } from '../../config/siteConfig'
import { track, EVENTS } from '../../lib/analytics'

/**
 * Apply for a job. The questions, the consent wording and whether a CV is
 * needed come from NexOps, and the browser sends the application straight
 * there, so a CV never passes through this site. NexOps checks everything.
 */
const { api, site } = siteConfig.careers
const CV_MAX = 5 * 1024 * 1024
const TOO_BIG = 'Your CV is larger than 5 MB. Please send a smaller file.'
const input = 'w-full px-4 py-3 rounded-xl bg-page border text-body placeholder-subtle outline-none focus:border-primary transition-colors'
const edge = (bad) => (bad ? 'border-rose-500' : 'border-line-strong')

function Label({ children, required }) {
  return <>{children}{!required && <span className="font-normal text-muted"> (optional)</span>}</>
}

function Field({ id, label, required, bad, long, ...rest }) {
  const Tag = long ? 'textarea' : 'input'
  return (
    <div>
      <label htmlFor={`ap-${id}`} className="block text-sm font-medium text-body mb-1.5"><Label required={required}>{label}</Label></label>
      <Tag id={`ap-${id}`} name={id} rows={long ? 5 : undefined} aria-required={required || undefined} aria-invalid={bad || undefined} className={`${input} ${edge(bad)}`} {...rest} />
    </div>
  )
}

function Question({ q, bad }) {
  const id = `q_${q.id}`
  if (q.kind !== 'yesno' && q.kind !== 'choice') {
    return <Field id={id} label={q.label} required={q.required} bad={bad} long={q.kind === 'long'} maxLength={q.kind === 'long' ? 3000 : 300} inputMode={q.kind === 'number' ? 'decimal' : undefined} />
  }
  return (
    <fieldset id={`ap-${id}`} tabIndex={-1} style={{ outline: 'none' }}>
      <legend className="block text-sm font-medium text-body mb-1.5"><Label required={q.required}>{q.label}</Label></legend>
      <div className="flex flex-wrap gap-2">
        {(q.kind === 'yesno' ? ['Yes', 'No'] : q.options).map((o) => (
          <label key={o} className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border bg-page text-sm text-body cursor-pointer has-[:checked]:border-primary ${edge(bad)}`}>
            <input type="radio" name={id} value={o} className="h-4 w-4 accent-primary" />{o}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Tick({ id, bad, children }) {
  return (
    <label className={`flex items-start gap-3 text-sm ${bad ? 'text-rose-500' : 'text-body'}`}>
      <input id={`ap-${id}`} name={id} type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-primary" />
      <span>{children}</span>
    </label>
  )
}

export default function ApplyForm({ job, form, src }) {
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null) // { text, field? }
  const [sent, setSent] = useState(false)
  const opened = useRef(Date.now())

  const wrong = (text, field) => {
    setError({ text, field })
    if (field) requestAnimationFrame(() => document.getElementById(`ap-${field}`)?.focus())
  }

  async function send(e) {
    e.preventDefault()
    if (file && file.size > CV_MAX) return wrong(TOO_BIG, 'cv')
    const given = new FormData(e.currentTarget)
    const out = new FormData()
    for (const k of ['name', 'email', 'phone', 'link', 'availableFrom', 'coverLetter', 'website']) out.append(k, given.get(k) || '')
    out.append('answers', JSON.stringify(Object.fromEntries(job.questions.map((q) => [q.id, given.get(`q_${q.id}`) || '']))))
    if (given.get('consent')) out.append('consent', 'true')
    if (given.get('keep')) out.append('keep', 'true')
    out.append('src', src)
    out.append('_waited', String(Date.now() - opened.current))
    if (file) out.append('cv', file)

    setBusy(true)
    setError(null)
    try {
      const r = await fetch(`${api}/${job.slug}?host=${encodeURIComponent(site)}`, { method: 'POST', body: out })
      const d = await r.json().catch(() => ({}))
      if (r.ok && d.ok) {
        setSent(true)
        track(EVENTS.JOB_APPLIED, { job: job.slug, source: src })
      } else wrong(r.status === 413 ? TOO_BIG : d.error || 'Your application was not sent. Please try again in a moment.', d.field)
    } catch {
      // It may have arrived before the answer was lost. Sending twice is safe:
      // NexOps keeps one application per person for each job.
      wrong('We lost the connection. Please check it and press Send again; you will not be counted twice.')
    }
    setBusy(false)
  }

  if (sent) {
    return (
      <div role="status" tabIndex={-1} ref={(el) => el?.focus()} style={{ outline: 'none' }}>
        <span className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center"><FiCheck size={22} aria-hidden="true" /></span>
        <h2 className="font-display text-2xl font-extrabold text-body mt-5">We have your application</h2>
        <p className="text-muted mt-2">Thank you. {form.tellReceived ? 'We have sent you an email with a link to follow it.' : 'We will write to you when there is news.'}</p>
        <Link href="/careers" className="mt-6 inline-block font-semibold text-primary hover:underline underline-offset-2">See all jobs</Link>
      </div>
    )
  }

  const bad = (k) => error?.field === k
  return (
    <>
      <h2 className="font-display text-2xl font-bold text-body mb-6">Apply for this job</h2>
      <form onSubmit={send} noValidate className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-5">
          <Field id="name" label="Full name" required bad={bad('name')} autoComplete="name" maxLength={120} />
          <Field id="phone" label="Phone" required bad={bad('phone')} type="tel" autoComplete="tel" maxLength={40} />
        </div>
        <Field id="email" label="Email" required bad={bad('email')} type="email" autoComplete="email" maxLength={200} />
        <div>
          <label htmlFor="ap-cv" className="block text-sm font-medium text-body mb-1.5"><Label required={form.cvRequired}>Your CV</Label></label>
          <div className={`relative flex items-center gap-3 px-4 py-3 rounded-xl border border-dashed bg-page focus-within:border-primary hover:border-primary transition-colors ${edge(bad('cv'))}`}>
            <FiPaperclip className="shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-body">{file ? file.name : 'Choose a file'}</span>
              <span className="block text-xs text-muted">PDF or Word, up to 5 MB</span>
            </span>
            <input id="ap-cv" type="file" accept=".pdf,.doc,.docx,application/pdf" onChange={(e) => setFile(e.target.files[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
          </div>
        </div>
        {job.questions.map((q) => <Question key={q.id} q={q} bad={bad(`q_${q.id}`)} />)}
        <Field id="coverLetter" label="Why this job?" long bad={bad('coverLetter')} maxLength={5000} />
        <div className="grid sm:grid-cols-2 gap-5">
          <Field id="link" label="A link to your work" bad={bad('link')} inputMode="url" maxLength={300} placeholder="LinkedIn, website, portfolio" />
          <Field id="availableFrom" label="When could you start?" bad={bad('availableFrom')} type="date" />
        </div>
        {/* People never see this; bots fill it in. */}
        <div aria-hidden="true" className="absolute left-[-9999px] w-px h-px overflow-hidden">
          <label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
        <Tick id="consent" bad={bad('consent')}>{form.consent}</Tick>
        {form.askKeep && <Tick id="keep">Keep my details for future jobs too (optional).</Tick>}
        {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-sm text-rose-500">{error.text}</p>}
        <button type="submit" disabled={busy} className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-primary text-white font-bold text-sm hover:brightness-110 transition disabled:opacity-60">
          {busy ? <><FiLoader className="animate-spin" aria-hidden="true" /> Sending…</> : 'Send my application'}
        </button>
      </form>
    </>
  )
}
