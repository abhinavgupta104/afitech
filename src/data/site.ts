/**
 * Every company fact lives here once.
 *
 * The old site contradicted itself because the same claim was retyped into a
 * dozen Elementor widgets — "over 12 years" in seven places, "over 15 years" in
 * five. Anything a visitor reads about the company must be imported from this
 * file so that can't happen again.
 *
 * Values marked VERIFY are carried over from the old site or read off the ISO
 * certificate and still need the client to confirm them. See CONTENT-TODO.md.
 */

export const site = {
  name: 'AFI Technologies',
  legalName: 'AFI Technologies',
  url: 'https://afitechnologies.co.in',
  tagline: 'Membrane keypads, graphic overlays and PCB-backed switch panels, built to your drawing in Pune.',

  founded: 2011, // VERIFY — derived from the "15+ years" claim
  yearsExperience: 15, // VERIFY — old site said both 12 and 15

  phone: '+91 9309097161',
  phoneHref: '+919309097161',
  whatsapp: '919309097161',
  email: 'afitechnologies1@gmail.com', // VERIFY — a domain address reads better on quotes

  address: {
    // Full address as printed on the ISO 9001:2015 certificate. The old site
    // only ever showed "Kondhwa, Pune - 411048".
    line1: 'Floor No. 3, Godown No. 3, Alima Towers',
    line2: 'Punyadham Ashram Road, Burhani Industrial Estates',
    locality: 'Kondhwa',
    region: 'Maharashtra',
    city: 'Pune',
    postalCode: '411048',
    country: 'IN',
    countryName: 'India',
  },

  // Confirmed by the owner on 7 Dec 2026; the Google Business Profile matches.
  // Base.astro repeats it as openingHours for the structured data.
  hours: 'Monday to Saturday, 9:30am – 6:30pm IST',

  social: {
    youtube: 'https://www.youtube.com/@AFITechnologies',
    // VERIFY — currently a personal profile, not a company page
    linkedin: 'https://www.linkedin.com/in/afi-technologies-technologies-b6766132a/',
  },

  certification: {
    standard: 'ISO 9001:2015',
    number: '25UQLX26',
    body: 'Absolute Quality Certification Pvt. Ltd. (AQC)',
    accreditation: 'UAF / IAF',
    bodyCode: 'CB-MS-790143',
    iafCode: '19',
    registered: '2025-12-16',
    expires: '2028-12-15',
    surveillance: ['2026-11-16', '2027-11-16'],
    scope:
      'Manufacturing of membrane keypad, PCB based keypad, graphic overlay, connectors and wire harness.',
    verifyUrl: 'https://www.uafaccreditation.org',
  },

  /**
   * Search engine ownership tokens. Paste the content="" value of the meta tag
   * Google Search Console and Bing Webmaster Tools give you; an empty string
   * emits nothing. DNS verification works too and needs nothing here.
   */
  verification: {
    google: '',
    bing: '',
  },

  /** Headline figures. VERIFY all — carried over from the old counters. */
  stats: [
    { value: '1M+', label: 'Keypads delivered', note: 'Cumulative production to date' },
    { value: '100+', label: 'Customers served', note: 'Across nine industries' },
    { value: '15+', label: 'Years manufacturing', note: 'Building membrane switches since 2011' },
    { value: '20+', label: 'On the technical team', note: 'Design, tooling, printing and QC' },
  ],
} as const;

/**
 * Page titles. Google cuts a title off at roughly 60 characters, so the brand
 * is appended only when it still fits: a part number at the front of a cut-off
 * title is worth more than the company name at the end of a whole one. Google
 * shows the site name above the result anyway.
 */
const TITLE_MAX = 60;
export function withBrand(core: string): string {
  if (core.includes(site.name)) return core;
  const branded = `${core} | ${site.name}`;
  return branded.length <= TITLE_MAX ? branded : core;
}

/**
 * AFI's Google Business Profile listing. A `cid` link opens the listing itself
 * (reviews, hours, directions) rather than a search for the address, and the
 * structured data cites it to tie this site to that listing: there is an
 * unrelated "Afi Technologies, Inc." that search engines confuse it with.
 */
export const mapUrl = 'https://maps.google.com/?cid=15034585172282392945';

/**
 * Measurement, loaded by src/scripts/analytics.ts behind the cookie choice.
 * Both accounts belong to the business's Google account. An empty string
 * turns that tool off.
 */
export const analytics = {
  /** Google Analytics 4, property "afitechnologies.co.in". */
  ga4: 'G-KG2BJ7RG7B',
  /** Microsoft Clarity, project "AFI Technologies website". */
  clarity: 'zpe57f8lxp',
  /** Tags load only on this host, so previews and localhost are never counted. */
  host: 'afitechnologies.co.in',
} as const;

/** Where the quote form posts: public/api/quote.php, which emails site.email. */
export const quoteEndpoint = '/api/quote.php';

export const nav = [
  { label: 'Products', href: '/products/' },
  { label: 'Technical', href: '/technicals/' },
  { label: 'Industries', href: '/industries-we-serve/' },
  { label: 'About', href: '/about-us/' },
  { label: 'Quality', href: '/certificates/' },
  { label: 'Contact', href: '/contact-us/' },
] as const;

export const footerNav = [
  {
    title: 'Products',
    links: [
      { label: 'Non-tactile membrane keypads', href: '/non-tactile-membrane-keypad/' },
      { label: 'Tactile membrane keypads', href: '/tactile-membrane-keypad/' },
      { label: 'Embossed membrane keypads', href: '/embossed-membrane-keypad/' },
      { label: 'Graphic overlays', href: '/graphic-overlays/' },
      { label: 'PCB-backed keypads', href: '/pcb-backed-keypad/' },
      { label: 'CNC key sheets & overlays', href: '/cnc-key-sheets/' },
    ],
  },
  {
    title: 'Engineering',
    links: [
      { label: 'Technical specifications', href: '/technicals/' },
      { label: 'Industries we serve', href: '/industries-we-serve/' },
      { label: 'Manufacturing facility', href: '/infrastructure-facilities/' },
      { label: 'Quality & certification', href: '/certificates/' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About AFI Technologies', href: '/about-us/' },
      { label: 'Why choose us', href: '/why-us/' },
      { label: 'Contact', href: '/contact-us/' },
      { label: 'Request a quote', href: '/get-quote/' },
      { label: 'Privacy policy', href: '/privacy-policy/' },
    ],
  },
] as const;
