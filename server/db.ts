import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './crypto.ts';
import { getModuleQuiz } from './moduleQuizzes.ts';

export type ModuleLevel =
  | 'Beginner'
  | 'Foundation'
  | 'Intermediate'
  | 'Applied'
  | 'Advanced'
  | 'Capstone';

export interface SyllabusModule {
  title: string;
  level?: ModuleLevel;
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
      'End-to-end web application engineering from Beginner HTML/CSS to Advanced React, Node.js, REST APIs, SQL databases, authentication, and live cloud deployment.',
    fee: 18500,
    duration: '16 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Module 01: Web Foundations & Semantic HTML5',
        level: 'Beginner',
        hours: '20 Hours',
        topics: [
          'How browsers parse HTML, CSS & HTTP requests/status codes',
          'Semantic HTML5 landmarks (<header>, <nav>, <main>, <footer>)',
          'Forms, input types, validation attributes & label accessibility',
          'Tables, images, alt text & media embeds',
          'SEO meta tags, Open Graph & ARIA basics',
        ],
      },
      {
        title: 'Module 02: Modern CSS3, Flexbox, Grid & Tailwind',
        level: 'Foundation',
        hours: '24 Hours',
        topics: [
          'Box model (margin, padding, border) & CSS specificity',
          'Flexbox alignment patterns for navbars & cards',
          'CSS Grid for 2D responsive dashboard layouts',
          'Tailwind CSS utility workflow, breakpoints & design tokens',
          'Mobile-first responsive design practice in the Computer Lab',
        ],
      },
      {
        title: 'Module 03: JavaScript ES2024 & TypeScript',
        level: 'Intermediate',
        hours: '28 Hours',
        topics: [
          'Variables, scope, closures, hoisting & arrow functions',
          'Arrays & objects (map, filter, reduce, destructuring)',
          'Promises, async/await, Fetch API & event loop',
          'TypeScript interfaces, union types, generics & strict typing',
          'Modular ES code organization & DevTools debugging',
        ],
      },
      {
        title: 'Module 04: React Frontend Engineering',
        level: 'Applied',
        hours: '32 Hours',
        topics: [
          'Functional components, JSX, props & keyed list rendering',
          'useState, controlled forms & immutable state updates',
          'useEffect lifecycle, cleanup & API loading/error states',
          'Custom hooks, Context API & role-based route protection',
          'Building interactive dashboards & forms with Tailwind CSS',
        ],
      },
      {
        title: 'Module 05: Node.js, Express, Auth & SQL Databases',
        level: 'Advanced',
        hours: '32 Hours',
        topics: [
          'Express middleware pipeline & REST API design',
          'Relational schema modeling, joins, indexes & UNIQUE constraints',
          'Parameterized SQL queries to prevent SQL injection',
          'Password hashing (scrypt + salt) & Bearer token auth',
          'Server-side validation, error handling & payment webhooks',
        ],
      },
      {
        title: 'Module 06: Testing, Security & Production Deployment',
        level: 'Capstone',
        hours: '24 Hours',
        topics: [
          'Environment variables & keeping secrets strictly server-side',
          'Type checking (tsc --noEmit) & production build optimization',
          'Database indexing, query tuning & API health checks (/api/health)',
          'Git workflows & deploying full-stack apps to Vercel/cloud',
          'End-to-end capstone project & technical interview prep',
        ],
      },
    ],
  },
  {
    slug: 'web-designing',
    name: 'Web Designing',
    description:
      'Complete visual interface and responsive web design journey from Beginner color/typography foundations to Advanced design systems and live client websites.',
    fee: 9500,
    duration: '8 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Module 01: Design Principles, Color & Typography',
        level: 'Beginner',
        hours: '12 Hours',
        topics: [
          'Visual hierarchy, spacing scales & alignment grids',
          'Color theory, WCAG contrast ratios & brand palettes',
          'Google Fonts pairing & readable body typography',
          'Effective whitespace & scannable page composition',
          'Analyzing modern business websites',
        ],
      },
      {
        title: 'Module 02: Wireframing & UI Prototyping in Figma',
        level: 'Foundation',
        hours: '16 Hours',
        topics: [
          'Low-fidelity wireframes & user flow planning',
          'Figma frames, constraints & responsive Auto Layout',
          'Reusable component libraries & state variants',
          'Interactive click-through prototypes',
          'SVG/WebP asset export & developer handoff specs',
        ],
      },
      {
        title: 'Module 03: HTML5 & Semantic Page Architecture',
        level: 'Intermediate',
        hours: '14 Hours',
        topics: [
          'Structuring headers, navbars, sections & footers',
          'Accessible heading hierarchy (single <h1> outline)',
          'Contact forms, input types & connected <label> tags',
          'Responsive images with proper alt attributes',
          'Clean semantic markup standards',
        ],
      },
      {
        title: 'Module 04: Responsive CSS3 & Tailwind Styling',
        level: 'Applied',
        hours: '16 Hours',
        topics: [
          'Flexbox navbars, card grids & CSS Grid layouts',
          'CSS units (rem, %, vw/vh) & fluid typography',
          'Hover transitions, subtle shadows & object-fit images',
          'Mobile, tablet & desktop media queries',
          'Tailwind CSS utility-first responsive builds',
        ],
      },
      {
        title: 'Module 05: Design Systems, Micro-Interactions & UX Polish',
        level: 'Advanced',
        hours: '14 Hours',
        topics: [
          'Building scalable tokens, palettes & UI component kits',
          'Micro-interactions, focus-visible states & keyboard navigation',
          'Core Web Vitals: preventing Cumulative Layout Shift (CLS)',
          'Dark/light theme balance & primary CTA prominence',
          'Usability heuristics & accessibility audits',
        ],
      },
      {
        title: 'Module 06: Live Portfolio Capstone & Client Handoff',
        level: 'Capstone',
        hours: '14 Hours',
        topics: [
          'Designing & coding a multi-page business website',
          'Cross-device testing across mobile, tablet & desktop',
          'Image optimization (WebP) & page-speed audits',
          'Open Graph (og:title/image) social share previews',
          'Publishing live portfolio case studies',
        ],
      },
    ],
  },
  {
    slug: 'digital-marketing',
    name: 'Digital Marketing',
    description:
      'Complete growth marketing curriculum from Beginner funnels and SEO to Advanced Google/Meta Ads, GA4 analytics, retention automation, and client ROI reporting.',
    fee: 11000,
    duration: '10 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Module 01: Digital Marketing Strategy & Funnels',
        level: 'Beginner',
        hours: '12 Hours',
        topics: [
          'Buyer personas & customer journey mapping',
          'Awareness, Consideration & Conversion funnels',
          'Competitor research & unique value positioning',
          'Landing page conversion rate & strong CTAs',
          'Goal setting with measurable KPIs',
        ],
      },
      {
        title: 'Module 02: Search Engine Optimization (SEO)',
        level: 'Foundation',
        hours: '16 Hours',
        topics: [
          'Keyword research & commercial search intent',
          'On-page SEO: titles, headings, schema & meta descriptions',
          'Technical SEO: sitemap.xml, robots.txt & Core Web Vitals',
          'Local SEO & Google Business Profile Maps ranking',
          'Internal linking & authority building',
        ],
      },
      {
        title: 'Module 03: Google Ads & Search Engine Marketing',
        level: 'Intermediate',
        hours: '16 Hours',
        topics: [
          'PPC campaign structure, ad groups & bidding',
          'Exact, Phrase & Broad match types + Negative keywords',
          'Writing high-CTR responsive search ads',
          'Quality Score optimization & landing page alignment',
          'Conversion tracking & budget pacing',
        ],
      },
      {
        title: 'Module 04: Social Media & Meta Ads Manager',
        level: 'Applied',
        hours: '16 Hours',
        topics: [
          'Instagram, Facebook, LinkedIn & YouTube content calendars',
          'Meta Pixel setup, custom & lookalike audiences',
          'Lead forms & click-to-WhatsApp inquiry ads',
          'A/B creative testing & ROAS optimization',
          'Video reel hooks & audience targeting',
        ],
      },
      {
        title: 'Module 05: Analytics (GA4), UTMs & Automation',
        level: 'Advanced',
        hours: '14 Hours',
        topics: [
          'GA4 event-based tracking & conversion funnels',
          'UTM parameter tagging for source/campaign clarity',
          'CPL (Cost Per Lead) & remarketing warm audiences',
          'Automated email drip & WhatsApp retention sequences',
          'Auditing campaign drop-offs',
        ],
      },
      {
        title: 'Module 06: Attribution, CLV & Client Growth Capstone',
        level: 'Capstone',
        hours: '12 Hours',
        topics: [
          'Combining SEO + Paid Ads for sustainable growth',
          'Customer Lifetime Value (CLV) & acquisition economics',
          'Attribution modeling across multi-channel touchpoints',
          'Email deliverability & list hygiene best practices',
          'Building a complete monthly client ROI report',
        ],
      },
    ],
  },
  {
    slug: 'computer-basics',
    name: 'Computer Basics',
    description:
      'Step-by-step computer literacy from Beginner hardware and Windows basics to typing, internet, email, cyber safety, backups, and online citizen services.',
    fee: 3500,
    duration: '4 Weeks',
    mode: 'In-person',
    syllabus: [
      {
        title: 'Module 01: Computer Hardware & Safe Operation',
        level: 'Beginner',
        hours: '8 Hours',
        topics: [
          'CPU, RAM (volatile), SSD/HDD storage & motherboard',
          'Input devices (keyboard, mouse) vs output devices',
          'Printers, scanners & USB flash drive handling',
          'Proper startup, shutdown & power surge safety',
          'Desktop ergonomics & lab etiquette',
        ],
      },
      {
        title: 'Module 02: Windows OS & File Management',
        level: 'Foundation',
        hours: '10 Hours',
        topics: [
          'Desktop, taskbar, Start menu & Settings overview',
          'File Explorer (Win + E): folders, copy, move & rename',
          'Essential shortcuts: Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+Z',
          'Compressing & extracting .zip archives',
          'Safely installing/uninstalling apps from Settings',
        ],
      },
      {
        title: 'Module 03: English & Telugu Typing Mastery',
        level: 'Intermediate',
        hours: '10 Hours',
        topics: [
          'Home-row finger placement (ASDF / JKL;) & posture',
          'Accuracy-first English touch typing drills',
          'Productivity shortcuts: Ctrl+S, Ctrl+F, Ctrl+P',
          'Telugu phonetic & InScript keyboard setup',
          'Typing formal letters and applications',
        ],
      },
      {
        title: 'Module 04: Internet Browsing, Gmail & Google Drive',
        level: 'Applied',
        hours: '10 Hours',
        topics: [
          'Browser tabs (Ctrl+T), bookmarks, HTTPS padlock & downloads',
          'Effective Google search tips & safe sites',
          'Gmail: Compose, CC/BCC, attachments & signatures',
          'Google Drive folders, cloud upload & safe sharing',
          'Viewer vs Editor access permissions',
        ],
      },
      {
        title: 'Module 05: Cyber Safety & Safe Digital Payments',
        level: 'Advanced',
        hours: '8 Hours',
        topics: [
          'Strong unique passwords & Two-Factor Authentication (2FA)',
          'Spotting phishing links, fake KYC SMS & OTP scams',
          'Safe UPI awareness (PIN only when sending money)',
          'Recognizing secure banking sites',
          'Protecting privacy on shared devices',
        ],
      },
      {
        title: 'Module 06: Backups, PDFs & Online Citizen Services',
        level: 'Capstone',
        hours: '8 Hours',
        topics: [
          '3-2-1 backup habit using external & cloud drives',
          'Keeping OS/browsers updated for security patches',
          'Locking sessions on shared lab PCs (Win + L)',
          'Creating & sharing layout-safe PDF documents',
          'Using official .gov.in / .nic.in e-governance portals',
        ],
      },
    ],
  },
  {
    slug: 'ms-office',
    name: 'MS Office',
    description:
      'Complete workplace MS Office mastery from Beginner Word documents to Advanced Excel XLOOKUP, Pivot Tables, Power Query, Dashboards, PowerPoint, and Outlook.',
    fee: 4500,
    duration: '6 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Module 01: Microsoft Word Professional Documents',
        level: 'Beginner',
        hours: '10 Hours',
        topics: [
          'Heading styles & automatic Table of Contents',
          'Section breaks, margins, headers & footers',
          'Tables, resumes, business letters & Ctrl+A shortcuts',
          'Mail Merge for bulk letters & certificates',
          'Track Changes & review comments for teams',
        ],
      },
      {
        title: 'Module 02: Microsoft Excel Core & Formulas',
        level: 'Foundation',
        hours: '12 Hours',
        topics: [
          'Worksheets, formatting, number types & Freeze Panes',
          'SUM, AVERAGE, COUNT, MIN, MAX & formulas (=)',
          'IF, COUNTIF, SUMIF & nested logic',
          'Relative vs Absolute cell references ($A$1)',
          'Text, Date & Print scaling essentials',
        ],
      },
      {
        title: 'Module 03: Advanced Excel Lookups & Pivot Tables',
        level: 'Intermediate',
        hours: '14 Hours',
        topics: [
          'VLOOKUP, XLOOKUP & INDEX-MATCH lookups',
          'Data Validation dropdowns & input rules',
          'Conditional Formatting visual highlights',
          'Pivot Tables & Pivot Charts summarization',
          'Remove Duplicates & basic CSV cleanup',
        ],
      },
      {
        title: 'Module 04: Microsoft PowerPoint Presentations',
        level: 'Applied',
        hours: '10 Hours',
        topics: [
          'Slide Master global themes & brand templates',
          'SmartArt diagrams, charts & concise slide design',
          'Clean transitions, Presenter View & speaker notes',
          'Slideshow shortcuts (F5) & timing rehearsal',
          'Exporting decks cleanly to PDF & video',
        ],
      },
      {
        title: 'Module 05: Microsoft Outlook & Workplace Integration',
        level: 'Advanced',
        hours: '8 Hours',
        topics: [
          'Professional email etiquette, TO/CC/BCC & subjects',
          'Inbox rules, categories & automated filing',
          'Calendar invites & recurring team meetings',
          'Linking live Excel charts into PowerPoint decks',
          'Cross-app Office workflows',
        ],
      },
      {
        title: 'Module 06: Excel Dashboards, Power Query & Automation',
        level: 'Capstone',
        hours: '10 Hours',
        topics: [
          'Power Query repeatable data cleanup & imports',
          'Interactive Slicers & executive KPI dashboards',
          'Handling formula errors (#N/A) cleanly with IFERROR',
          'Workbook protection & final print-preview QA',
          'Real-world office reporting capstone project',
        ],
      },
    ],
  },
  {
    slug: 'tally',
    name: 'Tally',
    description:
      'Complete computerized accounting in TallyPrime from Beginner double-entry rules to Advanced GST returns, TDS, inventory, payroll, audit trail, and final accounts.',
    fee: 6500,
    duration: '8 Weeks',
    mode: 'In-person',
    syllabus: [
      {
        title: 'Module 01: Accounting Principles & TallyPrime Setup',
        level: 'Beginner',
        hours: '12 Hours',
        topics: [
          'Double-entry system & Golden Rules of accounting',
          'Creating & managing companies in TallyPrime (Alt+K)',
          'Primary groups: Sundry Debtors vs Sundry Creditors',
          'Ledgers, chart of accounts & opening balances',
          'Understanding Gateway of Tally navigation',
        ],
      },
      {
        title: 'Module 02: Voucher Entry & Bank Reconciliation',
        level: 'Foundation',
        hours: '14 Hours',
        topics: [
          'Contra (F4), Payment (F5), Receipt (F6) & Journal (F7)',
          'Sales (F8), Purchase (F9), Credit Note & Debit Note',
          'Bill-wise party tracking & outstanding reports',
          'Cheque printing & Bank Reconciliation Statements (BRS)',
          'Day Book verification',
        ],
      },
      {
        title: 'Module 03: Inventory, Godowns & Stock Control',
        level: 'Intermediate',
        hours: '12 Hours',
        topics: [
          'Stock groups, categories, items & Units of Measure',
          'Multiple Godowns/Locations & Stock Journals (Alt+F7)',
          'Batch-wise tracking, manufacturing & expiry dates',
          'Reorder levels & stockout prevention',
          'Purchase/Sales order workflows',
        ],
      },
      {
        title: 'Module 04: GST Billing, GSTR Returns & TDS',
        level: 'Applied',
        hours: '16 Hours',
        topics: [
          'Enabling GST & mapping HSN/SAC codes accurately',
          'Intra-state (CGST/SGST) vs Inter-state (IGST) invoices',
          'GSTR-1, GSTR-2B & GSTR-3B return summaries',
          'E-invoicing & E-way bill essentials',
          'TDS deduction, challans & compliance',
        ],
      },
      {
        title: 'Module 05: Payroll, Final Accounts & Security',
        level: 'Advanced',
        hours: '12 Hours',
        topics: [
          'Payroll: attendance, Pay Heads & payslip generation',
          'Trial Balance arithmetic accuracy checks',
          'Profit & Loss Account & Balance Sheet preparation',
          'TallyVault encryption & company user security',
          'Role-based access controls',
        ],
      },
      {
        title: 'Module 06: Ratio Analysis, Audit Trail & Year-End Close',
        level: 'Capstone',
        hours: '10 Hours',
        topics: [
          'Ratio Analysis for liquidity, solvency & profitability',
          'Cash Flow statements & working capital review',
          'Edit Log / Audit Trail statutory compliance',
          'Automated backup & disaster restore drills',
          'Complete financial year-end reconciliation capstone',
        ],
      },
    ],
  },
  {
    slug: 'hardware-and-networking',
    name: 'Hardware and Networking',
    description:
      'Hands-on PC hardware and networking from Beginner component assembly to Advanced IP subnetting, VLAN switching, router security, and rack diagnostics.',
    fee: 10500,
    duration: '10 Weeks',
    mode: 'In-person',
    syllabus: [
      {
        title: 'Module 01: PC Components & ESD Safety',
        level: 'Beginner',
        hours: '12 Hours',
        topics: [
          'CPU sockets, motherboard chipsets & compatibility',
          'PSU wattage sizing & AC-to-DC rails testing',
          'DDR4/DDR5 RAM, M.2 NVMe SSD & HDD overview',
          'ESD wrist strap safety & digital multimeter basics',
          'Desktop vs laptop internal architecture',
        ],
      },
      {
        title: 'Module 02: Desktop Assembly & BIOS/UEFI Diagnostics',
        level: 'Foundation',
        hours: '16 Hours',
        topics: [
          'Step-by-step full desktop PC build in the Computer Lab',
          'Thermal paste application & airflow cooling setup',
          'POST sequence, beep codes & blank-screen troubleshooting',
          'UEFI/BIOS boot order & Secure Boot configuration',
          'RAM & storage stress-test verification',
        ],
      },
      {
        title: 'Module 03: OS Deployment, Drivers & Recovery',
        level: 'Intermediate',
        hours: '14 Hours',
        topics: [
          'GPT vs MBR partitioning & Windows/Linux installation',
          'Chipset, GPU, audio & LAN driver configuration',
          'System Restore Points & Safe Mode malware cleanup',
          'Disk cloning for fast SSD migration',
          'Workstation hardening & backup tools',
        ],
      },
      {
        title: 'Module 04: OSI Model, Cat6 Cabling & IPv4',
        level: 'Applied',
        hours: '16 Hours',
        topics: [
          'OSI 7-layer model & TCP/IP protocol suite',
          'IPv4 32-bit addressing, subnet masks & CIDR',
          'Cat6 T568B straight-through RJ45 crimping & testing',
          'Switches, routers & Layer 2 vs Layer 3 roles',
          'Hands-on LAN patch cable lab',
        ],
      },
      {
        title: 'Module 05: Routing, DHCP, DNS & Wi-Fi Security',
        level: 'Advanced',
        hours: '14 Hours',
        topics: [
          'SOHO router configuration, NAT & port forwarding',
          'DHCP automatic IP leasing & DNS domain resolution',
          'WPA3 / WPA2-AES Wi-Fi encryption & MAC filtering',
          'CLI diagnostics: ping & ipconfig /all',
          'Shared printers & office workgroup setup',
        ],
      },
      {
        title: 'Module 06: VLANs, Structured Racks & Diagnostics Capstone',
        level: 'Capstone',
        hours: '14 Hours',
        topics: [
          'Managed switches & department/guest VLAN isolation',
          'Patch panels, rack cable management & labeling',
          'Advanced troubleshooting: tracert & nslookup',
          'UPS power backup & surge protection sizing',
          'Complete small-office LAN deployment capstone',
        ],
      },
    ],
  },
  {
    slug: 'c-programming',
    name: 'C',
    description:
      'Complete procedural systems programming in C from Beginner syntax and loops to Advanced pointers, dynamic heap memory, structs, files, and data structures.',
    fee: 5000,
    duration: '6 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Module 01: C Language Basics & Compilation',
        level: 'Beginner',
        hours: '10 Hours',
        topics: [
          'Program structure, main() & GCC compilation pipeline',
          'Header files (<stdio.h>), variables & data types',
          'Format specifiers (%d, %f, %c, %s) in printf/scanf',
          'Address operator (&) & basic arithmetic expressions',
          'Clean coding style & compiler warnings',
        ],
      },
      {
        title: 'Module 02: Operators, Control Flow & Loops',
        level: 'Foundation',
        hours: '10 Hours',
        topics: [
          'Assignment (=) vs equality (==), logical & bitwise ops',
          'if-else ladders, nested conditions & switch-case',
          'for, while & do-while (runs at least once) loops',
          'break, continue & pattern-printing drills',
          'Dry-run tracing to eliminate off-by-one bugs',
        ],
      },
      {
        title: 'Module 03: Functions, Recursion & Storage Classes',
        level: 'Intermediate',
        hours: '12 Hours',
        topics: [
          'Function prototypes, arguments & return values',
          'Call by value vs call by reference semantics',
          'Recursion, base cases & preventing stack overflow',
          'Storage classes: auto, static, extern & register',
          'Modular multi-function program design',
        ],
      },
      {
        title: 'Module 04: Arrays, Strings & Dynamic Pointers',
        level: 'Applied',
        hours: '14 Hours',
        topics: [
          'Zero-based 1D/2D arrays & matrix algorithms',
          'Null-terminated (\\0) strings & string.h helpers',
          'Pointer arithmetic, dereferencing (*) & double pointers',
          'Heap allocation: malloc(), calloc(), realloc()',
          'Releasing memory safely with free() to prevent leaks',
        ],
      },
      {
        title: 'Module 05: Structures, Unions & File Handling',
        level: 'Advanced',
        hours: '12 Hours',
        topics: [
          'struct definitions, typedef & arrow operator (->)',
          'Arrays of structs & real-world record modeling',
          'Unions (shared memory), enums & preprocessor macros',
          'File I/O streams: fopen(), fread(), fwrite(), fprintf()',
          'Proper flushing & closing with fclose()',
        ],
      },
      {
        title: 'Module 06: Linked Lists, Algorithms & Memory Safety',
        level: 'Capstone',
        hours: '12 Hours',
        topics: [
          'Avoiding dangling pointers (setting NULL after free)',
          'Singly linked lists using self-referential structs',
          'Searching (Binary Search O(log n)) & sorting basics',
          'Header include guards (#ifndef/#define/#endif)',
          'sizeof() & mini CLI student-records capstone',
        ],
      },
    ],
  },
  {
    slug: 'cpp-programming',
    name: 'C++',
    description:
      'Complete modern C++ OOP and DSA mastery from Beginner streams and references to Advanced polymorphism, smart pointers, STL containers, and interview algorithms.',
    fee: 6000,
    duration: '8 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Module 01: Modern C++ Foundations',
        level: 'Beginner',
        hours: '10 Hours',
        topics: [
          'std::cin, std::cout streams & namespaces',
          'References (aliases) vs raw pointers & const',
          'Function overloading & default parameters',
          'auto compile-time type inference & range-based loops',
          'Modern C++ compilation flags',
        ],
      },
      {
        title: 'Module 02: Classes, Objects & Encapsulation',
        level: 'Foundation',
        hours: '12 Hours',
        topics: [
          'Access specifiers: public, private & protected',
          'Constructors, copy constructors & initialization lists',
          'Destructors (~Class) & RAII resource safety',
          'this pointer, static class members & friend access',
          'Designing clean encapsulated models',
        ],
      },
      {
        title: 'Module 03: Inheritance & Polymorphism',
        level: 'Intermediate',
        hours: '14 Hours',
        topics: [
          'Single, multilevel & multiple inheritance',
          'Operator overloading for expressive custom types',
          'virtual functions, vtable & runtime polymorphism',
          'Pure virtual (= 0) abstract interfaces',
          'Virtual destructors for safe base-pointer deletion',
        ],
      },
      {
        title: 'Module 04: Templates, Smart Pointers & File I/O',
        level: 'Applied',
        hours: '12 Hours',
        topics: [
          'Generic function & class templates',
          'Exceptions: try, catch, throw & custom error classes',
          'Smart pointers: std::unique_ptr & std::shared_ptr',
          'File streams: std::ifstream & std::ofstream',
          'Writing leak-free modern C++',
        ],
      },
      {
        title: 'Module 05: Standard Template Library (STL)',
        level: 'Advanced',
        hours: '14 Hours',
        topics: [
          'Contiguous std::vector, deque & list containers',
          'std::unordered_map O(1) hashing vs ordered std::map',
          'FIFO std::queue & unique sorted std::set',
          'Iterators & O(n log n) std::sort algorithms',
          'Choosing optimal STL containers',
        ],
      },
      {
        title: 'Module 06: Move Semantics, Lambdas & DSA Interviews',
        level: 'Capstone',
        hours: '14 Hours',
        topics: [
          'Passing large containers via const reference (const&)',
          'LIFO std::stack & lambda custom comparators',
          'Move semantics (std::move) for zero-copy efficiency',
          'Graph traversal: BFS shortest path on unweighted graphs',
          'Timed coding interview & DSA capstone drills',
        ],
      },
    ],
  },
  {
    slug: 'python',
    name: 'Python',
    description:
      'Complete Python engineering from Beginner syntax and data structures to Advanced OOP, APIs, SQLite, NumPy/Pandas analytics, decorators, testing, and FastAPI.',
    fee: 8500,
    duration: '8 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Module 01: Python Syntax, Variables & Functions',
        level: 'Beginner',
        hours: '12 Hours',
        topics: [
          'Python setup, VS Code & isolated virtual envs (venv)',
          'Indentation blocks, dynamic typing & f-strings',
          'String slicing, conditionals & loops',
          'Functions, default args, *args & **kwargs',
          'Lambda expressions & clean PEP 8 style',
        ],
      },
      {
        title: 'Module 02: Core Data Structures & Generators',
        level: 'Foundation',
        hours: '12 Hours',
        topics: [
          'Lists, immutable tuples, unique sets & dictionaries',
          'Safe dictionary lookups with .get()',
          'List, set & dict comprehensions',
          'Lazy generators using the yield keyword',
          'Built-in zip, enumerate, map & filter helpers',
        ],
      },
      {
        title: 'Module 03: Object-Oriented Python & Packages',
        level: 'Intermediate',
        hours: '12 Hours',
        topics: [
          'Classes, __init__, self & dunder methods',
          '@dataclass boilerplate reduction & inheritance',
          'Exception handling: try / except / else / finally',
          'Modules, pip & reproducible requirements.txt',
          'Structuring clean multi-file packages',
        ],
      },
      {
        title: 'Module 04: Files, Automation, APIs & SQLite',
        level: 'Applied',
        hours: '14 Hours',
        topics: [
          'Context managers (with open) for safe file I/O',
          'JSON, CSV & Excel automation scripts',
          'Cross-platform file paths with pathlib',
          'REST API consumption with the requests library',
          'Relational persistence using sqlite3',
        ],
      },
      {
        title: 'Module 05: Data Analysis with NumPy & Pandas',
        level: 'Advanced',
        hours: '14 Hours',
        topics: [
          'NumPy vectorized arrays & numerical operations',
          'Pandas DataFrames: head(), filtering & sorting',
          'Cleaning missing NaN values with fillna()',
          'Aggregations & reporting with groupby()',
          'Exporting analyzed Excel/CSV reports',
        ],
      },
      {
        title: 'Module 06: Decorators, Testing & FastAPI Capstone',
        level: 'Capstone',
        hours: '14 Hours',
        topics: [
          'Custom @decorators for auth, timing & logging',
          'Type hints & automated unit testing with pytest',
          'Building fast REST APIs using FastAPI / Flask',
          'Secure secrets handling with os.environ / .env',
          'End-to-end Python automation & API capstone',
        ],
      },
    ],
  },
  {
    slug: 'angular-js',
    name: 'Angular JS',
    description:
      'Enterprise Angular development from Beginner CLI/TypeScript fundamentals to Advanced RxJS streams, route guards, reactive forms, Signals, AOT, and deployment.',
    fee: 9000,
    duration: '8 Weeks',
    mode: 'Online',
    syllabus: [
      {
        title: 'Module 01: TypeScript & Angular CLI Workspace',
        level: 'Beginner',
        hours: '12 Hours',
        topics: [
          'TypeScript strict types & class decorators (@Component)',
          'Scaffolding apps via Angular CLI (ng new)',
          'Interpolation {{ }} & property [ ] / event ( ) binding',
          'Component structure: template, styles & logic',
          'Serving & inspecting apps with DevTools',
        ],
      },
      {
        title: 'Module 02: Control Flow, Pipes & Communication',
        level: 'Foundation',
        hours: '12 Hours',
        topics: [
          'Modern @if / @for (with track) template control flow',
          'Parent-to-child @Input() / signal input() passing',
          'Child-to-parent @Output() EventEmitter events',
          'Built-in & custom transformation Pipes',
          'Component lifecycle hooks (ngOnInit, ngOnDestroy)',
        ],
      },
      {
        title: 'Module 03: Services, DI, RxJS & HttpClient',
        level: 'Intermediate',
        hours: '16 Hours',
        topics: [
          'Singleton services & Dependency Injection (DI)',
          'RxJS Observables, map, filter & switchMap',
          'async pipe for automatic subscription cleanup',
          'Typed REST API calls via HttpClient',
          'Global error handling strategies',
        ],
      },
      {
        title: 'Module 04: Routing, Guards & Reactive Forms',
        level: 'Applied',
        hours: '14 Hours',
        topics: [
          'Router config, lazy-loaded feature routes & params',
          'Auth Route Guards & HTTP Bearer Interceptors',
          'Reactive Forms: FormGroup, FormControl & FormBuilder',
          'Built-in Validators.email & custom async validators',
          'Accessible form error messaging',
        ],
      },
      {
        title: 'Module 05: Signals, State & XSS Security',
        level: 'Advanced',
        hours: '12 Hours',
        topics: [
          'Angular Signals for fine-grained reactivity',
          'BehaviorSubject reactive state stores',
          'Preventing memory leaks in ngOnDestroy',
          'Built-in template escaping & XSS prevention',
          'Production builds using ng build',
        ],
      },
      {
        title: 'Module 06: Standalone, Testing & Cloud Deployment',
        level: 'Capstone',
        hours: '12 Hours',
        topics: [
          'Clean Standalone Components architecture',
          'Environment configs (dev vs prod API URLs)',
          'Unit testing services & business logic',
          'AOT compilation & bundle optimization',
          'Deploying Angular SPA with SPA fallback to Vercel',
        ],
      },
    ],
  },
  {
    slug: 'react-js',
    name: 'React JS',
    description:
      'Modern React 19 + TypeScript engineering from Beginner JSX/props to Advanced custom hooks, Context, API integration, code splitting, accessibility, and deployment.',
    fee: 9500,
    duration: '8 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Module 01: JSX, Components & Props Architecture',
        level: 'Beginner',
        hours: '12 Hours',
        topics: [
          'Vite + React + TypeScript instant workspace setup',
          'JSX syntax, Fragments <>...</> & capitalized components',
          'Reusable UI components & read-only typed props',
          'Conditional rendering & keyed list mapping',
          'Component composition patterns',
        ],
      },
      {
        title: 'Module 02: State, Events & Core Hooks',
        level: 'Foundation',
        hours: '14 Hours',
        topics: [
          'useState reactive renders & immutable updates',
          'Controlled forms & validation state handling',
          'useEffect lifecycle & returning cleanup functions',
          'useRef DOM access & mutable non-render values',
          'useMemo expensive computation caching',
        ],
      },
      {
        title: 'Module 03: Custom Hooks, Context & Routing',
        level: 'Intermediate',
        hours: '14 Hours',
        topics: [
          'Extracting reusable custom hooks (use* rules)',
          'useReducer for complex interdependent transitions',
          'Context API providers for auth & theme state',
          'Client-side SPA navigation & URL parameters',
          'Role-based protected routes (plus backend auth)',
        ],
      },
      {
        title: 'Module 04: REST APIs, Security & Responsive UI',
        level: 'Applied',
        hours: '14 Hours',
        topics: [
          'Fetching APIs with Authorization Bearer headers',
          'Loading skeletons, empty states & error banners',
          'Cleanup cancellation (active flag / AbortController)',
          'Preventing XSS (avoiding unsafe raw HTML injection)',
          'Responsive Tailwind tables (overflow-x-auto)',
        ],
      },
      {
        title: 'Module 05: Performance, Accessibility & Type Safety',
        level: 'Advanced',
        hours: '12 Hours',
        topics: [
          'Code splitting via React.lazy() & Suspense',
          'useCallback memoization for heavy child trees',
          'ARIA labels for icon-only controls & keyboard focus',
          'Explicit type="button" safety inside forms',
          'Strict TypeScript prop & event contracts',
        ],
      },
      {
        title: 'Module 06: Error Boundaries, Build QA & Deployment',
        level: 'Capstone',
        hours: '12 Hours',
        topics: [
          'Error Boundaries for graceful crash recovery',
          'Safe VITE_ env vars (never exposing private secrets)',
          'Bundle size inspection & asset optimization',
          'Pre-deploy QA: tsc --noEmit & vite build',
          'Full multi-view React capstone deployed live',
        ],
      },
    ],
  },
  {
    slug: 'canva',
    name: 'Canva',
    description:
      'Complete graphic design & social content creation in Canva from Beginner grids and branding to Advanced print bleed/CMYK, animated Reels, templates, and freelancing.',
    fee: 4000,
    duration: '4 Weeks',
    mode: 'Both',
    syllabus: [
      {
        title: 'Module 01: Canva Workspace, Grids & Typography',
        level: 'Beginner',
        hours: '8 Hours',
        topics: [
          'Grids, alignment guides & balanced composition',
          'Font pairing (bold heading + clean body)',
          'Dark overlays for crisp text readability on photos',
          'Square (1:1) & portrait social post dimensions',
          'Using Frames & photo masking effectively',
        ],
      },
      {
        title: 'Module 02: Brand Kits, Logos & Business Identity',
        level: 'Foundation',
        hours: '8 Hours',
        topics: [
          'Building reusable Brand Kits (logos, fonts, hex codes)',
          'Designing logos, letterheads & visiting cards',
          'Transparent PNG/SVG exports for clean branding',
          'Print-ready PDF Print exports with bleed',
          'Maintaining unified visual identity across channels',
        ],
      },
      {
        title: 'Module 03: Social Media Creatives, Ads & Thumbnails',
        level: 'Intermediate',
        hours: '10 Hours',
        topics: [
          'High-CTR YouTube thumbnails (16:9 · 1280×720)',
          'Promotional flyers with strong headlines & CTAs',
          'Background Remover cutouts for products/portraits',
          'Vertical Reels & WhatsApp Status (9:16) design',
          'Respecting platform UI safe zones',
        ],
      },
      {
        title: 'Module 04: Print Collateral, Decks & Infographics',
        level: 'Applied',
        hours: '8 Hours',
        topics: [
          'Tri-fold brochures, margins & fold-safe spacing',
          'Print Bleed & CMYK vs digital RGB color profiles',
          'Executive presentation decks (one takeaway per slide)',
          'Visual infographics, timelines & clean charts',
          'Event posters & standees',
        ],
      },
      {
        title: 'Module 05: Reels, Motion & Shareable Templates',
        level: 'Advanced',
        hours: '8 Hours',
        topics: [
          '3-second opening hooks & engaging Reel pacing',
          'Adding clear on-screen captions for muted viewing',
          'Syncing animations & transitions to audio beats',
          'Creating protected Client Template Links',
          'Exporting crisp MP4 social videos',
        ],
      },
      {
        title: 'Module 06: Freelancing, Licensing & Portfolio Capstone',
        level: 'Capstone',
        hours: '8 Hours',
        topics: [
          'Pre-delivery proofreading & export format QA',
          'Organizing client folders & reusable brand systems',
          'Presenting logos on realistic product/signboard mockups',
          'Image licensing & avoiding watermarked copyright issues',
          'Building a client-winning Canva portfolio',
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

    CREATE TABLE IF NOT EXISTS student_password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      phone TEXT NOT NULL DEFAULT '',
      email TEXT,
      channel TEXT NOT NULL DEFAULT 'email',
      otp_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS module_test_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      module_index INTEGER NOT NULL,
      score INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      percentage INTEGER NOT NULL,
      passed INTEGER NOT NULL DEFAULT 0,
      answers_json TEXT NOT NULL,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, course_id, module_index)
    );

    CREATE TABLE IF NOT EXISTS student_id_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      student_id_code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
      course_name TEXT NOT NULL,
      duration TEXT NOT NULL,
      joining_date TEXT NOT NULL,
      mode TEXT NOT NULL CHECK(mode IN ('Online', 'Offline')),
      student_phone TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS final_exam_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      score INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      percentage INTEGER NOT NULL,
      passed INTEGER NOT NULL DEFAULT 0,
      answers_json TEXT NOT NULL,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS course_certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      certificate_code TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      student_id_code TEXT NOT NULL,
      student_name TEXT NOT NULL,
      course_name TEXT NOT NULL,
      duration TEXT NOT NULL,
      mode TEXT NOT NULL,
      score INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      percentage INTEGER NOT NULL,
      grade TEXT NOT NULL,
      issued_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, course_id)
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

  const userCols = db
    .prepare('PRAGMA table_info(users)')
    .all() as Array<{ name: string }>;
  const userColNames = new Set(userCols.map((c) => c.name));
  if (!userColNames.has('reset_requested_at')) {
    db.exec('ALTER TABLE users ADD COLUMN reset_requested_at TEXT');
  }
  if (!userColNames.has('student_id_code')) {
    db.exec('ALTER TABLE users ADD COLUMN student_id_code TEXT');
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_student_id_code ON users(student_id_code)');

  const sprCols = db
    .prepare('PRAGMA table_info(student_password_resets)')
    .all() as Array<{ name: string }>;
  const sprNames = new Set(sprCols.map((c) => c.name));
  if (!sprNames.has('email')) {
    db.exec('ALTER TABLE student_password_resets ADD COLUMN email TEXT');
  }
  if (!sprNames.has('channel')) {
    db.exec("ALTER TABLE student_password_resets ADD COLUMN channel TEXT NOT NULL DEFAULT 'sms'");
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
    // Ensure existing official courses have the 6-module Beginner-to-Capstone syllabus with levels
    const selectBySlug = db.prepare('SELECT id, syllabus_json FROM courses WHERE slug = ?');
    const updateSyllabus = db.prepare('UPDATE courses SET syllabus_json = ?, description = ? WHERE id = ?');
    for (const c of OFFICIAL_COURSES) {
      const existing = selectBySlug.get(c.slug) as { id: number; syllabus_json: string } | undefined;
      if (existing) {
        try {
          const parsed = JSON.parse(existing.syllabus_json);
          const hasAllLevels =
            Array.isArray(parsed) &&
            parsed.length >= 6 &&
            parsed.every((m) => m && typeof m.level === 'string' && m.level.trim().length > 0);
          if (!hasAllLevels) {
            updateSyllabus.run(JSON.stringify(c.syllabus), c.description, existing.id);
          }
        } catch {
          updateSyllabus.run(JSON.stringify(c.syllabus), c.description, existing.id);
        }
      }
    }
  }

  // Remove legacy duplicate demo students (Arjun Kumar & Priya Reddy) if present
  db.prepare(
    "DELETE FROM users WHERE email IN ('arjun.kumar@ssrtech.edu', 'priya.reddy@ssrtech.edu') AND role = 'student'"
  ).run();

  const studentCountRow = db
    .prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'student'")
    .get() as { cnt: number };

  if (studentCountRow.cnt === 0) {
    const samplePass = process.env.DEMO_STUDENT_PASSWORD?.trim() || 'Student@123';
    const fullStack = db.prepare("SELECT id, name, duration, fee FROM courses WHERE slug = 'full-stack-development'").get() as
      | { id: number; name: string; duration: string; fee: number }
      | undefined;
    const webDesign = db.prepare("SELECT id, name, duration, fee FROM courses WHERE slug = 'web-designing'").get() as
      | { id: number; name: string; duration: string; fee: number }
      | undefined;

    const monicaCode = 'SSR-TH-001';
    const monicaResult = db
      .prepare(
        `INSERT INTO users (name, email, phone, password_hash, role, student_type, student_id_code, created_at)
         VALUES (?, ?, ?, ?, 'student', ?, ?, datetime('now', '-10 days'))`
      )
      .run(
        'Monica Grace',
        'monica.grace@ssrtech.edu',
        '9876543210',
        hashPassword(samplePass),
        'online',
        monicaCode
      );
    const monicaId = Number(monicaResult.lastInsertRowid);

    const memRes = db
      .prepare(
        `INSERT INTO memberships (user_id, membership_code, status, total_hours, remaining_hours, issued_at, expires_at)
         VALUES (?, ?, 'active', 30, ?, datetime('now', '-10 days'), datetime('now', '+355 days'))`
      )
      .run(monicaId, 'SSR-M-000101', 24.5);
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
    ).run(monicaId, memId);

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
      const enr = insertEnrollment.run(monicaId, fullStack.id, fullStack.fee, discount, paid, 33, JSON.stringify([0, 1]), '-9 days');
      insertCoursePayment.run(monicaId, Number(enr.lastInsertRowid), paid, discount, 'pay_demo_fs_101', '-9 days');

      db.prepare(
        `INSERT OR IGNORE INTO student_id_cards
           (user_id, student_id_code, full_name, course_id, course_name, duration, joining_date, mode, student_phone)
         VALUES (?, ?, ?, ?, ?, ?, date('now', '-9 days'), 'Online', ?)`
      ).run(monicaId, monicaCode, 'Monica Grace', fullStack.id, fullStack.name, fullStack.duration, '9876543210');
    }
    if (webDesign) {
      const discount = Math.round(webDesign.fee * 0.1);
      const paid = webDesign.fee - discount;
      const enr = insertEnrollment.run(monicaId, webDesign.id, webDesign.fee, discount, paid, 17, JSON.stringify([0]), '-5 days');
      insertCoursePayment.run(monicaId, Number(enr.lastInsertRowid), paid, discount, 'pay_demo_wd_102', '-5 days');
    }
  }

  // Seed realistic single-attempt module quiz scores for demo student Monica Grace if empty
  const attemptCountRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM module_test_attempts')
    .get() as { cnt: number };
  if (attemptCountRow.cnt === 0) {
    const monicaUser = db
      .prepare("SELECT id FROM users WHERE email = 'monica.grace@ssrtech.edu' AND role = 'student'")
      .get() as { id: number } | undefined;
    const fullStackRow = db
      .prepare("SELECT id FROM courses WHERE slug = 'full-stack-development'")
      .get() as { id: number } | undefined;
    const webDesignRow = db
      .prepare("SELECT id FROM courses WHERE slug = 'web-designing'")
      .get() as { id: number } | undefined;

    if (monicaUser) {
      const insertAttempt = db.prepare(
        `INSERT OR IGNORE INTO module_test_attempts
           (user_id, course_id, module_index, score, total_questions, percentage, passed, answers_json, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`
      );
      const buildAnswers = (slug: string, modIdx: number, correctCount: number) => {
        const quiz = getModuleQuiz(slug, modIdx);
        return quiz.map((q, idx) =>
          idx < correctCount ? q.correctIndex : ((q.correctIndex + 1) % 4)
        );
      };
      if (fullStackRow) {
        const a0 = buildAnswers('full-stack-development', 0, 5);
        const a1 = buildAnswers('full-stack-development', 1, 4);
        insertAttempt.run(monicaUser.id, fullStackRow.id, 0, 5, a0.length, 100, 1, JSON.stringify(a0), '-8 days');
        insertAttempt.run(monicaUser.id, fullStackRow.id, 1, 4, a1.length, 80, 1, JSON.stringify(a1), '-6 days');
        db.prepare(
          `UPDATE enrollments SET completed_modules_json = '[0,1]', progress_pct = 33
           WHERE user_id = ? AND course_id = ?`
        ).run(monicaUser.id, fullStackRow.id);
      }
      if (webDesignRow) {
        const a0 = buildAnswers('web-designing', 0, 4);
        insertAttempt.run(monicaUser.id, webDesignRow.id, 0, 4, a0.length, 80, 1, JSON.stringify(a0), '-4 days');
        db.prepare(
          `UPDATE enrollments SET completed_modules_json = '[0]', progress_pct = 17
           WHERE user_id = ? AND course_id = ?`
        ).run(monicaUser.id, webDesignRow.id);
      }
    }
  }

  backfillStudentIdCodes(db);
}

