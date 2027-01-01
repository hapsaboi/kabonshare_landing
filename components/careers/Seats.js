import Link from 'next/link'
import { FiFacebook, FiInstagram, FiPlus, FiYoutube } from 'react-icons/fi'
import { SiBluesky, SiLinkedin, SiPinterest, SiThreads, SiTiktok } from 'react-icons/si'
import { BsTwitterX } from 'react-icons/bs'

const NETWORKS = [FiInstagram, SiTiktok, FiYoutube, FiFacebook, SiThreads, BsTwitterX, SiLinkedin, SiBluesky, SiPinterest]

/**
 * The nine networks we publish to, and one seat left: the open job. The seat
 * goes to the job when there is one, to the list when there are several, and is
 * left empty when there are none.
 */
export default function Seats({ jobs }) {
  const seat = 'aspect-square rounded-2xl sm:rounded-[1.75rem] flex items-center justify-center'
  return (
    <div className="grid grid-cols-5 gap-2 sm:gap-4">
      {NETWORKS.map((Icon, i) => (
        <span key={i} aria-hidden="true" className={`${seat} border border-line bg-surface text-muted`}>
          <Icon className="text-2xl sm:text-5xl lg:text-3xl xl:text-[2.6rem]" />
        </span>
      ))}
      {jobs.length > 0 ? (
        <Link
          href={jobs.length === 1 ? `/careers/${jobs[0].slug}` : '#jobs'}
          aria-label={jobs.length === 1 ? `Your seat: ${jobs[0].title}` : 'Your seat: see the open jobs'}
          className={`${seat} group flex-col gap-1 bg-primary text-white transition-transform duration-300 hover:-translate-y-1 motion-reduce:transform-none`}
        >
          <FiPlus className="text-xl sm:text-4xl lg:text-2xl xl:text-3xl transition-transform duration-300 group-hover:rotate-90 motion-reduce:transform-none" aria-hidden="true" />
          <span className="font-display font-bold text-sm sm:text-2xl lg:text-base xl:text-xl leading-none">You</span>
        </Link>
      ) : (
        <span aria-hidden="true" className={`${seat} border-2 border-dashed border-line-strong`} />
      )}
    </div>
  )
}
