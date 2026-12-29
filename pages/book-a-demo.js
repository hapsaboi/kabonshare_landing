import Head from 'next/head'
import { FiCheck } from 'react-icons/fi'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import BookDemo from '../components/BookDemo'
import { siteConfig } from '../config/siteConfig'

const COVERED = [
  'Connecting your accounts, or a client’s without their password',
  'Planning, approving and scheduling posts for every platform',
  'Reading your analytics in one place',
  'Which plan fits, and what it costs',
]

const title = `Book a Demo - ${siteConfig.name}`
const description = 'See KabonShare in a free 30-minute online demo. Pick a time that suits you and bring your questions.'

export default function BookADemo() {
  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href="https://kabonshare.com/book-a-demo/" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content="https://kabonshare.com/book-a-demo/" />
      </Head>

      <div className="min-h-screen bg-page text-body">
        <Navbar />

        <main className="px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-20 sm:pb-28">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_minmax(0,34rem)] lg:grid-rows-[auto_1fr] gap-x-16 gap-y-8 items-start">
            <div>
              <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-[-0.04em] leading-[0.95]">
                See it with your own accounts in mind.
              </h1>
              <p className="mt-6 text-lg text-muted leading-relaxed max-w-md">
                A free 30-minute online demo with someone from our team. Tell us how you work and we&apos;ll show you the parts that matter to you.
              </p>
            </div>

            {/* Straight after the heading on a phone; the second column on a wide screen. */}
            <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2">
              <BookDemo />
            </div>

            <div>
              <ul className="space-y-3 max-w-md">
                {COVERED.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-body">
                    <FiCheck className="mt-1 shrink-0 text-primary" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-sm text-muted">
                Rather look around on your own?{' '}
                <a href={`${siteConfig.dashboard}/signup`} className="font-semibold text-primary hover:underline underline-offset-2">Start free</a>
              </p>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  )
}
