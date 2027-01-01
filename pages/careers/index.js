import Head from 'next/head'
import { FiArrowDown } from 'react-icons/fi'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import HiringSteps from '../../components/careers/HiringSteps'
import JobRows from '../../components/careers/JobRows'
import Seats from '../../components/careers/Seats'
import { getJobs } from '../../lib/careers'
import { siteConfig } from '../../config/siteConfig'

export async function getServerSideProps({ res }) {
  const data = await getJobs()
  if (data.state === 'unreachable') res.statusCode = 503
  return { props: { data } }
}

const title = `Careers - ${siteConfig.name}`
const description = 'Open jobs at KabonShare, the platform that publishes to every social network from one place.'

export default function Careers({ data }) {
  const jobs = data.jobs || []
  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href="https://kabonshare.com/careers/" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content="https://kabonshare.com/careers/" />
      </Head>

      <div className="min-h-screen bg-page text-body">
        <Navbar />
        <main className="pt-28 sm:pt-36 pb-20 sm:pb-32">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-x-16 gap-y-12 items-center">
              <div>
                <h1 className="font-display text-6xl sm:text-8xl font-extrabold tracking-[-0.045em] leading-[0.88] text-balance">{data.title || 'Work with us'}</h1>
                <p className="mt-7 text-lg sm:text-xl text-muted leading-relaxed max-w-xl whitespace-pre-line">
                  {data.intro || 'We build one place to publish to every social network. We are a small team, so what you do here shows.'}
                </p>
                {jobs.length > 0 && (
                  <a href="#jobs" className="mt-9 inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-primary text-white font-bold hover:brightness-110 transition">
                    {jobs.length === 1 ? 'See the open job' : `See ${jobs.length} open jobs`} <FiArrowDown aria-hidden="true" />
                  </a>
                )}
              </div>
              <Seats jobs={jobs} />
            </div>

            <section id="jobs" className="mt-24 sm:mt-32 scroll-mt-24">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-8">Open now</h2>
              {jobs.length > 0 ? <JobRows jobs={jobs} /> : (
                <p className="rounded-3xl border border-line bg-surface p-6 sm:p-10 text-lg text-body">
                  {data.state === 'unreachable'
                    ? 'We can’t show our jobs right now. Please try again in a few minutes.'
                    : data.noOpenings || 'We have no open jobs just now. Please look again soon.'}
                </p>
              )}
            </section>

            <section className="mt-24 sm:mt-32">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-10">How hiring works here</h2>
              <HiringSteps />
            </section>
          </div>
        </main>
        <Footer />
      </div>
    </>
  )
}
