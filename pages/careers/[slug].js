import Head from 'next/head'
import Link from 'next/link'
import { FiArrowLeft } from 'react-icons/fi'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import ApplyForm from '../../components/careers/ApplyForm'
import JobRows, { whereOf } from '../../components/careers/JobRows'
import { getJob, getJobs } from '../../lib/careers'
import { siteConfig } from '../../config/siteConfig'

// ?src= on a shared link says where a candidate came from; NexOps knows the
// words it accepts and treats anything else as the careers page.
const sourceOf = (v) => (typeof v === 'string' && /^[a-z-]{1,20}$/i.test(v) ? v.toLowerCase() : 'website')

export async function getServerSideProps({ params, query, res }) {
  const data = await getJob(params.slug)
  if (data.state === 'none') return { notFound: true }
  if (data.state === 'closed') {
    res.statusCode = 410
    return { props: { data, others: (await getJobs()).jobs || [] } }
  }
  if (data.state === 'unreachable') res.statusCode = 503
  return { props: { data, src: sourceOf(query.src) } }
}

const longDay = (d) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${d}T00:00:00Z`))
const PROSE = 'prose max-w-none text-body prose-headings:font-display prose-headings:text-body prose-strong:text-body prose-a:text-primary prose-li:marker:text-primary dark:prose-invert'

function Frame({ children }) {
  return (
    <div className="min-h-screen bg-page text-body">
      <Navbar />
      <main className="px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-20 sm:pb-28">
        <div className="max-w-6xl mx-auto">
          <Link href="/careers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-2"><FiArrowLeft aria-hidden="true" /> All jobs</Link>
          {children}
        </div>
      </main>
      <Footer />
    </div>
  )
}

const H1 = ({ children }) => <h1 className="mt-6 font-display text-4xl sm:text-6xl font-extrabold tracking-[-0.04em] leading-[1]">{children}</h1>

export default function Job({ data, src, others }) {
  if (data.state !== 'live') {
    const closed = data.state === 'closed'
    return (
      <>
        <Head><title>{`${closed ? 'Job closed' : 'Careers'} - ${siteConfig.name}`}</title><meta name="robots" content="noindex" /></Head>
        <Frame>
          <H1>{closed ? 'This job is no longer open' : 'We can’t show this job right now'}</H1>
          <p className="mt-6 text-lg text-muted max-w-2xl">
            {closed ? `We are not taking applications for ${data.title} any more. Thank you for your interest.` : 'Please try again in a few minutes.'}
          </p>
          {others?.length > 0 && <section className="mt-14 max-w-4xl"><h2 className="font-display text-lg font-bold mb-5">Open now</h2><JobRows jobs={others} /></section>}
        </Frame>
      </>
    )
  }

  const { job, form } = data
  const url = `${siteConfig.url}/careers/${job.slug}/`
  const title = `${job.title} - Careers at ${siteConfig.name}`
  const description = [`${job.title} at ${siteConfig.name}`, whereOf(job), job.type, job.pay].filter(Boolean).join(', ')
  // What Google for Jobs reads, under our own name and address.
  const posting = { ...data.posting, url, hiringOrganization: { '@type': 'Organization', name: siteConfig.name, sameAs: siteConfig.url, logo: `${siteConfig.url}/logo.png` } }
  const facts = [
    ['Where', whereOf(job)], ['Type', job.type], ['Pay', job.pay], ['Team', job.department],
    ['Places', job.openings > 1 && job.openings], ['Apply by', job.closingDate && longDay(job.closingDate)],
  ].filter(([, v]) => v)

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(posting).replace(/</g, '\\u003c') }} />
      </Head>
      <Frame>
        <H1>{job.title}</H1>
        <div className="mt-10 sm:mt-14 grid lg:grid-cols-[minmax(0,1fr)_18rem] gap-x-16 gap-y-10 items-start">
          <aside className="lg:col-start-2 lg:row-start-1 lg:sticky lg:top-28 rounded-2xl border border-line bg-surface p-6">
            <dl className="space-y-4">
              {facts.map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="font-semibold text-body">{v}</dd></div>)}
            </dl>
            <a href="#apply" className="mt-6 block text-center px-5 py-3 rounded-xl bg-primary text-white font-bold text-sm hover:brightness-110 transition">Apply for this job</a>
          </aside>
          <div className="lg:col-start-1 lg:row-start-1 space-y-12 min-w-0">
            {job.description && <section><h2 className="font-display text-2xl font-bold mb-4">The job</h2><div className={PROSE} dangerouslySetInnerHTML={{ __html: job.description }} /></section>}
            {job.requirements && <section><h2 className="font-display text-2xl font-bold mb-4">What we are looking for</h2><div className={PROSE} dangerouslySetInnerHTML={{ __html: job.requirements }} /></section>}
            <section id="apply" className="relative scroll-mt-28 rounded-2xl border border-line bg-surface p-5 sm:p-8"><ApplyForm job={job} form={form} src={src} /></section>
          </div>
        </div>
      </Frame>
    </>
  )
}
