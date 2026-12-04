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
  caption: string;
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
  overview: {
    introduction: string;
    audience: string;
    setting: string;
    exampleTitle: string;
    example: string;
    sections?: { title: string; paragraphs: string[] }[];
  };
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
    name: 'RustyWX',
    tagline: 'A cross-platform desktop weather app that streams live NEXRAD Doppler radar.',
    overview: {
      introduction: "Follow a storm on a map and see what the National Weather Service expects for your town.",
      audience: "People who follow US weather",
      setting: "A desktop app for Windows, macOS, or Linux",
      exampleTitle: "When rain is moving toward town",
      example: "Search for your city to see the chance of rain by the hour. Switch to the radar map to see where rain is falling now and whether your area is inside a weather warning. Both views use public weather data, and you can open them without an account.",
    },
    summary: [
      'RustyWX gets its radar scans from NEXRAD, the US network of Doppler weather radars. The desktop app reads Level II scans from NOAA’s public archive on AWS. You can move around the map and zoom in on your town.',
      'The map outlines areas under a weather warning. For tropical storms, it also shows the National Hurricane Center’s forecast path. You can look up a local forecast without an account or an access key.',
    ],
    logo: { src: '/assets/images/projects/rustywx/logo.svg', alt: 'RustyWX cyclone mark' },
    screenshots: [
      {
        src: '/assets/images/projects/rustywx/screenshot-radar.webp',
        alt: 'RustyWX showing live radar over the Southeast US with the NHC tropical-cyclone panel open',
        caption: "See the storm on the map alongside the tropical weather advisory.",
        width: 1200,
        height: 897,
      },
      {
        src: '/assets/images/projects/rustywx/screenshot-forecast.webp',
        alt: 'RustyWX forecast view: current conditions, 7-day outlook, and hourly rain chance',
        width: 1200,
        height: 894,
        caption: "Compare the week ahead with the chance of rain hour by hour.",
      },
    ],
    features: [
      {
        group: 'Read the radar map',
        items: [
          { title: 'Fresh scans', text: 'The app checks for new radar scans every two minutes by default.' },
          { title: 'Rain and wind', text: 'Switch views to see the strength of a radar echo, how fast rain is moving toward or away from the radar, or how much those speeds vary.' },
        ],
      },
      {
        group: 'Follow weather alerts',
        items: [
          { title: 'Watches and warnings', text: 'Outlined areas show where tornado or severe thunderstorm alerts apply.' },
          { title: 'Tropical storms', text: 'See the storm’s forecast path and the chance of strong winds, then read the National Hurricane Center’s full advisory.' },
        ],
      },
      {
        group: 'Find your forecast',
        items: [
          { title: 'Search by city', text: 'See current conditions, the seven-day forecast, and the chance of rain hour by hour.' },
          { title: 'Keyboard shortcuts', text: 'Press the question mark key in the app to see the available shortcuts.' },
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
  {
    slug: 'bessemer',
    name: 'Bessemer',
    tagline: 'See which Rust best practices your project follows and get a specific fix for each gap.',
    overview: {
      introduction: 'Does your Rust project follow best practices? Bessemer reads the project files and shows which checks pass. For each gap, you get a fix to try and a link to the guide behind it.',
      audience: 'Rust developers reviewing their own work, taking over a project, or helping a team agree on a standard',
      setting: 'In a project folder on your computer, or as an automatic check when someone proposes a change',
      exampleTitle: 'Will it still build the same way next month?',
      example: 'You hand a teammate an app that works on your laptop. A month later, they build it again. By then, one of the packages the app needs has changed. Rust has a file called Cargo.lock that records the exact versions you used. Bessemer checks whether the app includes that file. If it’s missing, the report gives you the command to create it and reminds you to save it with the project. For a project that only supplies a library to other programs, Bessemer skips that check.',
      sections: [
        {
          title: 'If someone finds a security problem, who do they tell?',
          paragraphs: [
            'Someone spots a flaw and wants to tell you in private. Where do they write? If your project lacks a security policy, Bessemer suggests adding a file called SECURITY.md. Give readers a private way to reach you and tell them when to expect a reply.',
            'Each finding links to the Rust project guide behind the rule. That gives a new maintainer somewhere to turn when the suggested fix is unfamiliar.',
          ],
        },
        {
          title: 'Decide what to improve first',
          paragraphs: [
            'On an unfamiliar project, start with the Baseline report. It shows which basic practices are already in place and which need attention. Once those are covered, the Hardened and Enterprise levels give you more demanding checks to work through. You can record an exception with a reason when a rule doesn’t fit.',
            'Make a fix and run the check again. Did the finding clear? Your team can also set a target level. If a proposed change drops the project below that level, the team sees it during review.',
          ],
        },
      ],
    },
    screenshots: [
      {
        src: "/assets/images/projects/bessemer/bessemer.webp",
        alt: "Bessemer reviewing a sample project and recommending an edit to Cargo.toml.",
        caption: "A report flags an outdated Rust edition and shows which setting to change.",
        width: 1100,
        height: 560,
      },
    ],
    summary: [
      'Bessemer groups its 48 rules into three levels called Baseline, Hardened, and Enterprise. Choose a target to see which fixes you still need.',
      'The check reads files offline. It does not run Cargo. The same files give the same report. You can read the results on screen or save them as JSON or SARIF for other tools.',
    ],
    install: 'cargo install bessemer --locked',
    facts: ['Rust', 'Offline', 'MIT'],
    links: [
      { label: 'GitHub repository', href: 'https://github.com/kerryhatcher/rusty-dev/tree/main/tools/bessemer' },
    ],
  },
  {
    slug: 'banger-readme',
    name: 'Banger Readme',
    tagline: 'Create an attractive guide that shows newcomers what your project does and how to try it.',
    overview: {
      introduction: 'Banger Readme helps you create attractive documentation for a project. It focuses on the README, the welcome page visitors usually see first on GitHub. Think of it as a short tour of what you made, who it helps, and how to get started.',
      audience: 'People sharing a project for the first time or giving an existing guide a fresh start',
      setting: 'In a supported AI writing and coding assistant, or on your own computer to review a draft',
      exampleTitle: 'Give a visitor something to picture',
      example: 'Suppose you’ve built a weather app. Someone following your link might have two questions right away. Can I see the radar for my town? How do I try it? Show a radar map with a town marked on it. Under the picture, tell readers how to find their own town when they open the app.',
      sections: [
        {
          title: 'From a blank page to a first draft',
          paragraphs: [
            'The Banger Readme add-on guides your AI assistant as it writes a first draft. For the weather app, ask it to open with the local radar view. Give the setup steps their own heading so readers can find them when they’re ready to try it.',
            'If you already have a draft, you can review it on your computer. Banger Readme checks it against more than 50 criteria and suggests specific edits in priority order. Pick an edit, revise the page, and check it again. This review works offline.',
          ],
        },
      ],
    },
    screenshots: [
      {
        src: "/assets/images/projects/banger-readme/readme.webp",
        alt: "README score and content checklist from Banger Readme.",
        caption: "A short sample guide earns points for its introduction. The report marks places to add a screenshot, instructions, and examples.",
        width: 1100,
        height: 560,
      },
    ],
    summary: [
      'The rmb command scores the page on your computer. It works offline without AI. Each failed check comes with a suggested edit. Teams can use the --check option to flag a low score during a build.',
      'It also ships a plugin and MCP server for Antigravity, Claude Code, and Pi, so a coding agent can write a README against the same criteria the scorer checks.',
    ],
    install: 'cargo install banger-readme',
    facts: ['Rust', 'Offline', 'MIT'],
    links: [{ label: 'GitHub repository', href: 'https://github.com/kerryhatcher/banger-readme' }],
  },
  {
    slug: 'cad-skills',
    name: 'CAD Skills',
    tagline: 'Design a circuit board or test how a part bends under load before you print it.',
    overview: {
      introduction: 'CAD Skills helps you design things you can hold in your hand. With an AI assistant, you can draw a part, test how it handles weight, or lay out a printed circuit board (PCB).',
      audience: 'Makers who build their own parts and electronics',
      setting: 'On your computer, with an AI assistant and design tools like KiCad',
      exampleTitle: 'Will the bracket bend?',
      example: 'Say you want to hang a speaker on the wall. Start with a model of the bracket. Tell the assistant where the screws hold it in place and where the speaker’s weight will press down. It can run a virtual load test and draw a color map showing where stress builds up. If the arm bends too much in the model, try a thicker arm. Run the same test again to see how much the change helps before you spend time and plastic on a print.',
      sections: [
        {
          title: 'How do you fit a circuit inside a night light?',
          paragraphs: [
            'A printed circuit board holds small parts and connects them with thin copper paths. To design one, start with a drawing that shows how the parts connect. CAD Skills helps your assistant work on that drawing and the board layout in KiCad.',
            'Take a night light. Its light needs to face the cover, its power plug needs to reach the edge, and its screw holes need to line up with the case. In KiCad, you can see how those pieces fit together. Once the layout is ready, CAD Skills can prepare the files a shop uses to make the board and place the parts.',
          ],
        },
      ],
    },
    screenshots: [
      {
        src: '/assets/images/projects/cad-skills/saved.webp',
        alt: 'KiCad board layout with two large mounting holes and a row of small electronic parts.',
        caption: 'In this KiCad example, the two large circles on the left mark screw holes. The power connector sits to their right. This view helps you check where the board will attach and where a plug will fit.',
        width: 1280,
        height: 718,
      },
    ],
    summary: [
      'CAD Skills includes eight tools you can use on their own. CadQuery builds a 3D model from measurements. To estimate how far the part will bend, the strength test divides the model into small pieces and works out how each piece moves under load. The result depends on the material, the load, and where you hold the part in place.',
      'PrusaSlicer turns a model into layers for a 3D printer. KiCad handles circuit boards. You can use the skills with Claude Code, Codex, Cursor, OpenCode, and other assistants.',
    ],
    install: 'npx skills add kerryhatcher/cad-skills',
    facts: ['Python', 'CadQuery · KiCad · PrusaSlicer', 'MIT'],
    links: [{ label: 'GitHub repository', href: 'https://github.com/kerryhatcher/cad-skills' }],
  },
  {
    slug: 'defenderemus',
    name: 'Defenderemus',
    tagline: 'A tool for network defenders to find outdated software, review SSH and TLS settings, and track fixes.',
    overview: {
      introduction: "See which computers need software updates or a closer look at their security settings.",
      audience: "People responsible for keeping computers and networks secure",
      setting: "On one computer, a local network, or a group of servers",
      exampleTitle: "During a routine security review",
      example: "Which machines still need an update? Are their remote connections set up safely? Defenderemus saves the findings on your computer. After you change a setting, compare the next report with the last one to see what you fixed.",
    },
    screenshots: [
      {
        src: "/assets/images/projects/defenderemus/dashboard.webp",
        alt: "Defenderemus dashboard showing an empty sample report database.",
        caption: "A new workspace starts with an empty audit history. This is where findings and comparisons appear after a review.",
        width: 1100,
        height: 560,
      },
    ],
    summary: [
      'Defenderemus audits a host, a Kubernetes cluster, or a local network. It checks software versions, workload image tags, service exposure, and SSH and TLS cryptography against NSA advisory PP-26-4956.',
      'Defenderemus keeps the reports in a local SQLite database. Read them in the desktop app or look them up by typing commands.',
    ],
    facts: ['Rust', 'Slint desktop app', 'AGPL-3.0'],
    links: [{ label: 'GitHub repository', href: 'https://github.com/kerryhatcher/defenderemus' }],
  },
  {
    slug: 'ferrisbar',
    name: 'FerrisBar',
    tagline: 'A Claude Code statusline renderer in Rust with a context gauge that warns before auto-compaction.',
    overview: {
      introduction: "See how much room remains in a conversation with Claude Code before it summarizes earlier messages.",
      audience: "People who use Claude Code for longer tasks",
      setting: "In the status bar of a Claude Code session",
      exampleTitle: "When a coding session runs long",
      example: "A long chat can fill the space Claude has for your messages and files. When that happens, Claude sums up earlier parts of the chat to make room. Watch the gauge below your conversation. It changes from green to yellow to orange, then blinks red as you get close to that point.",
    },
    screenshots: [
      {
        src: "/assets/images/projects/ferrisbar/status.webp",
        alt: "FerrisBar status line below a Claude Code conversation.",
        caption: "The strip beneath the conversation shows the current task, branch, and how much conversation space has been used.",
        width: 1304,
        height: 270,
      },
    ],
    summary: [
      'FerrisBar draws the strip below a Claude Code chat. It names the model, the task, the folder, and the Git branch you’re working on. You can also see the cost of the session.',
      'Claude Code calls the step that shortens the chat “auto-compaction.”',
    ],
    install: 'cargo install ferrisbar',
    facts: ['Rust', 'Apache-2.0'],
    links: [{ label: 'GitHub repository', href: 'https://github.com/kerryhatcher/ferrisbar' }],
  },
  {
    slug: 'nobotrs',
    name: 'NoBotRS',
    tagline: 'An offline Rust CLI for prose review and copyediting. Editing prompts, not authorship verdicts.',
    overview: {
      introduction: "Get a second read on English prose, with suggestions you can accept or leave on the page.",
      audience: "Writers and editors revising a draft",
      setting: "On your own computer, offline",
      exampleTitle: "When a sentence feels hard to follow",
      example: "Look at the word flagged in the screenshot. Would “use the new form” say the same thing? NoBotRS points to the word and explains why you might change it. If the sentence quotes someone, you have a good reason to keep their words.",
    },
    screenshots: [
      {
        src: "/assets/images/projects/nobotrs/prose.webp",
        alt: "NoBotRS editorial report with a vocabulary finding and suggested edit.",
        caption: "The editor flags “utilize” in a sample draft and explains when keeping the original word makes sense.",
        width: 1100,
        height: 390,
      },
    ],
    summary: [
      'NoBotRS checks English drafts for wording that may be hard to follow. Read each suggestion in context so the edit keeps the facts and still sounds like you.',
      'The report helps with editing. It cannot tell you who wrote a passage. The default version runs offline without access keys or model downloads. Teams can export the findings as JSON or SARIF for automated checks.',
    ],
    facts: ['Rust', 'Offline', 'MIT'],
    links: [{ label: 'GitHub repository', href: 'https://github.com/kerryhatcher/nobotrs' }],
  },
  {
    slug: 'hatos',
    name: 'HATOS',
    tagline: 'A Raspberry Pi 3 B operating system written in Rust, from its own bare-metal kernel up to a Wayland compositor and Slint launcher.',
    overview: {
      introduction: "What happens between switching on a Raspberry Pi and opening an app? HATOS is a small operating system, kernel included, that lets you explore those steps.",
      audience: "People curious about how operating systems work",
      setting: "Designed for the Raspberry Pi 3 B",
      exampleTitle: "Following a computer through startup",
      example: "Switch on the Pi and the HATOS kernel starts. HATOS starts the tools that run in the background, draws the windows, and shows the apps you can open. Choose Notes and you have a place to type. Open System Monitor and you can see how much memory is left.",
    },
    screenshots: [
      {
        src: "/assets/images/projects/hatos/launcher.webp",
        alt: "HATOS launcher with six application tiles.",
        caption: "Choose Notes to open a scratchpad, or System Monitor to see how much memory the Pi is using.",
        width: 1024,
        height: 768,
      },
      {
        src: "/assets/images/projects/hatos/monitor.webp",
        alt: "HATOS system monitor with CPU, memory, and filesystem readings.",
        caption: "The monitor shows temperature, CPU, memory, and storage readings.",
        width: 1024,
        height: 768,
      },
    ],
    summary: [
      'HATOS stands for HATcher Operating System. It runs on the Raspberry Pi 3 B, and Rust code covers every layer. A custom kernel talks to the hardware. Rust programs start services, draw windows, and connect the Pi to a network. You can sign in from another computer with SSH.',
      'On a real Pi, the kernel drives the HDMI screen, USB keyboard and mouse, wired and Wi-Fi networking, audio, the microSD card, and 1080p video playback. If you prefer, you can build HATOS with the Linux kernel instead. To test it, HATOS uses QEMU to act as a spare Pi, and it also has checks that run on a real board.',
    ],
    facts: ['Rust', 'Custom kernel', 'Raspberry Pi 3 B', 'GPL-3.0'],
    links: [{ label: 'GitHub repository', href: 'https://github.com/kerryhatcher/hatos' }],
  },
  {
    slug: 'gor',
    name: 'Gor',
    tagline: 'A fast, self-contained GitHub CLI written in Rust.',
    overview: {
      introduction: "Work with projects on GitHub by typing commands on your computer.",
      audience: "People who maintain software on GitHub",
      setting: "In a terminal on Windows, macOS, or Linux",
      exampleTitle: "When setting up a fresh computer",
      example: "Suppose you need a copy of a project on a machine that has no Git tools installed. With Gor, you can type a command to copy the project to that machine. You can also use it to look up reported problems, review proposed changes, and find releases.",
    },
    screenshots: [
      {
        src: "/assets/images/projects/gor/repository.webp",
        alt: "Gor displaying the public repository summary for its own project.",
        caption: "Here Gor looks up its own GitHub page. The report lists Rust as its language and main as the branch where most work comes together.",
        width: 1100,
        height: 395,
      },
    ],
    summary: [
      'Gor comes as a single program. It uses a Rust library called gitoxide to copy projects and fetch updates. You can run it without installing Git or OpenSSL.',
      'It covers repos, pull requests, issues, releases, workflows, and search, and works with GitHub Enterprise Server as well as github.com.',
    ],
    facts: ['Rust', 'Linux · macOS · Windows'],
    links: [{ label: 'GitHub repository', href: 'https://github.com/kerryhatcher/gor' }],
  },
  {
    slug: 'cherrypi',
    name: 'CherryPi',
    tagline: 'Pi, but a different flavor.',
    overview: {
      introduction: "CherryPi runs an AI assistant in a terminal, a window where you type commands. You can give the assistant a task and tools to carry it out.",
      audience: "Developers experimenting with AI assistants",
      setting: "Inside the CherryPi software",
      exampleTitle: "When an assistant needs to read a web page",
      example: "Say you want the assistant to read a public web page. In a CherryPi chat, it can use a tool called CherryPi Fetch to open the page. The tool sends the title and text back to the assistant so it can work with what the page says.",
    },
    screenshots: [
      {
        src: '/assets/images/projects/cherrypi/session.webp',
        alt: 'CherryPi chat with an empty message field and a ready indicator.',
        caption: 'Enter a task in the message field at the bottom. The conversation appears above it.',
        width: 1100,
        height: 560,
      },
    ],
    summary: [
      'CherryPi is written in Rust. Its chat screen shows the model and provider in use. Type /help to see the commands you can use in a session.',
    ],
    facts: ['Rust', 'MIT'],
    links: [{ label: 'GitHub repository', href: 'https://github.com/kerryhatcher/CherryPi' }],
  },
  {
    slug: 'cherrypi-fetch',
    name: 'CherryPi Fetch',
    tagline: 'A tool that humans and agents can use to fetch data from most public pages, even SPAs.',
    overview: {
      introduction: "Read the text of a public web page from another program, including text that appears after the page loads.",
      audience: "People building tools that need to read websites",
      setting: "From a terminal or inside another program",
      exampleTitle: "When a downloaded page looks empty",
      example: "Some websites send a mostly empty page first, then fill it with text in the browser. CherryPi Fetch lets that process run and returns the page title and visible words. It was built for CherryPi and can also be used on its own.",
    },
    screenshots: [
      {
        src: "/assets/images/projects/cherrypi-fetch/fetch.webp",
        alt: "Terminal showing the Example Domain title and text returned by CherryPi Fetch.",
        caption: "CherryPi Fetch opens a public example page and prints its title and a short excerpt.",
        width: 1100,
        height: 284,
      },
    ],
    summary: [
      'CherryPi Fetch uses Servo to open the page and run its scripts. You get the title and the text a visitor could read. You can type a command or call the tool from your own program. It runs without Chrome, Chromium, or V8.',
      'The tool started as part of CherryPi. Downloads are available for Linux, Windows, and Macs with Apple silicon.',
    ],
    install: 'cargo binstall cherrypi-fetch',
    facts: ['Rust', 'Servo', 'MIT'],
    links: [
      { label: 'GitHub repository', href: 'https://github.com/kerryhatcher/CherryPi-Fetch' },
      { label: 'Releases', href: 'https://github.com/kerryhatcher/CherryPi-Fetch/releases' },
    ],
  },
  {
    slug: 'skills',
    name: 'Skills',
    tagline: 'Universal AI agent skills, installable into Claude Code, Cursor, Codex, and many other agents.',
    overview: {
      introduction: "Give a coding assistant reusable instructions for tasks you expect to do more than once.",
      audience: "People who work with AI coding assistants",
      setting: "In Claude Code, Cursor, Codex, and other compatible assistants",
      exampleTitle: "When the same procedure comes up again",
      example: "Suppose a project keeps its passwords in an encrypted file. The sops-age skill gives your assistant instructions for working with that file. The next time you need to change a password, the assistant can follow the same steps.",
    },
    screenshots: [
      {
        src: "/assets/images/projects/skills/available.webp",
        alt: "Terminal listing the sheepdog and sops-age skills.",
        caption: "The skills installer lists the available instructions and describes what each one helps an assistant do.",
        width: 1100,
        height: 560,
      },
    ],
    summary: [
      'Use skills.sh to choose which instructions to install. Alongside sops-age, the collection includes sheepdog. It uses herdr-core to help divide work among several assistants.',
      'Two tools, TruffleHog and Trivy, check each change to the collection for exposed secrets.',
    ],
    install: 'npx skills add kerryhatcher/skills --list',
    facts: ['Shell · Markdown', 'MIT'],
    links: [{ label: 'GitHub repository', href: 'https://github.com/kerryhatcher/skills' }],
  },
];
