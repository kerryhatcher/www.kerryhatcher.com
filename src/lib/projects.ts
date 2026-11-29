/**
 * Projects listed at /projects/. Each gets its own page at /projects/<slug>/
 * that links out to the project's GitHub repo and/or website; project content
 * itself lives with the project, not here. To add one, append an entry.
 */
export interface ProjectLink {
  label: string;
  href: string;
}

export interface ProjectImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface ProjectFeature {
  title: string;
  text: string;
}

export interface ProjectFeatureGroup {
  group: string;
  items: ProjectFeature[];
}

export interface Project {
  slug: string;
  name: string;
  /** One line, used on the index and as the page's meta description. */
  tagline: string;
  /** Paragraphs shown on the project's page. */
  summary: string[];
  logo?: { src: string; alt: string };
  /** Shown as a carousel on the project's page. */
  screenshots?: ProjectImage[];
  /** A short, grouped feature list; the full list stays in the project's README. */
  features?: ProjectFeatureGroup[];
  /** Where the complete feature list lives (usually the README). */
  featuresMore?: ProjectLink;
  /** One-line install command shown under the summary. */
  install?: string;
  /** Upstream data or sources the project relies on, shown with links. */
  sources?: ProjectLink[];
  /** Short labels such as language, platform, license. */
  facts: string[];
  /** The first link is the primary one (usually the repo or live site). */
  links: ProjectLink[];
}

export const projects: Project[] = [
  {
    slug: 'rustywx',
    name: 'rustywx',
    tagline: 'A cross-platform desktop weather app that streams live NEXRAD Doppler radar.',
    summary: [
      'NEXRAD is the National Weather Service’s network of Doppler weather radars. rustywx is a desktop app, not a website: it pulls live NEXRAD Level II data directly from NOAA’s public AWS archive and draws it on a pannable, zoomable map.',
      'On top of the radar it layers live National Weather Service warning polygons, National Hurricane Center tropical guidance, and a local forecast. It needs no account and no API key.',
    ],
    logo: { src: '/assets/images/projects/rustywx/logo.svg', alt: 'rustywx cyclone mark' },
    screenshots: [
      {
        src: '/assets/images/projects/rustywx/screenshot-radar.webp',
        alt: 'rustywx showing live radar over the Southeast US with the NHC tropical-cyclone panel open',
        width: 1200,
        height: 897,
      },
      {
        src: '/assets/images/projects/rustywx/screenshot-forecast.webp',
        alt: 'rustywx forecast view: current conditions, 7-day outlook, and hourly rain chance',
        width: 1200,
        height: 894,
      },
    ],
    features: [
      {
        group: 'Radar',
        items: [
          { title: 'Live Level II data', text: 'Pulls the newest volume scans from the public unidata-nexrad-level2 S3 bucket and refreshes every 2 minutes by default.' },
          { title: 'Three products', text: 'Reflectivity, Velocity, and Spectrum Width on NWS-style color tables, with a tilt selector and a filter for wind-turbine and ground clutter.' },
        ],
      },
      {
        group: 'Warnings and tropical',
        items: [
          { title: 'NWS alerts', text: 'Tornado and severe-thunderstorm warning and watch polygons overlaid in real time.' },
          { title: 'Tropical guidance', text: 'National Hurricane Center tracks, forecast cones, wind probabilities, and graphics, with the full public advisory text.' },
        ],
      },
      {
        group: 'Forecast and controls',
        items: [
          { title: 'Local forecast', text: 'City search, current conditions, a 7-day outlook, and an hourly rain-chance chart.' },
          { title: 'Keyboard-driven', text: 'A full shortcut overlay; press ? in the app.' },
        ],
      },
    ],
    featuresMore: { label: 'Full feature list in the README', href: 'https://github.com/kerryhatcher/rustywx#readme' },
    install: 'cargo install rustywx',
    sources: [
      { label: 'NOAA NEXRAD on AWS', href: 'https://registry.opendata.aws/noaa-nexrad/' },
      { label: 'National Weather Service', href: 'https://www.weather.gov/' },
      { label: 'National Hurricane Center', href: 'https://www.nhc.noaa.gov/' },
    ],
    facts: ['Rust', 'Linux · macOS · Windows', 'AGPL-3.0'],
    links: [
      { label: 'GitHub repository', href: 'https://github.com/kerryhatcher/rustywx' },
      { label: 'crates.io', href: 'https://crates.io/crates/rustywx' },
      { label: 'Releases', href: 'https://github.com/kerryhatcher/rustywx/releases' },
    ],
  },
];
