import Link from 'next/link'
import { FiArrowRight } from 'react-icons/fi'

export const whereOf = (job) => [job.location, job.remote && 'Remote'].filter(Boolean).join(' · ')

/** Open jobs, one row each. */
export default function JobRows({ jobs }) {
  return (
    <ul className="border-t border-line">
      {jobs.map((job) => (
        <li key={job.slug} className="border-b border-line">
          <Link href={`/careers/${job.slug}`} className="group flex items-center justify-between gap-6 py-6">
            <span>
              <span className="block font-display text-xl sm:text-2xl font-bold text-body group-hover:text-primary transition-colors">{job.title}</span>
              <span className="mt-1.5 block text-sm text-muted">
                {[job.department, whereOf(job), job.type, job.pay].filter(Boolean).join(' · ')}
              </span>
            </span>
            <FiArrowRight className="shrink-0 text-xl text-muted group-hover:text-primary transition-colors" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
