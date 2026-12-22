import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './crypto.ts';

export interface SyllabusModule {
  title: string;
  hours: string;
  topics: string[];
}

export interface CourseSeed {
  slug: string;
  name: string;
  description: string;
  fee: number;
  duration: string;
  mode: 'In-person' | 'Online' | 'Both';
  syllabus: SyllabusModule[];
}

const OFFICIAL_COURSES: CourseSeed[] = [
  {
    slug: 'full-stack-development',
    name: 'Full Stack Development',
    description:
      'End-to-end web application engineering covering semantic HTML, modern CSS, TypeScript, React, Node.js, REST APIs, and relational databases.',
    fee: 18500,
    duration: '16 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Chapter 01: Web Foundations & Semantic HTML5',
        hours: '20 Hours',
        topics: [
          'How browsers parse HTML, CSS & HTTP requests',
          'Semantic HTML5 landmarks, forms & validation attributes',
          'Tables, media embeds & accessible ARIA labels',
          'SEO meta tags & document structure best practices',
        ],
      },
      {
        title: 'Chapter 02: Modern CSS3, Flexbox, Grid & Tailwind',
        hours: '24 Hours',
        topics: [
          'Box model, positioning & responsive breakpoints',
          'Flexbox alignment patterns & multi-column CSS Grid',
          'Tailwind CSS utility workflow & design tokens',
          'Building mobile-first landing pages in the Computer Lab',
        ],
      },
      {
        title: 'Chapter 03: JavaScript ES2024 & TypeScript',
        hours: '28 Hours',
        topics: [
          'Closures, scope, promises, async/await & event loop',
          'DOM manipulation, events & browser Fetch API',
          'TypeScript interfaces, union types & generics',
          'Modular code organization & debugging with DevTools',
        ],
      },
      {
        title: 'Chapter 04: React Frontend Engineering',
        hours: '32 Hours',
        topics: [
          'Functional components, props & state management hooks',
          'useEffect, custom hooks & Context API architecture',
          'Client-side routing, protected pages & form validation',
          'Integrating REST APIs with loading & error handling',
        ],
      },
      {
        title: 'Chapter 05: Node.js, Express, SQL Databases & Deployment',
        hours: '36 Hours',
        topics: [
          'Express middleware, REST route design & input validation',
          'Relational database modeling with SQLite & PostgreSQL',
          'Salted password hashing (scrypt) & Bearer token auth',
          'Deploying full-stack apps to Vercel & cloud hosting',
        ],
      },
    ],
  },
  {
    slug: 'web-designing',
    name: 'Web Designing',
    description:
      'Practical visual interface design and responsive frontend craftsmanship using Figma, HTML5, CSS3, Tailwind CSS, and interactive prototyping.',
    fee: 9500,
    duration: '8 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Chapter 01: Design Principles, Color & Typography',
        hours: '12 Hours',
        topics: [
          'Visual hierarchy, spacing scales & alignment grids',
          'Color theory, contrast ratios (WCAG AA) & brand palettes',
          'Google Fonts pairing & readable body typography',
          'Analyzing real-world business websites',
        ],
      },
      {
        title: 'Chapter 02: Wireframing & UI Prototyping in Figma',
        hours: '16 Hours',
        topics: [
          'Frames, constraints & responsive auto-layout',
          'Reusable component libraries & variants',
          'Interactive click-through user flow prototypes',
          'Exporting SVG icons, assets & developer handoff specs',
        ],
      },
      {
        title: 'Chapter 03: HTML5 & Semantic Page Architecture',
        hours: '14 Hours',
        topics: [
          'Structuring headers, navbars, sections & footers',
          'Contact forms, input types & validation patterns',
          'Responsive images & SVG graphics integration',
          'Clean markup standards',
        ],
      },
      {
        title: 'Chapter 04: Responsive CSS3 & Tailwind Styling',
        hours: '18 Hours',
        topics: [
          'Flexbox navbars, card grids & CSS Grid layouts',
          'Hover transitions, subtle shadows & state styling',
          'Mobile, tablet & desktop media queries',
          'Tailwind CSS utility-first page builds',
        ],
      },
      {
        title: 'Chapter 05: Portfolio Capstone & Live Hosting',
        hours: '12 Hours',
        topics: [
          'Designing & coding a multi-page business website',
          'Cross-browser testing & mobile responsiveness audit',
          'Optimizing image assets & page speed',
          'Publishing live portfolio sites',
        ],
      },
    ],
  },
  {
    slug: 'digital-marketing',
    name: 'Digital Marketing',
    description:
      'Hands-on campaign strategy across Search Engine Optimization, Google Ads, Meta performance campaigns, analytics, and local business growth.',
    fee: 11000,
    duration: '10 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Chapter 01: Digital Marketing Strategy & Funnels',
        hours: '12 Hours',
        topics: [
          'Customer personas & buyer journey mapping',
          'Awareness, consideration & conversion funnels',
          'Competitor research & positioning analysis',
          'Landing page conversion essentials',
        ],
      },
      {
        title: 'Chapter 02: Search Engine Optimization (SEO)',
        hours: '18 Hours',
        topics: [
          'Keyword research & commercial search intent',
          'On-page SEO: titles, headings, schema & internal links',
          'Technical SEO: sitemaps, robots.txt & Core Web Vitals',
          'Local SEO & Google Business Profile ranking',
        ],
      },
      {
        title: 'Chapter 03: Google Ads & Search Engine Marketing',
        hours: '16 Hours',
        topics: [
          'Search campaign structure, ad groups & match types',
          'Writing high-CTR responsive search ads',
          'Bidding strategies, quality score & negative keywords',
          'Conversion tracking setup',
        ],
      },
      {
        title: 'Chapter 04: Social Media & Meta Ads Manager',
        hours: '18 Hours',
        topics: [
          'Instagram, Facebook, LinkedIn & YouTube content calendars',
          'Meta Pixel, custom audiences & lookalike targeting',
          'Lead generation forms & WhatsApp click-to-chat ads',
          'A/B creative testing & ROAS analysis',
        ],
      },
      {
        title: 'Chapter 05: Google Analytics (GA4) & Reporting',
        hours: '12 Hours',
        topics: [
          'GA4 traffic acquisition & event tracking',
          'UTM campaign tagging & attribution models',
          'Email & retention marketing automation',
          'Building monthly client performance reports',
        ],
      },
    ],
  },
  {
    slug: 'computer-basics',
    name: 'Computer Basics',
    description:
      'Foundational computer literacy designed for beginners: operating systems, file management, touch typing, safe internet usage, and digital productivity.',
    fee: 3500,
    duration: '4 Weeks',
    mode: 'In-person',
    syllabus: [
      {
        title: 'Chapter 01: Computer Hardware & Peripheral Setup',
        hours: '8 Hours',
        topics: [
          'CPU, RAM, SSD/HDD storage & motherboard overview',
          'Input/output devices, printers & USB drives',
          'Proper startup, shutdown & power safety habits',
          'Connecting monitors, keyboards & mice',
        ],
      },
      {
        title: 'Chapter 02: Windows Operating System & File Management',
        hours: '10 Hours',
        topics: [
          'Desktop, taskbar, Start menu & system settings',
          'Creating folders, copying, moving & zipping files',
          'Installing/uninstalling trusted software safely',
          'Managing storage & USB backups',
        ],
      },
      {
        title: 'Chapter 03: English & Telugu Typing Skills',
        hours: '10 Hours',
        topics: [
          'Home-row finger placement & posture',
          'Speed & accuracy drills for English keyboarding',
          'Essential keyboard shortcuts (Ctrl+C/V/Z/S/F)',
          'Introduction to Telugu phonetic & InScript typing',
        ],
      },
      {
        title: 'Chapter 04: Internet Browsing, Email & Cloud Storage',
        hours: '10 Hours',
        topics: [
          'Web browsers, tabs, bookmarks & PDF downloads',
          'Effective Google search techniques',
          'Creating & managing a professional Gmail account',
          'Google Drive file upload & link sharing',
        ],
      },
      {
        title: 'Chapter 05: Cyber Safety & Online Citizen Services',
        hours: '8 Hours',
        topics: [
          'Strong passwords & two-factor authentication (2FA)',
          'Spotting phishing links, OTP scams & fake calls',
          'Safe UPI & online banking awareness',
          'Accessing e-governance & educational portals',
        ],
      },
    ],
  },
  {
    slug: 'ms-office',
    name: 'MS Office',
    description:
      'Workplace mastery of Microsoft Word, Excel formulas and pivot tables, PowerPoint presentation design, and Outlook professional workflows.',
    fee: 4500,
    duration: '6 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Chapter 01: Microsoft Word Professional Documents',
        hours: '10 Hours',
        topics: [
          'Formatting styles, headings & table of contents',
          'Page margins, headers, footers & section breaks',
          'Designing tables, resumes & business letters',
          'Mail Merge for bulk letters & certificates',
        ],
      },
      {
        title: 'Chapter 02: Microsoft Excel Core & Formulas',
        hours: '14 Hours',
        topics: [
          'Worksheets, cell formatting & number types',
          'SUM, AVERAGE, COUNTIF, SUMIF & nested IF logic',
          'Text, Date & Logical worksheet functions',
          'Print scaling & freeze panes for large sheets',
        ],
      },
      {
        title: 'Chapter 03: Advanced Excel Lookups & Pivot Tables',
        hours: '14 Hours',
        topics: [
          'VLOOKUP, XLOOKUP & INDEX-MATCH lookups',
          'Data validation dropdowns & conditional formatting',
          'Building Pivot Tables & Pivot Charts',
          'Removing duplicates & cleaning CSV datasets',
        ],
      },
      {
        title: 'Chapter 04: Microsoft PowerPoint Presentations',
        hours: '10 Hours',
        topics: [
          'Slide Master templates & consistent layouts',
          'SmartArt diagrams, tables & embedded charts',
          'Clean transitions, speaker notes & presenter view',
          'Exporting decks to PDF & video',
        ],
      },
      {
        title: 'Chapter 05: Microsoft Outlook & Office Productivity',
        hours: '8 Hours',
        topics: [
          'Professional email formatting, CC/BCC & signatures',
          'Calendar invites, reminders & recurring meetings',
          'Inbox rules, folders & attachment management',
          'Cross-app integration between Word, Excel & PPT',
        ],
      },
    ],
  },
  {
    slug: 'tally',
    name: 'Tally',
    description:
      'Complete computerized accounting with TallyPrime: voucher entry, inventory control, GST billing, TDS returns, payroll, and financial reporting.',
    fee: 6500,
    duration: '8 Weeks',
    mode: 'In-person',
    syllabus: [
      {
        title: 'Chapter 01: Accounting Principles & TallyPrime Setup',
        hours: '12 Hours',
        topics: [
          'Golden rules of accounting & double-entry system',
          'Creating & configuring a company in TallyPrime',
          'Chart of accounts, primary groups & ledger creation',
          'Entering opening balances accurately',
        ],
      },
      {
        title: 'Chapter 02: Day-to-Day Voucher Entry & Banking',
        hours: '14 Hours',
        topics: [
          'Contra, Payment, Receipt & Journal vouchers',
          'Sales, Purchase, Debit Note & Credit Note entries',
          'Bill-wise party tracking & outstanding payables',
          'Cheque printing & Bank Reconciliation Statements (BRS)',
        ],
      },
      {
        title: 'Chapter 03: Inventory & Godown Management',
        hours: '12 Hours',
        topics: [
          'Stock groups, categories, units & stock items',
          'Multiple godowns & stock transfer entries',
          'Batch numbers, expiry dates & reorder levels',
          'Purchase order & sales order processing',
        ],
      },
      {
        title: 'Chapter 04: GST Billing, E-Invoicing & TDS',
        hours: '16 Hours',
        topics: [
          'Enabling GST & configuring HSN/SAC codes',
          'Intra-state (CGST/SGST) & inter-state (IGST) invoices',
          'Generating GSTR-1, GSTR-2B & GSTR-3B summaries',
          'TDS deduction, challan entry & compliance basics',
        ],
      },
      {
        title: 'Chapter 05: Payroll, Final Accounts & Data Security',
        hours: '12 Hours',
        topics: [
          'Employee attendance, pay heads & payslip generation',
          'Trial Balance, Profit & Loss A/c & Balance Sheet',
          'Cash flow, ratio analysis & audit exports',
          'TallyVault password security & backup/restore',
        ],
      },
    ],
  },
  {
    slug: 'hardware-and-networking',
    name: 'Hardware and Networking',
    description:
      'Practical PC assembly, motherboard diagnostics, OS installation, structured LAN cabling, router configuration, and network troubleshooting.',
    fee: 10500,
    duration: '10 Weeks',
    mode: 'In-person',
    syllabus: [
      {
        title: 'Chapter 01: PC Components & Architecture',
        hours: '14 Hours',
        topics: [
          'Motherboard chipsets, CPU sockets & power rails',
          'DDR4/DDR5 RAM, NVMe SSD & PSU wattage sizing',
          'ESD safety & multimeter voltage testing',
          'Laptop vs desktop internal teardown overview',
        ],
      },
      {
        title: 'Chapter 02: Desktop Assembly & BIOS/UEFI Diagnostics',
        hours: '16 Hours',
        topics: [
          'Step-by-step full PC build in the Computer Lab',
          'UEFI/BIOS settings, boot order & Secure Boot',
          'Beep codes, POST errors & thermal paste maintenance',
          'RAM & storage health stress testing',
        ],
      },
      {
        title: 'Chapter 03: OS Installation, Drivers & Recovery',
        hours: '14 Hours',
        topics: [
          'GPT/MBR disk partitioning & Windows/Linux setup',
          'Dual-boot configuration & chipset driver setup',
          'System restore points, disk cloning & data recovery',
          'Malware removal & workstation hardening',
        ],
      },
      {
        title: 'Chapter 04: Structured Cabling & LAN Fundamentals',
        hours: '16 Hours',
        topics: [
          'OSI 7-layer model & TCP/IP protocol suite',
          'IPv4 addressing, subnetting & CIDR notation',
          'Cat6 straight/crossover RJ45 crimping & testing',
          'Patch panels, managed switches & VLAN basics',
        ],
      },
      {
        title: 'Chapter 05: Routing, Wi-Fi Security & Troubleshooting',
        hours: '16 Hours',
        topics: [
          'Configuring SOHO routers, DHCP & DNS servers',
          'WPA3 Wi-Fi security, MAC filtering & port forwarding',
          'Network diagnostics: ping, tracert, ipconfig & nslookup',
          'Shared printers & office LAN setup project',
        ],
      },
    ],
  },
  {
    slug: 'c-programming',
    name: 'C',
    description:
      'Core procedural programming in C: control structures, functions, pointers, memory management, structures, and foundational algorithmic thinking.',
    fee: 5000,
    duration: '6 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Chapter 01: C Language Basics & Compilation',
        hours: '10 Hours',
        topics: [
          'GCC compilation pipeline & header files',
          'Variables, primitive data types & format specifiers',
          'Arithmetic, relational, logical & bitwise operators',
          'Standard input/output with scanf and printf',
        ],
      },
      {
        title: 'Chapter 02: Control Flow & Iterative Loops',
        hours: '10 Hours',
        topics: [
          'if-else ladders, nested conditions & switch-case',
          'for, while & do-while loop patterns',
          'break, continue & nested pattern printing drills',
          'Tracing dry-runs to eliminate off-by-one bugs',
        ],
      },
      {
        title: 'Chapter 03: Functions, Recursion & Storage Classes',
        hours: '12 Hours',
        topics: [
          'Function declarations, parameters & return values',
          'Call by value vs call by reference',
          'Recursive problem solving & call stack trace',
          'auto, static, extern & register storage classes',
        ],
      },
      {
        title: 'Chapter 04: Arrays, Strings & Pointers',
        hours: '14 Hours',
        topics: [
          '1D & 2D matrix operations & searching/sorting',
          'Null-terminated strings & string.h functions',
          'Pointer arithmetic, pointer-to-pointer & arrays',
          'Dynamic memory allocation (malloc, calloc, realloc, free)',
        ],
      },
      {
        title: 'Chapter 05: Structures, Unions & File Handling',
        hours: '12 Hours',
        topics: [
          'struct definitions, typedef & nested structures',
          'Arrays of structures & self-referential linked lists',
          'Unions, enums & preprocessor macros',
          'Reading/writing text and binary files with fopen/fread',
        ],
      },
    ],
  },
  {
    slug: 'cpp-programming',
    name: 'C++',
    description:
      'Object-oriented programming and Standard Template Library (STL) mastery in C++ for software engineering interviews and competitive coding.',
    fee: 6000,
    duration: '8 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Chapter 01: Modern C++ Foundations',
        hours: '10 Hours',
        topics: [
          'Namespaces, cin/cout streams & auto type inference',
          'References vs pointers & const correctness',
          'Function overloading & default arguments',
          'Inline functions & range-based loops',
        ],
      },
      {
        title: 'Chapter 02: Classes, Objects & Encapsulation',
        hours: '12 Hours',
        topics: [
          'Access specifiers (public, private, protected)',
          'Constructors, copy constructors & destructors',
          'this pointer, static members & friend functions',
          'RAII & dynamic memory safety in classes',
        ],
      },
      {
        title: 'Chapter 03: Inheritance & Polymorphism',
        hours: '14 Hours',
        topics: [
          'Single, multilevel & multiple inheritance',
          'Compile-time polymorphism & operator overloading',
          'Virtual functions, vtable & runtime polymorphism',
          'Abstract base classes & pure virtual interfaces',
        ],
      },
      {
        title: 'Chapter 04: Templates, Exception Handling & File Streams',
        hours: '10 Hours',
        topics: [
          'Function templates & generic class templates',
          'try, catch, throw & custom exception classes',
          'Smart pointers (unique_ptr, shared_ptr) overview',
          'ifstream & ofstream file I/O',
        ],
      },
      {
        title: 'Chapter 05: Standard Template Library (STL) & DSA Drills',
        hours: '16 Hours',
        topics: [
          'Containers: vector, deque, list, stack & queue',
          'Associative containers: map, unordered_map & set',
          'Iterators, custom comparators & sort algorithms',
          'Interview problem solving with time-complexity analysis',
        ],
      },
    ],
  },
  {
    slug: 'python',
    name: 'Python',
    description:
      'Versatile Python programming from core syntax and automation scripts to object-oriented design, data handling, and backend API scripting.',
    fee: 8500,
    duration: '8 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Chapter 01: Python Syntax, Variables & Control Logic',
        hours: '12 Hours',
        topics: [
          'Installing Python, VS Code & virtual environments',
          'Dynamic typing, strings, slicing & f-strings',
          'Conditionals, loops & clean indentation style',
          'Functions, *args, **kwargs & lambda expressions',
        ],
      },
      {
        title: 'Chapter 02: Core Data Structures & Comprehensions',
        hours: '12 Hours',
        topics: [
          'Lists, tuples, sets & dictionaries in depth',
          'List, set & dictionary comprehensions',
          'Iterators, generators & yield keyword',
          'Built-in map, filter, zip & enumerate utilities',
        ],
      },
      {
        title: 'Chapter 03: Object-Oriented Python & Modules',
        hours: '14 Hours',
        topics: [
          'Classes, __init__, dunder methods & dataclasses',
          'Inheritance, composition & polymorphism',
          'Exception handling (try/except/finally) & custom errors',
          'Packages, pip dependencies & modular codebases',
        ],
      },
      {
        title: 'Chapter 04: Files, Automation & External APIs',
        hours: '14 Hours',
        topics: [
          'Reading & writing CSV, JSON & Excel spreadsheets',
          'Automating file organization & email scripts',
          'Consuming REST APIs with the requests library',
          'SQLite database operations with sqlite3',
        ],
      },
      {
        title: 'Chapter 05: Data Analysis & Capstone Project',
        hours: '16 Hours',
        topics: [
          'NumPy arrays & vectorized calculations',
          'Pandas DataFrames: filtering, grouping & merging',
          'Basic visualization & report generation',
          'End-to-end Python automation capstone',
        ],
      },
    ],
  },
  {
    slug: 'angular-js',
    name: 'Angular JS',
    description:
      'Structured enterprise web application development using Angular components, TypeScript services, RxJS reactive streams, and form validation.',
    fee: 9000,
    duration: '8 Weeks',
    mode: 'Online',
    syllabus: [
      {
        title: 'Chapter 01: TypeScript & Angular CLI Workspace',
        hours: '12 Hours',
        topics: [
          'TypeScript classes, decorators & strict types',
          'Scaffolding projects with Angular CLI',
          'Understanding standalone components & modules',
          'Templates, interpolation & property/event binding',
        ],
      },
      {
        title: 'Chapter 02: Directives, Pipes & Component Communication',
        hours: '14 Hours',
        topics: [
          'Structural directives (@if, @for) & attribute directives',
          'Built-in & custom transformation pipes',
          '@Input, @Output & EventEmitter parent-child flows',
          'Component lifecycle hooks (ngOnInit, ngOnDestroy)',
        ],
      },
      {
        title: 'Chapter 03: Services, Dependency Injection & RxJS',
        hours: '16 Hours',
        topics: [
          'Injectable services & hierarchical DI',
          'Observables, Subjects & BehaviorSubjects',
          'RxJS operators: map, switchMap, debounceTime & catchError',
          'Consuming REST APIs via HttpClient',
        ],
      },
      {
        title: 'Chapter 04: Routing, Route Guards & Reactive Forms',
        hours: '14 Hours',
        topics: [
          'Router configuration, params & lazy-loaded routes',
          'Authentication route guards & HTTP interceptors',
          'Template-driven vs Reactive Forms & FormBuilder',
          'Custom synchronous & async validators',
        ],
      },
      {
        title: 'Chapter 05: Testing, Optimization & Deployment',
        hours: '12 Hours',
        topics: [
          'Unit testing components & services',
          'Change detection optimization & signals overview',
          'Production builds & environment configurations',
          'Deploying Angular SPA to Vercel',
        ],
      },
    ],
  },
  {
    slug: 'react-js',
    name: 'React JS',
    description:
      'Modern component-driven UI engineering with React 19, TypeScript, custom hooks, state management, REST integration, and Tailwind CSS.',
    fee: 9500,
    duration: '8 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Chapter 01: JSX, Components & Props Architecture',
        hours: '12 Hours',
        topics: [
          'Vite + React + TypeScript project setup',
          'JSX syntax, expressions & virtual DOM reconciliation',
          'Designing reusable UI components & typed props',
          'Conditional rendering & keyed list rendering',
        ],
      },
      {
        title: 'Chapter 02: State, Events & Core Hooks',
        hours: '14 Hours',
        topics: [
          'useState, immutable updates & controlled forms',
          'useEffect lifecycle, cleanup & avoiding race conditions',
          'useRef for DOM access & mutable values',
          'Memoization with useMemo & useCallback',
        ],
      },
      {
        title: 'Chapter 03: Custom Hooks, Context & Client Routing',
        hours: '14 Hours',
        topics: [
          'Extracting reusable logic into custom hooks',
          'Global state with Context API & useReducer',
          'Multi-page SPA navigation & URL parameters',
          'Role-based protected routes',
        ],
      },
      {
        title: 'Chapter 04: REST APIs, Error Handling & Tailwind UI',
        hours: '14 Hours',
        topics: [
          'Fetching, posting & updating backend resources',
          'Skeleton loaders, empty states & error banners',
          'Token-based auth headers & session handling',
          'Responsive Tailwind CSS dashboard layouts',
        ],
      },
      {
        title: 'Chapter 05: Production Build & Portfolio App',
        hours: '12 Hours',
        topics: [
          'Code splitting & bundle size checks',
          'Accessibility (ARIA, keyboard navigation, contrast)',
          'Building a complete multi-view React capstone',
          'Deploying to Vercel',
        ],
      },
    ],
  },
  {
    slug: 'canva',
    name: 'Canva',
    description:
      'Fast, high-impact graphic design for social media, business branding, print flyers, presentations, and short promotional reels in Canva.',
    fee: 4000,
    duration: '4 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Chapter 01: Canva Workspace, Grids & Typography',
        hours: '8 Hours',
        topics: [
          'Navigating templates, frames, grids & guides',
          'Font pairing, hierarchy & readable contrast',
          'Color palettes & visual balance principles',
          'Custom canvas dimensions for digital & print',
        ],
      },
      {
        title: 'Chapter 02: Brand Kits, Logos & Business Identity',
        hours: '8 Hours',
        topics: [
          'Creating logos, letterheads & visiting cards',
          'Setting up reusable Brand Kits & color swatches',
          'Consistent brand templates for teams',
          'Exporting transparent PNGs & print PDFs',
        ],
      },
      {
        title: 'Chapter 03: Social Media Creatives & Ads',
        hours: '10 Hours',
        topics: [
          'Instagram posts, carousels & story dimensions',
          'YouTube thumbnails with high click appeal',
          'WhatsApp promotional flyers & festive banners',
          'Product mockups & background removal tools',
        ],
      },
      {
        title: 'Chapter 04: Print Collateral & Pitch Presentations',
        hours: '8 Hours',
        topics: [
          'Tri-fold brochures, posters & event standees',
          'Bleed, margins & CMYK print-ready PDF exports',
          'Designing executive slide decks & infographics',
          'Charts & data callouts inside Canva',
        ],
      },
      {
        title: 'Chapter 05: Short Reels, Motion & Client Delivery',
        hours: '8 Hours',
        topics: [
          'Timeline editing, text animations & transitions',
          'Syncing background audio & captions for reels',
          'Creating shareable template links for clients',
          'Building a freelance Canva design portfolio',
        ],
      },
    ],
  },
];

