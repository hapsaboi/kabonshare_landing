import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FiArrowLeft, FiCalendar, FiCheck, FiClock, FiDownload, FiLoader, FiUser, FiVideo } from 'react-icons/fi'
import { siteConfig } from '../config/siteConfig'
import { track, EVENTS } from '../lib/analytics'
import { getAttribution } from '../lib/analytics/attribution'

/**
 * Pick a day, pick a time, say who you are.
 *
 * The free times, questions and wording all come from the booking page in
 * NexOps (siteConfig.booking), through /api/booking. Times are in that page's
 * time zone, with the visitor's own underneath when it differs, because the
 * confirmation email uses the page's.
 */
const field = 'w-full px-4 py-3 rounded-xl bg-page border text-body placeholder-subtle outline-none focus:border-primary transition-colors'
// Focus moves to each step for screen readers. Inline, because the site-wide
// focus outline beats a class, and a ring round the whole step reads as an error.
const NO_RING = { outline: 'none' }
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const fmt = (iso, timeZone, opts) => new Intl.DateTimeFormat('en-GB', { timeZone, ...opts }).format(new Date(iso))
// A date with no time, read at noon UTC so that no time zone moves it.
const fmtDay = (date, opts) => fmt(`${date}T12:00:00Z`, 'UTC', opts)
const zoneName = (tz) => (tz === 'Africa/Lagos' ? 'West Africa Time' : tz.replace(/_/g, ' '))
const mondayFirst = (date) => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7

