import type { SiteContent } from './model';

export const en: SiteContent = {
  lang: 'en',
  meta: {
    title: 'József Szabó – Full-stack PHP developer (Symfony, Angular, PostgreSQL)',
    description: 'József Szabó, full-stack PHP developer in Budapest: Symfony, Angular, TypeScript, PostgreSQL triggers and stored procedures, REST / SOAP APIs. Remote / hybrid.',
    ogLocale: 'en_US',
  },
  ui: {
    skip: 'Skip to content',
    navLabel: 'Sections',
    tabsLabel: 'Quick navigation',
    sections: { profile: 'Profile', experience: 'Experience', skills: 'Skills', projects: 'Projects', about: 'About', contact: 'Contact' },
    otherLanguage: 'Magyar',
    tags: 'Tags',
    theme: { label: 'Theme', auto: 'Auto', light: 'Light', dark: 'Dark', autoNote: 'Auto: follows your system (now {now})' },
    palette: {
      open: 'Search this CV',
      short: 'Search',
      placeholder: 'e.g. PHP, Selenium',
      empty: 'No match',
      close: 'Close',
      ask: 'Ask',
      thinking: 'Working on it',
      onDevice: 'Answered on this device. Nothing leaves your browser.',
      askFailed: 'No answer available. Search results are shown instead.',
    },
    egg: {
      title: 'Under the hood',
      intro: 'Measured live in your browser, right now.',
      version: 'Version',
      coverage: 'Test coverage, logic layer',
      requests: 'Requests',
      thirdParty: 'Third-party cookies',
      cookies: 'Cookies set by this page',
      transferred: 'Page size, compressed',
      scripts: 'JavaScript, compressed',
      dom: 'DOM nodes',
      lcp: 'Largest contentful paint',
      cls: 'Layout shift',
      framework: 'Framework',
      typescript: 'TypeScript',
      rendering: 'Rendering',
      renderingValue: 'Prerendered, hydrated',
      built: 'Build',
      tests: 'Tests',
      pagespeed: 'Test it on PageSpeed Insights',
      localStorage: 'Local storage',
      sessionStorage: 'Session storage',
      close: 'Close',
    },
  },
  hero: {
    name: 'József Szabó',
    role: 'Full-stack PHP developer · Symfony, Angular, PostgreSQL · QA',
    location: 'Budapest, Hungary',
    status: 'REMOTE / HYBRID',
    cta: 'Email me',
    portraitAlt: 'Black and white portrait of József Szabó',
  },
  profile: {
    paragraphs: [
      'I am a full-stack PHP developer in Budapest. I build web applications with Symfony on the server and Angular and TypeScript in the browser, and I follow the work down into PostgreSQL, where I write triggers and stored procedures and help design the schema underneath them.',
      'For more than three years I coordinated the development of a web platform in a GitLab CI/CD and RHEL environment: I organised the internal testing of what the external team delivered, and built the platform’s support site on my own.',
      'I came to development by way of testing. I started in IT in 2008 with data preparation and VBA, then spent several years as a software tester, writing automated tests in Selenium WebDriver and running user acceptance and exploratory testing. Since then I have refactored legacy PHP, built applications in Laravel and CodeIgniter, and for a few years looked after WordPress: a multisite of more than 200 sites, with themes I built for it.',
    ],
    hobbies: { label: 'Away from keyboard', cinema: 'Cinema', woods: 'Hiking in the woods', dog: 'Dogs', walk: 'Walks', pho: 'Pho soup', games: 'Video games' },
  },
  experience: {
    arc: 'Grid of years and skill families: the stronger the colour, the more skills of that family I used that year.',
  },
  skills: {
    groups: {
      backend: 'Back end',
      frontend: 'Front end',
      database: 'Databases',
      devops: 'DevOps / Infra',
      quality: 'Testing / QA',
      other: 'Other',
    },
  },
  projects: { open: 'GitHub' },
  about: {
    education: {
      heading: 'Education',
      items: ['Computer software operator (OKJ secondary vocational qualification), 2002–2007'],
    },
    languages: {
      heading: 'Languages',
      items: [
        'Hungarian: native',
        'English, technical reading: intermediate',
        'English, speaking and writing: basic',
      ],
    },
    award: {
      heading: 'Recognition',
      text: 'Received a public university’s “Person of the Academic Year” award (2016/17) for introducing the IT system that handles its research-grant applications and monitoring.',
    },
    soft: { label: 'Soft skills', team: 'Team player', comms: 'Communication', solo: 'Independence', detail: 'Attention to detail', solve: 'Problem solving', learn: 'Quick learner' },
    research: {
      heading: 'Writing',
      intro: 'I publish articles on dev.to about backend development, databases, and testing and quality assurance – all based on my own projects and experience.',
    },
  },
  contact: {
    workMode: 'REMOTE / HYBRID · Budapest',
  },
  items: {
    chamber: {
      title: 'Lead PHP developer',
      org: 'National professional chamber',
      points: [
        'Coordinated technical and development work on a web platform (Symfony back end, Angular front end) over a project of more than three years, including internal testing of what the external development team delivered.',
        'Fixed bugs and added features in the Symfony back end and the Angular front end, working within a GitLab CI/CD and RHEL environment.',
        'Worked with X.509-based authentication.',
        'Wrote, extended and optimised PostgreSQL queries, triggers and stored procedures, and agreed database design and infrastructure needs with internal colleagues.',
        'Set up CI/CD pipelines for a multi-container, multi-server environment, with zero-downtime releases.',
        'Owned quality assurance for the projects: SonarQube, end-to-end and unit tests, user acceptance testing and CI/CD. Also maintained a legacy Java and Go microservice environment.',
        'Most recently, coordinated the development and quality assurance of a multi-container web application running on Podman, and built the PostgreSQL procedures it needed.',
        'Built the platform’s support site on my own, in Symfony and Angular.',
        'Developed web applications for partner organisations, along with REST and SOAP API endpoints.',
        'Developed and maintained the organisation’s WordPress sites and intranet, refactored legacy PHP code, and advised other development projects as a technical expert.',
      ],
    },
    'uni-med': {
      title: 'PHP developer',
      org: 'Public medical university',
      points: [
        'Developed the university’s WordPress multisite, which served more than 200 sites and about 800 administrative users.',
        'Rebuilt the home page and the news section from the ground up, on both the front end and the back end.',
        'Built WordPress themes with SASS, Node, Gulp and Bootstrap 4, as well as small Laravel applications.',
      ],
    },
    welfare: {
      title: 'PHP developer',
      org: 'Government social-welfare directorate',
      points: [
        'Adapted SeedDMS, an open-source document management system running on Ubuntu, to the organisation’s workflows and permission model.',
      ],
    },
    'uni-admin': {
      title: 'IT expert',
      org: 'Public university (public administration)',
      points: [
        'Coordinated the development and testing of two web systems built by an external supplier.',
        'Acted as the supplier’s point of contact and checked the quality of its deliveries.',
        'Introduced the university’s internal research-grant application system and a system for monitoring government indicators, which supported the university’s expert work in an EU project.',
      ],
    },
    'health-inst': {
      title: 'Junior analyst',
      org: 'Public health-development institute',
      points: ['Prepared reports, wrote database queries and cleaned data for the expert work of an EU-funded project.'],
    },
    'edu-authority': {
      title: 'Software tester (QA)',
      org: 'National education office',
      points: ['Tested new releases of education-sector IT systems, partly through automated tests written in Selenium WebDriver.'],
    },
    'pricing-co': {
      title: 'Software tester (QA)',
      org: 'Online price-comparison company',
      points: ['Tested web software as part of an IT team of more than ten people, with Selenium WebDriver among other tools.'],
    },
    'edu-nonprofit': {
      title: 'IT assistant',
      org: 'Education-sector non-profit company',
      points: ['Prepared data for analysis, and built data-collection sheets and databases in Excel and Access, automated with VBA.'],
    },
    fuzzphony: {
      title: 'Fuzzphony',
      summary: 'My open-source search library for PHP and Symfony, built on PostgreSQL alone. It adds ranked full-text search that tolerates typos and ignores accents, with filters and a query language, and needs no Elasticsearch, Meilisearch or other external service. Existing tables stay as they are: the index lives in a separate table beside them. Built in an AI-agent-assisted workflow and held by many quality gates: extensive test suites, mutation testing, PHPStan at its highest level, Deptrac architecture rules and independent reviews.',
      points: [],
    },
    slimfony: {
      title: 'Slimfony',
      summary: 'An ultra-lightweight core for PHP microservices in FrankenPHP worker mode, built from a few Symfony components. The container and the routes are compiled at build time, and nothing is kept between requests. Secure by default: no error details leak out, and with authentication on (JWT), everything is denied until the caller is verified. PostgreSQL access is safe in a long-lived worker, and Prometheus metrics and health checks are built in.',
      points: [],
    },
    'cv-site': {
      title: 'This CV site',
      summary: 'This very site. Built in Angular, in English and Hungarian, with no external services and no tracking. Type check, lint, unit, end-to-end and accessibility tests run automatically on every change.',
      points: [],
    },
    audit: {
      title: 'Audit and administration systems',
      summary: 'Web applications for legal-compliance audits, where I worked out the business logic. The forms are built dynamically from about 400 questions of several types, with complex validation; the system evaluates the answers and generates DOCX documents from them. A simpler audit on the same model, written in CodeIgniter, has about 300 questions and its own rules for calculation and aggregation.',
      points: ['A project planning and registry system (Laravel 7, Bootstrap).', 'A registry of EU grants (Laravel 8, Backpack).'],
    },
    'gov-reporting': {
      title: 'Government indicator website',
      summary: 'An information site on government indicators, built in WordPress, which I designed, developed and ran until 2020. I also did the technical work behind one of the indicators, the average road distance to the nearest government service point outside the capital (2015–2019), and produced the print-ready 2019 report with PHP and TCPDF. The method and the calculation of some of the indicators are mine too, done with the Google Maps API.',
      points: [],
    },
    wordpress: {
      title: 'WordPress projects',
      summary: 'WordPress sites for several clients, which I built, tuned and kept running: caching, PHP 7 migrations, server moves, CDN setup and smaller front-end changes. Alongside them came a role-based knowledge and document base, other client-facing tools, and landing and presentation sites.',
      points: [],
    },
    'sport-programme': {
      title: 'National sport-promotion programme',
      summary: 'The online system of a national sport programme in higher education, which I built and ran. About 17,000 users had registered by the time the programme closed in 2016.',
      points: [],
    },
    surveys: {
      title: 'Questionnaire research',
      summary: 'Complete systems for questionnaire-based data collection, from the forms to the queries and statistical processing behind them, with basic use of IBM SPSS.',
      points: [],
    },
    'admissions-map': {
      title: 'Admission data visualisation',
      summary: 'An interactive map of higher-education admission data for 2009–2013, on which several dimensions could be shown as layers.',
      points: [],
    },
  },
};
