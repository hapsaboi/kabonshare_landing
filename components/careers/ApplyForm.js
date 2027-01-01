import { useCallback, useRef, useState } from 'react'
import Link from 'next/link'
import { FiCheck, FiLoader, FiUpload } from 'react-icons/fi'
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
const input = 'field-scheme w-full px-4 py-3.5 rounded-xl bg-page border text-body placeholder-subtle outline-none focus:border-primary transition-colors'
const edge = (bad) => (bad ? 'border-rose-500' : 'border-line-strong')

function Label({ children, required }) {
  return <>{children}{required !== null && !required && <span className="font-normal text-muted"> (optional)</span>}</>
}

function Field({ id, label, required, bad, long, ...rest }) {
  const Tag = long ? 'textarea' : 'input'
  return (
    <div>
      <label htmlFor={`ap-${id}`} className="block text-sm font-medium text-body mb-1.5"><Label required={required}>{label}</Label></label>
      <Tag id={`ap-${id}`} name={id} rows={long ? 4 : undefined} aria-required={required || undefined} aria-invalid={bad || undefined} className={`${input} ${edge(bad)}`} {...rest} />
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
          <label key={o} className={`relative min-w-[6rem] text-center px-5 py-3.5 rounded-xl border bg-page font-semibold text-body cursor-pointer transition-colors hover:border-primary has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary has-[:focus-visible]:ring-offset-2 ${edge(bad)}`}>
            <input type="radio" name={id} value={o} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />{o}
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

/** One part of the form: what it is about, then its fields. */
function Part({ title, note, children }) {
  return (
    <fieldset className="border-t border-line-strong pt-7">
      <legend className="float-left w-full font-display text-xl font-bold text-body">{title}</legend>
      {note && <p className="clear-both pt-1 text-sm text-muted">{note}</p>}
      <div className="clear-both pt-5 space-y-6">{children}</div>
    </fieldset>
  )
}

export default function ApplyForm({ job, form, src }) {
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null) // { text, field? }
  const [sent, setSent] = useState(false)
  const opened = useRef(Date.now())

  // The form is long and this is short, so bring the section's start back.
  const shown = useCallback((el) => {
    if (!el) return
    el.focus({ preventScroll: true })
    document.getElementById('apply')?.scrollIntoView({ block: 'start' })
  }, [])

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
      <div role="status" tabIndex={-1} ref={shown} style={{ outline: 'none' }}>
        <span className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center"><FiCheck size={22} aria-hidden="true" /></span>
        <h2 className="font-display text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] text-body mt-6">We have your application</h2>
        <p className="text-lg text-muted mt-4">Thank you. {form.tellReceived ? 'We have sent you an email with a link to follow it.' : 'We will write to you when there is news.'}</p>
        <Link href="/careers" className="mt-6 inline-block font-semibold text-primary hover:underline underline-offset-2">See all jobs</Link>
      </div>
    )
  }

  const bad = (k) => error?.field === k
  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-16 gap-y-10 items-start">
      <div className="lg:sticky lg:top-28">
        <h2 className="font-display text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-none text-body text-balance">Apply for this job</h2>
        <p className="mt-5 text-muted leading-relaxed max-w-sm">
          {job.questions.length > 0 ? 'Your details, your CV and a few questions.' : 'Your details and your CV.'} A person reads every application.
          {form.tellReceived && ' We will email you a link to follow yours.'}
        </p>
      </div>

      <form onSubmit={send} noValidate className="relative space-y-12">
        <Part title="About you">
          <Field id="name" label="Full name" required bad={bad('name')} autoComplete="name" maxLength={120} />
          <div className="grid sm:grid-cols-2 gap-6">
            <Field id="email" label="Email" required bad={bad('email')} type="email" autoComplete="email" maxLength={200} />
            <Field id="phone" label="Phone" required bad={bad('phone')} type="tel" autoComplete="tel" maxLength={40} />
          </div>
          <div>
            <label htmlFor="ap-cv" className="block text-sm font-medium text-body mb-1.5"><Label required={form.cvRequired}>Your CV</Label></label>
            <div className={`relative flex items-center gap-4 p-5 rounded-2xl border-2 bg-page focus-within:border-primary hover:border-primary transition-colors ${file ? 'border-solid' : 'border-dashed'} ${bad('cv') ? 'border-rose-500' : file ? 'border-primary' : 'border-line-strong'}`}>
              <span className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-xl ${file ? 'bg-primary text-white' : 'bg-surface text-primary'}`}>
                {file ? <FiCheck aria-hidden="true" /> : <FiUpload aria-hidden="true" />}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold text-body">{file ? file.name : 'Choose a file, or drop it here'}</span>
                <span className="block text-sm text-muted">{file ? 'Press to choose another' : 'PDF or Word, up to 5 MB'}</span>
              </span>
              <input id="ap-cv" type="file" accept=".pdf,.doc,.docx,application/pdf" onChange={(e) => setFile(e.target.files[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
            </div>
          </div>
        </Part>

        {job.questions.length > 0 && (
          <Part title="A few questions">
            {job.questions.map((q) => <Question key={q.id} q={q} bad={bad(`q_${q.id}`)} />)}
          </Part>
        )}

        <Part title="Anything else" note="All optional.">
          <Field id="coverLetter" label="Why this job?" required={null} long bad={bad('coverLetter')} maxLength={5000} />
          <div className="grid sm:grid-cols-2 gap-6">
            <Field id="link" label="A link to your work" required={null} bad={bad('link')} inputMode="url" maxLength={300} placeholder="LinkedIn, website, portfolio" />
            <Field id="availableFrom" label="When could you start?" required={null} bad={bad('availableFrom')} type="date" />
          </div>
        </Part>

        {/* People never see this; bots fill it in. */}
        <div aria-hidden="true" className="absolute left-[-9999px] w-px h-px overflow-hidden">
          <label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>

        <div className="border-t border-line-strong pt-7 space-y-4">
          <Tick id="consent" bad={bad('consent')}>{form.consent}</Tick>
          {form.askKeep && <Tick id="keep">Keep my details for future jobs too (optional).</Tick>}
          {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-sm text-rose-500">{error.text}</p>}
          <button type="submit" disabled={busy} className="!mt-8 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-9 py-4 rounded-2xl bg-primary text-white font-bold hover:brightness-110 transition disabled:opacity-60">
            {busy ? <><FiLoader className="animate-spin" aria-hidden="true" /> Sending…</> : 'Send my application'}
          </button>
        </div>
      </form>
    </div>
  )
}