let dbInstance: DatabaseSync | null = null;

function isServerlessRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

function resolveDbPath(): string {
  const customPath = process.env.DB_PATH?.trim();
  if (customPath) {
    return path.resolve(customPath);
  }
  if (isServerlessRuntime()) {
    return '/tmp/ssr-tech.db';
  }
  return path.resolve(process.cwd(), 'data/ssr-tech.db');
}

function openSqliteFile(dbPath: string, serverless: boolean): DatabaseSync {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  if (!serverless) {
    try {
      db.exec('PRAGMA journal_mode = WAL;');
    } catch {
      // Ignore if filesystem does not support WAL
    }
  }
  db.exec('PRAGMA foreign_keys = ON;');
  initializeSchema(db);
  seedDatabase(db);
  return db;
}

export function getDb(): DatabaseSync {
  if (dbInstance) {
    return dbInstance;
  }

  const serverless = isServerlessRuntime();
  const primaryPath = resolveDbPath();

  try {
    dbInstance = openSqliteFile(primaryPath, serverless);
    return dbInstance;
  } catch (err) {
    if (serverless && primaryPath !== '/tmp/ssr-tech.db') {
      console.warn(
        `DB_PATH "${primaryPath}" is not writable in serverless runtime; falling back to /tmp/ssr-tech.db:`,
        err instanceof Error ? err.message : String(err)
      );
      dbInstance = openSqliteFile('/tmp/ssr-tech.db', true);
      return dbInstance;
    }
    throw err;
  }
}

