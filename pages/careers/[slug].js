import Head from 'next/head'
import Link from 'next/link'
import { FiArrowDown, FiArrowLeft } from 'react-icons/fi'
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
// A lead paragraph, then each duty as its own ruled line.
const PROSE = `prose max-w-none text-body prose-p:text-lg prose-p:leading-relaxed prose-p:text-muted
  prose-headings:font-display prose-headings:text-body prose-strong:text-body prose-a:text-primary
  prose-ul:list-none prose-ul:p-0 prose-ul:my-8 prose-ul:border-t prose-ul:border-line [&>ul:first-child]:border-t-0 [&>ul:first-child>li:first-child]:pt-0 [&>ul:first-child>li:first-child]:before:top-2.5 [&>ul:last-child>li:last-child]:border-b-0 [&>ul:last-child>li:last-child]:pb-0
  [&_ul>li]:m-0 [&_ul>li]:relative [&_ul>li]:py-4 [&_ul>li]:pl-9 [&_ul>li]:border-b [&_ul>li]:border-line [&_ul>li]:text-lg [&_ul>li]:text-body
  [&_ul>li]:before:content-[''] [&_ul>li]:before:absolute [&_ul>li]:before:left-1 [&_ul>li]:before:top-[1.6rem] [&_ul>li]:before:w-2.5 [&_ul>li]:before:h-2.5 [&_ul>li]:before:rounded-full [&_ul>li]:before:bg-primary
  [&>*:first-child]:mt-0 [&>*:last-child]:mb-0`

const WRAP = 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'

function Frame({ children }) {
  return (
    <div className="min-h-screen bg-page text-body">
      <Navbar />
      <main className="pt-28 sm:pt-36">{children}</main>
      <Footer />
    </div>
  )
}

const Back = () => <Link href="/careers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-2"><FiArrowLeft aria-hidden="true" /> All jobs</Link>
const H1 = ({ children }) => <h1 className="mt-6 font-display text-5xl sm:text-8xl font-extrabold tracking-[-0.045em] leading-[0.9] text-balance">{children}</h1>

function Part({ title, html }) {
  return (
    <section className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-16 gap-y-6 py-14 sm:py-20 border-t border-line">
      <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">{title}</h2>
      <div className={PROSE} dangerouslySetInnerHTML={{ __html: html }} />
    </section>
  )
}

export default function Job({ data, src, others }) {
  if (data.state !== 'live') {
    const closed = data.state === 'closed'
    return (
      <>
        <Head><title>{`${closed ? 'Job closed' : 'Careers'} - ${siteConfig.name}`}</title><meta name="robots" content="noindex" /></Head>
        <Frame>
          <div className={`${WRAP} pb-20 sm:pb-32`}>
          <Back />
          <H1>{closed ? 'This job is no longer open' : 'We can’t show this job right now'}</H1>
          <p className="mt-6 text-lg text-muted max-w-2xl">
            {closed ? `We are not taking applications for ${data.title} any more. Thank you for your interest.` : 'Please try again in a few minutes.'}
          </p>
          {others?.length > 0 && <section className="mt-20"><h2 className="font-display text-3xl font-bold tracking-tight mb-8">Open now</h2><JobRows jobs={others} /></section>}
          </div>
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
        <div className={WRAP}>
          <Back />
          <H1>{job.title}</H1>
          <div className="mt-10 sm:mt-14 mb-14 sm:mb-20 flex flex-wrap items-center justify-between gap-x-12 gap-y-8">
            <dl className="flex flex-wrap gap-x-10 sm:gap-x-14 gap-y-5">
              {facts.map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="mt-0.5 text-lg font-semibold text-body">{v}</dd></div>)}
            </dl>
            <a href="#apply" className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-primary text-white font-bold hover:brightness-110 transition">Apply for this job <FiArrowDown aria-hidden="true" /></a>
          </div>
          {job.description && <Part title="The job" html={job.description} />}
          {job.requirements && <Part title="What we are looking for" html={job.requirements} />}
        </div>

        <section id="apply" className="bg-surface border-t border-line scroll-mt-16">
          <div className={`${WRAP} py-16 sm:py-24`}><ApplyForm job={job} form={form} src={src} /></div>
        </section>
      </Frame>
    </>
  )
}