const COURSE_SHORT_CODES: Record<string, string> = {
  'full-stack-development': 'FS',
  'web-designing': 'WD',
  'digital-marketing': 'DM',
  'computer-basics': 'CB',
  'ms-office': 'MS',
  tally: 'TL',
  'hardware-and-networking': 'HN',
  'c-programming': 'CP',
  'cpp-programming': 'CX',
  python: 'PY',
  'angular-js': 'AJ',
  'react-js': 'RJ',
  canva: 'CV',
};

export function getCourseShortCode(slugOrName?: string | null): string {
  const raw = (slugOrName || '').trim().toLowerCase();
  if (!raw) return 'ST';
  if (COURSE_SHORT_CODES[raw]) return COURSE_SHORT_CODES[raw];
  if (raw === 'c') return 'CP';
  if (raw === 'c++' || raw === 'cpp') return 'CX';
  const asSlug = raw.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (COURSE_SHORT_CODES[asSlug]) return COURSE_SHORT_CODES[asSlug];
  const letters = raw.replace(/[^a-z]/g, '').toUpperCase();
  return (letters.slice(0, 2) || 'ST').padEnd(2, 'X');
}

export function extractStudentIdSequence(code?: string | null): number {
  if (!code) return 0;
  const match = code.trim().match(/(\d+)$/);
  if (!match) return 0;
  const num = Number.parseInt(match[1], 10);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

export function formatStudentIdCode(
  sequenceNum: number,
  _courseSlugOrName?: string | null,
  _joiningDate?: string | null
): string {
  const seq = String(Math.max(1, Math.floor(sequenceNum))).padStart(3, '0');
  return `SSR-TH-${seq}`;
}

export function getNextStudentIdSequence(db: DatabaseSync): number {
  const userCodes = db
    .prepare("SELECT student_id_code FROM users WHERE student_id_code IS NOT NULL AND student_id_code != ''")
    .all() as Array<{ student_id_code: string }>;
  const cardCodes = db
    .prepare("SELECT student_id_code FROM student_id_cards WHERE student_id_code IS NOT NULL AND student_id_code != ''")
    .all() as Array<{ student_id_code: string }>;
  let maxSeq = 0;
  for (const row of userCodes) {
    const seq = extractStudentIdSequence(row.student_id_code);
    if (seq > maxSeq) maxSeq = seq;
  }
  for (const row of cardCodes) {
    const seq = extractStudentIdSequence(row.student_id_code);
    if (seq > maxSeq) maxSeq = seq;
  }
  return maxSeq + 1;
}

export function generateNextStudentIdCode(
  db: DatabaseSync,
  _courseSlugOrName?: string | null,
  _joiningDate?: string | null
): string {
  const nextSeq = getNextStudentIdSequence(db);
  return formatStudentIdCode(nextSeq);
}

function backfillStudentIdCodes(db: DatabaseSync): void {
  const students = db
    .prepare(
      `SELECT id, student_id_code FROM users
       WHERE role = 'student'
       ORDER BY id ASC`
    )
    .all() as Array<{ id: number; student_id_code: string | null }>;
  if (students.length === 0) return;

  const updateUserStmt = db.prepare('UPDATE users SET student_id_code = ? WHERE id = ?');
  const updateCardStmt = db.prepare('UPDATE student_id_cards SET student_id_code = ? WHERE user_id = ?');

  for (const stu of students) {
    const current = (stu.student_id_code || '').trim();
    if (/^SSR-TH-\d{3,}$/.test(current)) continue;
    const seq = extractStudentIdSequence(current) || getNextStudentIdSequence(db);
    let nextCode = formatStudentIdCode(seq);
    const conflict = db
      .prepare('SELECT id FROM users WHERE student_id_code = ? AND id != ?')
      .get(nextCode, stu.id) as { id: number } | undefined;
    if (conflict) {
      nextCode = generateNextStudentIdCode(db);
    }
    updateUserStmt.run(nextCode, stu.id);
    updateCardStmt.run(nextCode, stu.id);
  }
}

export function generateNextMembershipCode(db: DatabaseSync): string {
  const row = db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM memberships').get() as { maxId: number };
  const nextSeq = 101 + row.maxId;
  return `SSR-M-${String(nextSeq).padStart(6, '0')}`;
}

export function generateNextCertificateCode(db: DatabaseSync): string {
  const rows = db
    .prepare("SELECT certificate_code FROM course_certificates WHERE certificate_code IS NOT NULL AND certificate_code != ''")
    .all() as Array<{ certificate_code: string }>;
  let maxSeq = 0;
  for (const row of rows) {
    const match = row.certificate_code.trim().match(/(\d+)$/);
    if (!match) continue;
    const seq = Number.parseInt(match[1], 10);
    if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
  }
  return `SSR-CERT-${String(maxSeq + 1).padStart(3, '0')}`;
}