function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE,
      phone TEXT UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'admin')),
      student_type TEXT NOT NULL DEFAULT 'online' CHECK(student_type IN ('online', 'in_person')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      fee INTEGER NOT NULL,
      duration TEXT NOT NULL,
      mode TEXT NOT NULL CHECK(mode IN ('In-person', 'Online', 'Both')),
      syllabus_json TEXT NOT NULL,
      view_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      original_fee INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      paid_fee INTEGER NOT NULL,
      progress_pct INTEGER NOT NULL DEFAULT 0,
      completed_modules_json TEXT NOT NULL DEFAULT '[]',
      enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS memberships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      membership_code TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'expired', 'cancelled')),
      total_hours REAL NOT NULL DEFAULT 30,
      remaining_hours REAL NOT NULL DEFAULT 30,
      issued_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS membership_hours_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      membership_id INTEGER NOT NULL REFERENCES memberships(id) ON DELETE CASCADE,
      changed_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      delta_hours REAL NOT NULL,
      previous_hours REAL NOT NULL,
      new_hours REAL NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      payment_type TEXT NOT NULL CHECK(payment_type IN ('membership', 'course_enrollment')),
      reference_id INTEGER,
      amount INTEGER NOT NULL,
      discount_applied INTEGER NOT NULL DEFAULT 0,
      gateway TEXT NOT NULL DEFAULT 'mock_razorpay',
      gateway_payment_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'paid',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS student_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_id TEXT NOT NULL UNIQUE,
      user_agent TEXT NOT NULL DEFAULT '',
      ip_address TEXT NOT NULL DEFAULT '',
      login_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_heartbeat_at TEXT NOT NULL DEFAULT (datetime('now')),
      logged_out_at TEXT,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS institute_payment_settings (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      merchant_name TEXT NOT NULL DEFAULT 'SSR Technologies',
      merchant_upi_id TEXT NOT NULL DEFAULT '',
      bank_account_name TEXT NOT NULL DEFAULT 'SSR Technologies',
      bank_account_number TEXT NOT NULL DEFAULT '',
      bank_ifsc TEXT NOT NULL DEFAULT '',
      bank_name TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payment_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_ref TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      payment_type TEXT NOT NULL CHECK(payment_type IN ('membership', 'course_enrollment')),
      course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
      original_amount INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      payable_amount INTEGER NOT NULL,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('qr', 'upi', 'netbanking', 'card')),
      provider TEXT NOT NULL CHECK(provider IN ('razorpay_live', 'direct_upi', 'bank_transfer')),
      razorpay_order_id TEXT UNIQUE,
      razorpay_payment_id TEXT,
      utr_reference TEXT,
      payer_note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'created' CHECK(status IN ('created', 'pending_verification', 'paid', 'rejected', 'failed')),
      verified_by_admin_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      verification_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS admin_recovery_config (
      admin_user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      recovery_phone TEXT NOT NULL,
      recovery_key_hash TEXT NOT NULL DEFAULT '',
      failed_reset_attempts INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      phone TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const arcCols = db
    .prepare('PRAGMA table_info(admin_recovery_config)')
    .all() as Array<{ name: string }>;
  const arcNames = new Set(arcCols.map((c) => c.name));
  if (!arcNames.has('recovery_key_hash')) {
    db.exec("ALTER TABLE admin_recovery_config ADD COLUMN recovery_key_hash TEXT NOT NULL DEFAULT ''");
  }
  if (!arcNames.has('failed_reset_attempts')) {
    db.exec(
      'ALTER TABLE admin_recovery_config ADD COLUMN failed_reset_attempts INTEGER NOT NULL DEFAULT 0'
    );
  }
}

