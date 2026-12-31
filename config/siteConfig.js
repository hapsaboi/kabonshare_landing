export const siteConfig = {
  name: 'KabonShare',
  tagline: 'Publish Once, Reach Everyone',
  description: 'Publish to Instagram, Facebook, Threads, TikTok, and YouTube from one platform. Mobile app, web dashboard, or developer API — schedule, manage, and grow your social presence effortlessly.',
  url: 'https://kabonshare.com',
  
  contact: {
    support: 'support@kabonshare.com',
    info: 'info@kabonshare.com',
    enterprise: 'support@kabonshare.com',
  },
  
  phone: '+234 812 435 4170',
  
  social: {
    twitter: 'https://x.com/kabonshare',
    instagram: 'https://www.instagram.com/kabonshare/',
    youtube: 'https://www.youtube.com/@kabonshare',
  },

  // Registered company name, used on About and anywhere the legal entity (rather
  // than the product) is being identified — payment-provider KYB reviews check
  // that the site names the same entity that holds the merchant account.
  legalName: 'KabonShare Limited',
  // CAC registration number. Named on About because a merchant review checks
  // that the site identifies the same registered entity as the account.
  registrationNumber: 'RC 9478291',

  address: {
    line1: '13A Hospital Road',
    line2: 'Yola North',
    city: 'Adamawa State',
    country: 'Nigeria'
  },
  
  dashboard: 'https://dashboard.kabonshare.com',

  // The demo booking page in our own NexOps organisation (Kabon Share).
  // Hours, length, questions and who takes the calls are edited there, under
  // CRM > Pipeline & forms > Booking pages; this site only draws it.
  booking: {
    api: process.env.BOOKING_API_URL || 'https://api.nexops-core.com/api/public/bookings',
    site: 'kabonshare.nexops-core.com',
    page: 'book-a-demo',
  },

  // Our jobs, from the same organisation. Written, approved, opened and closed
  // there, under Recruitment; this site only draws them. Public, because a
  // candidate's browser sends the application (and the CV) straight there.
  careers: {
    api: process.env.NEXT_PUBLIC_CAREERS_API_URL || 'https://api.nexops-core.com/api/public/careers',
    site: process.env.NEXT_PUBLIC_CAREERS_SITE || 'kabonshare.nexops-core.com',
  },
  
  api: {
    baseUrl: process.env.NEXT_PUBLIC_API_URL || 'https://api.kabonshare.com',
    docs: 'https://docs.kabonshare.com'
  }
}