function calendarFile({ start, end, title, location, notes }) {
  const stamp = (d) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, '')
  const esc = (t) => String(t || '').replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\n/g, '\\n')
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KabonShare//Demo//EN', 'BEGIN:VEVENT',
    `UID:${stamp(start)}-demo@kabonshare.com`, `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${esc(title)}`,
    location && `LOCATION:${esc(location)}`, notes && `DESCRIPTION:${esc(notes)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n')
}

function Card({ children }) {
  return <div className="rounded-2xl border border-line bg-surface p-5 sm:p-8">{children}</div>
}

function Line({ icon: Icon, children }) {
  return (
    <p className="flex items-start gap-2.5 text-sm text-body">
      <Icon className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

function Field({ f, value, bad, onChange }) {
  const common = {
    id: `bk-${f.key}`, value: value || '', onChange: (e) => onChange(e.target.value), maxLength: f.max,
    autoComplete: f.auto || undefined, 'aria-invalid': bad || undefined, 'aria-required': f.required || undefined,
    className: `${field} ${bad ? 'border-rose-500' : 'border-line-strong'}`,
  }
  // NexOps words this hint for a business system, not for us.
  const hint = f.key === 'message' ? 'The platforms you use, how many brands you run, anything you want to see.' : f.placeholder || undefined

  if (f.type === 'checkbox') {
    return (
      <label className="flex items-start gap-3 text-sm text-body">
        <input id={common.id} type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 accent-primary" />
        {f.label}
      </label>
    )
  }
  return (
    <div>
      <label htmlFor={common.id} className="block text-sm font-medium text-body mb-1.5">
        {f.label}{!f.required && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {f.type === 'textarea' ? <textarea {...common} rows={3} placeholder={hint} />
        : f.type === 'select' ? (
          <select {...common} maxLength={undefined}>
            <option value="">Choose one</option>
            {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        )
        : <input {...common} type={f.type} placeholder={hint} />}
    </div>
  )
}

export default function BookDemo() {
  const [data, setData] = useState(null)      // { page, days }
  const [step, setStep] = useState('loading') // loading | unavailable | pick | details | booked
  const [day, setDay] = useState(null)
  const [slot, setSlot] = useState(null)
  const [values, setValues] = useState({})
  const [trap, setTrap] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)    // { text, field? }
  const [booked, setBooked] = useState(null)
  const shownAt = useRef(Date.now())
  const top = useRef(null)
  const here = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, [])

  const load = useCallback(async (keep) => {
    try {
      const r = await fetch('/api/booking/')
      if (!r.ok) throw new Error()
      const d = await r.json()
      const open = d.days.filter((x) => x.slots.length)
      setData(d)
      setDay(open.find((x) => x.date === keep)?.date || open[0]?.date || null)
      setStep('pick')
    } catch {
      setStep('unavailable')
    }
  }, [])
  useEffect(() => { load() }, [load])

  // Each step replaces the last, so bring its beginning back into view and
  // tell a screen reader where it now is.
  const go = (next) => {
    setStep(next)
    requestAnimationFrame(() => {
      const el = top.current
      if (!el) return
      el.focus({ preventScroll: true })
      if (el.getBoundingClientRect().top < 80) el.scrollIntoView({ block: 'start' })
    })
  }

  if (step === 'loading') {
    return <Card><div className="h-[420px] flex items-center justify-center text-muted" role="status"><FiLoader className="animate-spin mr-2" aria-hidden="true" /> Finding free times…</div></Card>
  }

  const { support } = siteConfig.contact
  if (step === 'unavailable') {
    return (
      <Card>
        <h2 className="font-display text-xl font-bold text-body">We can&apos;t show free times right now</h2>
        <p className="text-muted text-sm mt-2 leading-relaxed">
          Email <a className="font-semibold text-primary hover:underline" href={`mailto:${support}?subject=Demo%20request`}>{support}</a> with a day that suits you and we&apos;ll set it up.
        </p>
        <button type="button" onClick={() => { setStep('loading'); load() }} className="mt-5 px-5 py-2.5 rounded-xl border border-line-strong text-sm font-semibold text-body hover:border-primary transition-colors">Try again</button>
      </Card>
    )
  }

  const { page, days } = data
  const tz = page.timezone
  const time = (iso, zone = tz) => fmt(iso, zone, { hour: '2-digit', minute: '2-digit' })
  // Compared by the clock, not the name: Lagos and Douala are the same time.
  const away = (iso) => fmt(iso, here, { weekday: 'short', hour: '2-digit', minute: '2-digit' }) !== fmt(iso, tz, { weekday: 'short', hour: '2-digit', minute: '2-digit' })
  const yours = (iso) => {
    const otherDay = fmt(iso, here, { day: 'numeric' }) !== fmt(iso, tz, { day: 'numeric' })
    return `${otherDay ? `${fmt(iso, here, { weekday: 'short' })} ` : ''}${time(iso, here)}`
  }
  const when = (s) => `${fmt(s.start, tz, { weekday: 'long', day: 'numeric', month: 'long' })}, ${time(s.start)} to ${time(s.end)}`

  async function book(e) {
    e.preventDefault()
    const missing = page.fields.find((f) => f.required && !String(values[f.key] || '').trim())
    if (missing) {
      setError({ field: missing.key, text: `Please fill in “${missing.label}”.` })
      document.getElementById(`bk-${missing.key}`)?.focus()
      return
    }
    setBusy(true)
    setError(null)
    const attr = getAttribution()
    let status = 0
    let r = {}
    try {
      const res = await fetch('/api/booking/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values, start: slot.start, website: trap, _t: shownAt.current, _ref: window.location.href,
          _utm_source: attr.utm_source, _utm_medium: attr.utm_medium, _utm_campaign: attr.utm_campaign,
        }),
      })
      status = res.status
      r = await res.json()
    } catch { r = { code: 'UNSURE' } }
    setBusy(false)

    if (status === 200 && r.ok) {
      setBooked({ ...slot, ...r, end: r.end || slot.end })
      track(EVENTS.DEMO_BOOKED)
      go('booked')
    } else if (r.code === 'SLOT_TAKEN') {
      await load(day)
      setError({ text: 'Someone has just booked that time. Please choose another.' })
      go('pick')
    } else if (r.code === 'UNSURE') {
      setError({ text: `We lost the connection, so we can't tell if your booking went through. Check your email for a confirmation before trying again, or write to ${support}.` })
    } else {
      setError({ field: r.field, text: r.error || 'Your booking was not made. Please try again in a moment.' })
      if (r.field) document.getElementById(`bk-${r.field}`)?.focus()
    }
  }

  const problem = error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-sm text-rose-500 mb-5">{error.text}</p>

  if (step === 'booked') {
    const ics = calendarFile({ start: booked.start, end: booked.end, title: page.eventTitle, location: page.location, notes: booked.thankYou })
    return (
      <Card>
        <div ref={top} tabIndex={-1} style={NO_RING} className="scroll-mt-24" role="status">
          <span className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center"><FiCheck size={22} aria-hidden="true" /></span>
          <h2 className="font-display text-2xl font-extrabold text-body mt-5">{booked.thankYouHeading}</h2>
          <p className="text-muted mt-2">{booked.thankYou}</p>
          <div className="mt-6 space-y-2.5 rounded-xl border border-line bg-page p-4">
            <Line icon={FiCalendar}>{when(booked)} ({zoneName(tz)})</Line>
            {away(booked.start) && <Line icon={FiClock}>{yours(booked.start)} your time</Line>}
            {booked.hostName && <Line icon={FiUser}>With {booked.hostName}</Line>}
            {page.location && <Line icon={FiVideo}>{page.location}</Line>}
          </div>
          <a download="kabonshare-demo.ics" href={`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`}
            className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-line-strong text-sm font-semibold text-body hover:border-primary transition-colors">
            <FiDownload aria-hidden="true" /> Add to my calendar
          </a>
        </div>
      </Card>
    )
  }

  if (step === 'details') {
    return (
      <Card>
        <div ref={top} tabIndex={-1} style={NO_RING} className="scroll-mt-24">
          <button type="button" onClick={() => { setError(null); go('pick') }} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-2">
            <FiArrowLeft aria-hidden="true" /> Choose another time
          </button>
          <div className="mt-4 mb-6 space-y-2.5 rounded-xl border border-line bg-page p-4">
            <Line icon={FiCalendar}>{when(slot)}</Line>
            <Line icon={FiClock}>{page.durationMin} minutes, {zoneName(tz)}{away(slot.start) && ` (${yours(slot.start)} your time)`}</Line>
          </div>
          {problem}
          <form onSubmit={book} noValidate className="space-y-5">
            {page.fields.map((f) => (
              <Field key={f.key} f={f} value={values[f.key]} bad={error?.field === f.key} onChange={(v) => setValues((s) => ({ ...s, [f.key]: v }))} />
            ))}
            {/* People never see this; bots fill it in. */}
            <div aria-hidden="true" className="absolute left-[-9999px] w-px h-px overflow-hidden">
              <label>Leave this empty<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
            </div>
            <button type="submit" disabled={busy} className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-primary text-white font-bold text-sm hover:brightness-110 transition disabled:opacity-60">
              {busy ? <><FiLoader className="animate-spin" aria-hidden="true" /> Booking…</> : page.buttonLabel}
            </button>
          </form>
        </div>
      </Card>
    )
  }

  const current = days.find((d) => d.date === day)
  if (!current) {
    return (
      <Card>
        <h2 className="font-display text-xl font-bold text-body">Every time is taken</h2>
        <p className="text-muted text-sm mt-2">Email <a className="font-semibold text-primary hover:underline" href={`mailto:${support}?subject=Demo%20request`}>{support}</a> and we&apos;ll find a time for you.</p>
      </Card>
    )
  }
  const first = fmtDay(days[0].date, { month: 'short' })
  const last = fmtDay(days[days.length - 1].date, { month: 'short', year: 'numeric' })

  return (
    <Card>
      <div ref={top} tabIndex={-1} style={NO_RING} className="scroll-mt-24">
        {problem}
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 className="font-display text-lg font-bold text-body">Choose a day</h2>
          <p className="text-sm text-muted whitespace-nowrap">{last.startsWith(first) ? last : `${first} to ${last}`}</p>
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {WEEKDAYS.map((w) => <span key={w} aria-hidden="true" className="text-center text-xs font-medium text-muted pb-1">{w}</span>)}
          {days.map((d, i) => {
            const on = d.date === day
            const free = d.slots.length > 0
            return (
              <button key={d.date} type="button" disabled={!free} aria-pressed={on}
                aria-label={`${fmtDay(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}${free ? '' : ', no free times'}`}
                onClick={() => { setDay(d.date); setError(null) }}
                style={i === 0 ? { gridColumnStart: mondayFirst(d.date) + 1 } : undefined}
                className={`h-11 rounded-lg text-sm font-semibold tabular-nums transition-colors ${on ? 'bg-primary text-white' : free ? 'bg-page border border-line-strong text-body hover:border-primary' : 'text-subtle opacity-60 cursor-not-allowed'}`}>
                {fmtDay(d.date, { day: 'numeric' })}
              </button>
            )
          })}
        </div>

        <h3 className="mt-7 mb-3 font-display font-bold text-body" aria-live="polite">{fmtDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {current.slots.map((s) => (
            <button key={s.start} type="button" onClick={() => { setSlot(s); setError(null); go('details') }}
              className="min-h-[46px] py-2 rounded-lg border border-line-strong bg-page text-body text-sm font-semibold tabular-nums hover:border-primary hover:text-primary transition-colors">
              {time(s.start)}
              {away(s.start) && <span className="block text-xs font-normal text-muted">{yours(s.start)} yours</span>}
            </button>
          ))}
        </div>
        <p className="mt-5 text-xs text-muted">Times are in {zoneName(tz)}{away(current.slots[0].start) && ', with your own time underneath'}.</p>
      </div>
    </Card>
  )
}