function seedDatabase(db: DatabaseSync): void {
  db.prepare(
    `INSERT OR IGNORE INTO institute_payment_settings
       (id, merchant_name, merchant_upi_id, bank_account_name, bank_account_number, bank_ifsc, bank_name)
     VALUES (1, ?, ?, ?, ?, ?, ?)`
  ).run(
    process.env.MERCHANT_NAME?.trim() || 'SSR Technologies',
    process.env.MERCHANT_UPI_ID?.trim() || '',
    process.env.BANK_ACCOUNT_NAME?.trim() || 'SSR Technologies',
    process.env.BANK_ACCOUNT_NUMBER?.trim() || '',
    (process.env.BANK_IFSC?.trim() || '').toUpperCase(),
    process.env.BANK_NAME?.trim() || ''
  );

  const courseCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM courses').get() as { cnt: number };
  if (courseCountRow.cnt === 0) {
    const insertCourse = db.prepare(
      `INSERT INTO courses (slug, name, description, fee, duration, mode, syllabus_json, view_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    OFFICIAL_COURSES.forEach((c, idx) => {
      insertCourse.run(
        c.slug,
        c.name,
        c.description,
        c.fee,
        c.duration,
        c.mode,
        JSON.stringify(c.syllabus),
        40 + (OFFICIAL_COURSES.length - idx) * 7
      );
    });
  } else {
    // Ensure existing official courses have the enriched 5-chapter + topics syllabus
    const selectBySlug = db.prepare('SELECT id, syllabus_json FROM courses WHERE slug = ?');
    const updateSyllabus = db.prepare('UPDATE courses SET syllabus_json = ? WHERE id = ?');
    for (const c of OFFICIAL_COURSES) {
      const existing = selectBySlug.get(c.slug) as { id: number; syllabus_json: string } | undefined;
      if (existing) {
        try {
          const parsed = JSON.parse(existing.syllabus_json);
          if (!Array.isArray(parsed) || parsed.length < 5) {
            updateSyllabus.run(JSON.stringify(c.syllabus), existing.id);
          }
        } catch {
          updateSyllabus.run(JSON.stringify(c.syllabus), existing.id);
        }
      }
    }
  }

  const studentCountRow = db
    .prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'student'")
    .get() as { cnt: number };

  if (studentCountRow.cnt === 0) {
    const samplePass = process.env.DEMO_STUDENT_PASSWORD?.trim() || 'Student@123';
    const insertStudent = db.prepare(
      `INSERT INTO users (name, email, phone, password_hash, role, student_type, created_at)
       VALUES (?, ?, ?, ?, 'student', ?, datetime('now', ?))`
    );

    const arjunResult = insertStudent.run(
      'Arjun Kumar',
      'arjun.kumar@ssrtech.edu',
      '9876543210',
      hashPassword(samplePass),
      'online',
      '-12 days'
    );
    const arjunId = Number(arjunResult.lastInsertRowid);

    const priyaResult = insertStudent.run(
      'Priya Reddy',
      'priya.reddy@ssrtech.edu',
      '9123456780',
      hashPassword(samplePass),
      'in_person',
      '-4 days'
    );
    const priyaId = Number(priyaResult.lastInsertRowid);

    const insertMembership = db.prepare(
      `INSERT INTO memberships (user_id, membership_code, status, total_hours, remaining_hours, issued_at, expires_at)
       VALUES (?, ?, 'active', 30, ?, datetime('now', '-10 days'), datetime('now', '+355 days'))`
    );
    const memRes = insertMembership.run(arjunId, 'SSR-M-000101', 24.5);
    const memId = Number(memRes.lastInsertRowid);

    db.prepare(
      `INSERT INTO membership_hours_log (membership_id, changed_by_user_id, delta_hours, previous_hours, new_hours, reason, created_at)
       VALUES (?, NULL, 30, 0, 30, 'Computer Lab Membership activated (₹500)', datetime('now', '-10 days'))`
    ).run(memId);

    db.prepare(
      `INSERT INTO membership_hours_log (membership_id, changed_by_user_id, delta_hours, previous_hours, new_hours, reason, created_at)
       VALUES (?, NULL, -5.5, 30, 24.5, 'Lab workstation practice — Full Stack API project', datetime('now', '-3 days'))`
    ).run(memId);

    db.prepare(
      `INSERT INTO payments (user_id, payment_type, reference_id, amount, discount_applied, gateway, gateway_payment_id, status, created_at)
       VALUES (?, 'membership', ?, 500, 0, 'mock_razorpay', 'pay_demo_mem_101', 'paid', datetime('now', '-10 days'))`
    ).run(arjunId, memId);

    const fullStack = db.prepare("SELECT id, fee FROM courses WHERE slug = 'full-stack-development'").get() as
      | { id: number; fee: number }
      | undefined;
    const reactCourse = db.prepare("SELECT id, fee FROM courses WHERE slug = 'react-js'").get() as
      | { id: number; fee: number }
      | undefined;
    const tallyCourse = db.prepare("SELECT id, fee FROM courses WHERE slug = 'tally'").get() as
      | { id: number; fee: number }
      | undefined;
    const officeCourse = db.prepare("SELECT id, fee FROM courses WHERE slug = 'ms-office'").get() as
      | { id: number; fee: number }
      | undefined;

    const insertEnrollment = db.prepare(
      `INSERT INTO enrollments (user_id, course_id, original_fee, discount_amount, paid_fee, progress_pct, completed_modules_json, enrolled_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`
    );
    const insertCoursePayment = db.prepare(
      `INSERT INTO payments (user_id, payment_type, reference_id, amount, discount_applied, gateway, gateway_payment_id, status, created_at)
       VALUES (?, 'course_enrollment', ?, ?, ?, 'mock_razorpay', ?, 'paid', datetime('now', ?))`
    );

    if (fullStack) {
      const discount = Math.round(fullStack.fee * 0.1);
      const paid = fullStack.fee - discount;
      const enr = insertEnrollment.run(arjunId, fullStack.id, fullStack.fee, discount, paid, 40, JSON.stringify([0, 1]), '-9 days');
      insertCoursePayment.run(arjunId, Number(enr.lastInsertRowid), paid, discount, 'pay_demo_fs_101', '-9 days');
    }
    if (reactCourse) {
      const discount = Math.round(reactCourse.fee * 0.1);
      const paid = reactCourse.fee - discount;
      const enr = insertEnrollment.run(arjunId, reactCourse.id, reactCourse.fee, discount, paid, 20, JSON.stringify([0]), '-5 days');
      insertCoursePayment.run(arjunId, Number(enr.lastInsertRowid), paid, discount, 'pay_demo_rj_102', '-5 days');
    }
    if (tallyCourse) {
      const enr = insertEnrollment.run(priyaId, tallyCourse.id, tallyCourse.fee, 0, tallyCourse.fee, 40, JSON.stringify([0, 1]), '-4 days');
      insertCoursePayment.run(priyaId, Number(enr.lastInsertRowid), tallyCourse.fee, 0, 'pay_demo_tl_201', '-4 days');
    }
    if (officeCourse) {
      const enr = insertEnrollment.run(priyaId, officeCourse.id, officeCourse.fee, 0, officeCourse.fee, 20, JSON.stringify([0]), '-2 days');
      insertCoursePayment.run(priyaId, Number(enr.lastInsertRowid), officeCourse.fee, 0, 'pay_demo_ms_202', '-2 days');
    }
  }
}

export function generateNextMembershipCode(db: DatabaseSync): string {
  const row = db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM memberships').get() as { maxId: number };
  const nextSeq = 101 + row.maxId;
  return `SSR-M-${String(nextSeq).padStart(6, '0')}`;
}
