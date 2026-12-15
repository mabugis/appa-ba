export type BioSegment = string | { label: string; href: string };

export type ProjectId = 'bqwery' | 'smarthome' | 'fitmanager' | 'appa-ba';

export type ContactId = 'email' | 'github' | 'linkedin' | 'resume';

export interface TimelineItem {
  label: string;
  active: boolean;
  title: string;
  org: string;
  href?: string;
  period: string;
}

export interface SkillGroup {
  label: string;
  items: string[];
}

export interface ProjectLink {
  label: string;
  href: string;
}

export interface ProjectItem {
  id: ProjectId;
  name: string;
  period: string;
  description: string;
  tags: string[];
  isPrivate?: boolean;
  links?: ProjectLink[];
  imageAlt: string;
}

export interface ContactLink {
  id: ContactId;
  label: string;
  handle: string;
  href: string;
  external?: boolean;
}

export const SITE = {
  name: 'Mubarak Appa Bugis',
  title: 'appa.ba',
  description:
    'Software engineering, applied AI, embedded systems, and photography at appa.ba.',
  locale: 'en_US',
  ogImage: '/og-image.png',
  ogImageWidth: 2400,
  ogImageHeight: 1260,
  ogImageType: 'image/png',
  ogImageAlt: 'appa.ba - geometric pixel A monogram',
  email: 'mubarak@appa.ba',

  about: {
    subtitle: 'Sarajevo · Bosnia and Herzegovina',
    intro:
      "Hi, I'm a final-year bachelor's student majoring in Computer Science at the Faculty of Electrical Engineering, University of Sarajevo.",
    timeline: [
      {
        label: 'Now',
        active: true,
        title: 'B.Sc. Computer Science & Informatics',
        org: 'University of Sarajevo (ETF)',
        period: '2024 – Jul 2027 (expected)',
      },
      {
        label: 'Previously',
        active: false,
        title: 'Software Engineering Intern',
        org: 'Bosona Agency',
        href: 'https://bosona.agency/',
        period: 'Jul – Sep 2026',
      },
    ] satisfies TimelineItem[],
    bio: [
      [
        'I like working across the stack, especially on backend systems, databases, and shipping projects from idea to a running deployment. I am particularly interested in applied AI (like turning natural language into safe SQL or connecting LLM agents to hardware), developer tooling, and embedded systems.',
      ],
      [
        "I'm currently wrapping up my degree and open to software engineering roles where I can keep learning by building real products. Outside of tech, I enjoy ",
        { label: 'photography', href: '/photos' },
        ' - my current camera is an Olympus OM-D E-M10 Mark I.',
      ],
    ] satisfies BioSegment[][],
    skills: [
      {
        label: 'Languages',
        items: [
          'TypeScript / Javascript',
          'Python',
          'C#',
          'SQL',
          'Java',
          'C/C++',
          'HTML/CSS',
        ],
      },
      {
        label: 'Frameworks & Runtimes',
        items: [
          'Next.js',
          'NestJS',
          'FastAPI',
          'ASP.NET Core',
          'React',
          'Node.js',
          'JavaFX',
          'Tailwind CSS',
        ],
      },
      {
        label: 'Data & Infrastructure',
        items: [
          'Docker',
          'Prisma',
          'EF Core',
          'SQL Server',
          'PostgreSQL',
          'Oracle DB',
          'Git',
          'Cloudflare',
        ],
      },
    ] satisfies SkillGroup[],
  },

  projects: [
    {
      id: 'bqwery',
      name: 'Bqwery',
      period: 'Jul – Sep 2026',
      isPrivate: true,
      description:
        'During my internship, I worked full-stack on a text-to-SQL platform for querying databases in plain English. I built the schema explorer, OAuth authentication, and the FastAPI + Claude query compiler complete with safety checks and a playground for testing purposes.',
      tags: [
        'Next.js',
        'NestJS',
        'FastAPI',
        'PostgreSQL',
        'Prisma',
        'Claude API',
      ],
      links: [{ label: 'Bosona Agency', href: 'https://bosona.agency/' }],
      imageAlt: 'Bqwery sign-in page screenshot',
    },
    {
      id: 'smarthome',
      name: 'SmartHome Assistant',
      period: 'May – Jun 2026',
      description:
        'For our final Embedded Systems class project, we built a smart home system running an LLM agent on a Raspberry Pi to control ESP32 and Pico W devices in plain language. I handled the agent integration, MQTT communication, docs, and the live local web dashboard.',
      tags: [
        'Python',
        'MicroPython',
        'MCP',
        'MQTT',
        'Raspberry Pi',
        'LLM Hermes Agent',
      ],
      links: [
        { label: 'GitHub', href: 'https://github.com/mabugis/US-Projekat' },
        { label: 'YouTube', href: 'https://youtu.be/Cf1_btfAN7A' },
      ],
      imageAlt:
        'SmartHome Assistant hardware setup with Raspberry Pi Pico W, ESP32, and relay module',
    },
    {
      id: 'fitmanager',
      name: 'FitManager',
      period: 'Mar – Jun 2026',
      description:
        'A gym management web app for handling memberships, trainers, and bookings. For our group project, I was responsible for designing the ASP.NET Core MVC structure, role-based auth, and EF Core SQL database, and handled dockerizing and deploying it online.',
      tags: ['C#', 'ASP.NET Core', 'EF Core', 'SQL Server', 'Docker'],
      links: [
        { label: 'GitHub', href: 'https://github.com/mabugis/FitManager' },
        { label: 'Live', href: 'https://grupa3-tim3.onrender.com/' },
      ],
      imageAlt: 'FitManager live deployment screenshot',
    },
    {
      id: 'appa-ba',
      name: 'Appa.ba',
      period: '2026',
      isPrivate: false,
      description:
        'My latest project, built with Astro and deployed at the edge on Cloudflare.',
      tags: ['Astro', 'TypeScript', 'Cloudflare'],
      links: [{ label: 'GitHub', href: 'https://github.com/mabugis/appa-ba' }],
      imageAlt: 'Appa.ba geometric pixel A monogram',
    },
  ] satisfies ProjectItem[],

  contact: [
    {
      id: 'email',
      label: 'email',
      handle: 'mubarak@appa.ba',
      href: 'mailto:mubarak@appa.ba',
    },
    {
      id: 'github',
      label: 'github',
      handle: 'mabugis',
      href: 'https://github.com/mabugis',
      external: true,
    },
    {
      id: 'linkedin',
      label: 'linkedin',
      handle: 'mabugis',
      href: 'https://linkedin.com/in/mabugis',
      external: true,
    },
    {
      id: 'resume',
      label: 'resume',
      handle: 'resume',
      href: '/resume.pdf',
      external: true,
    },
  ] satisfies ContactLink[],

  giscus: {
    repo: 'mabugis/appa-ba-comments',
    repoId: 'R_kgDOWWCioQ',
    category: 'Announcements',
    categoryId: 'DIC_kwDOWWCioc4DNo8G',
    mapping: 'pathname',
    strict: '0',
    reactionsEnabled: '1',
    emitMetadata: '0',
    inputPosition: 'bottom',
    lang: 'en',
    loading: 'lazy',
  },
} as const;
