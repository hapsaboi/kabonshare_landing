import Link from 'next/link'
import { FiArrowRight } from 'react-icons/fi'

export const whereOf = (job) => [job.location, job.remote && 'Remote'].filter(Boolean).join(' · ')

/** The opening words of a job, before its first list or heading. */
const openingOf = (text) => {
  const first = String(text || '').split(/\n\s*\n/)[0].replace(/\s+/g, ' ').trim()
  return /^([-*#]|\d+\.)\s?/.test(first) ? '' : first
}

/** Open jobs, one card each. The whole card is the link. */
export default function JobRows({ jobs }) {
  return (
    <ul className="space-y-4">
      {jobs.map((job) => (
        <li key={job.slug}>
          <Link href={`/careers/${job.slug}`} className="group grid gap-x-12 gap-y-6 sm:grid-cols-[1fr_auto] sm:items-center rounded-3xl border border-line bg-surface p-6 sm:p-10 transition-colors hover:border-primary">
            <span className="min-w-0">
              <span className="block font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-none text-body">{job.title}</span>
              {openingOf(job.description) && <span className="mt-4 block text-muted leading-relaxed max-w-2xl line-clamp-3">{openingOf(job.description)}</span>}
              <span className="mt-6 flex flex-wrap gap-2">
                {[job.department, whereOf(job), job.type, job.pay].filter(Boolean).map((x) => (
                  <span key={x} className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium text-body">{x}</span>
                ))}
              </span>
            </span>
            <span className="flex items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-4 font-bold text-white sm:w-20 sm:h-20 sm:p-0 sm:rounded-full sm:text-3xl">
              <span className="sm:hidden">See the job</span>
              <FiArrowRight className="transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transform-none" aria-hidden="true" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
