import Head from 'next/head'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import JobRows from '../../components/careers/JobRows'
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
        <main className="px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-20 sm:pb-28">
          <div className="max-w-4xl mx-auto">
            <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-[-0.04em] leading-[0.95]">{data.title || 'Work with us'}</h1>
            <p className="mt-6 text-lg text-muted leading-relaxed max-w-2xl whitespace-pre-line">
              {data.intro || 'We build one place to publish to every social network. We are a small team, so what you do here shows.'}
            </p>

            <section className="mt-14 sm:mt-20">
              {jobs.length > 0 ? (
                <>
                  <h2 className="font-display text-lg font-bold mb-5">{jobs.length === 1 ? 'One open job' : `${jobs.length} open jobs`}</h2>
                  <JobRows jobs={jobs} />
                </>
              ) : (
                <p className="rounded-2xl border border-line bg-surface p-6 sm:p-8 text-body">
                  {data.state === 'unreachable'
                    ? 'We can’t show our jobs right now. Please try again in a few minutes.'
                    : data.noOpenings || 'We have no open jobs just now. Please look again soon.'}
                </p>
              )}
            </section>
          </div>
        </main>
        <Footer />
      </div>
    </>
  )
}
