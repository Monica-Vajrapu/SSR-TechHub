export interface QuizQuestion {
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export type ModuleLevel =
  | 'Beginner'
  | 'Foundation'
  | 'Intermediate'
  | 'Applied'
  | 'Advanced'
  | 'Capstone';

export const MODULE_LEVELS: ModuleLevel[] = [
  'Beginner',
  'Foundation',
  'Intermediate',
  'Applied',
  'Advanced',
  'Capstone',
];

export const COURSE_MODULE_QUIZZES: Record<string, QuizQuestion[][]> = {
  'full-stack-development': [
    // Module 1: Beginner — Web Foundations & HTML5
    [
      {
        question: 'Which HTTP status code indicates a successful GET response?',
        options: ['200 OK', '301 Moved', '404 Not Found', '500 Server Error'],
        correctIndex: 0,
        explanation: '200 OK confirms the server successfully processed the request and returned data.',
      },
      {
        question: 'Which HTML5 tag is best for the main navigation menu of a website?',
        options: ['<div>', '<nav>', '<section>', '<span>'],
        correctIndex: 1,
        explanation: '<nav> is the semantic landmark specifically intended for navigation links.',
      },
      {
        question: 'Which attribute ensures a text input cannot be left empty before submitting a form?',
        options: ['placeholder', 'required', 'disabled', 'readonly'],
        correctIndex: 1,
        explanation: 'The required attribute triggers built-in browser form validation if left empty.',
      },
      {
        question: 'What does ARIA primarily improve in web applications?',
        options: ['Database speed', 'Accessibility for assistive tech', 'Image compression', 'CSS colors'],
        correctIndex: 1,
        explanation: 'ARIA attributes help screen readers and assistive technologies interpret UI elements.',
      },
      {
        question: 'Which tag belongs inside <head> to control mobile viewport scaling?',
        options: ['<meta name="viewport">', '<header>', '<script src="mobile">', '<link rel="view">'],
        correctIndex: 0,
        explanation: 'The viewport meta tag tells mobile browsers how to scale page width.',
      },
    ],
    // Module 2: Foundation — CSS3, Flexbox, Grid & Tailwind
    [
      {
        question: 'Which CSS property enables flexible row or column layout on a container?',
        options: ['display: block', 'display: flex', 'position: relative', 'float: left'],
        correctIndex: 1,
        explanation: 'display: flex creates a flex container for one-dimensional row/column alignment.',
      },
      {
        question: 'In CSS Box Model, which area sits between the content and the border?',
        options: ['Margin', 'Padding', 'Outline', 'Gap'],
        correctIndex: 1,
        explanation: 'Padding adds inner spacing between element content and its border.',
      },
      {
        question: 'Which layout system is best designed for simultaneous 2D rows AND columns?',
        options: ['CSS Grid', 'Float', 'Inline-block', 'Static flow'],
        correctIndex: 0,
        explanation: 'CSS Grid natively manages both rows and columns at the same time.',
      },
      {
        question: 'In Tailwind CSS, what does the prefix "md:" indicate?',
        options: ['Medium font size only', 'Styles applied from medium breakpoint upward', 'Markdown text', 'Middle alignment'],
        correctIndex: 1,
        explanation: 'Responsive prefixes like md: apply utility styles at min-width: 768px and above.',
      },
      {
        question: 'Why is mobile-first responsive CSS recommended?',
        options: ['Desktops ignore CSS', 'It keeps base styles light and progressively enhances larger screens', 'It disables images', 'It removes media queries'],
        correctIndex: 1,
        explanation: 'Starting with small-screen defaults ensures fast loading and cleaner overrides.',
      },
    ],
    // Module 3: Intermediate — JavaScript & TypeScript
    [
      {
        question: 'What does a JavaScript Promise represent?',
        options: ['A CSS animation', 'The eventual result of an asynchronous operation', 'A synchronous loop', 'A DOM element'],
        correctIndex: 1,
        explanation: 'Promises resolve or reject when async tasks like network calls finish.',
      },
      {
        question: 'Which keyword pauses execution inside an async function until a Promise settles?',
        options: ['yield', 'defer', 'await', 'stop'],
        correctIndex: 2,
        explanation: 'await waits for a Promise to settle inside an async function.',
      },
      {
        question: 'What is the primary benefit of TypeScript over plain JavaScript?',
        options: ['It replaces HTML', 'Static type checking before runtime', 'It removes the browser', 'It encrypts passwords'],
        correctIndex: 1,
        explanation: 'TypeScript catches type mismatches during development and compilation.',
      },
      {
        question: 'Which array method returns a new array containing only items matching a condition?',
        options: ['forEach()', 'filter()', 'push()', 'reduce()'],
        correctIndex: 1,
        explanation: 'filter() creates a new array with elements where the predicate returns true.',
      },
      {
        question: 'What is a closure in JavaScript?',
        options: ['Closing a browser tab', 'A function retaining access to its outer lexical scope', 'A CSS border radius', 'A try/catch block'],
        correctIndex: 1,
        explanation: 'Closures remember variables from the scope where the function was created.',
      },
    ],
    // Module 4: Applied — React Frontend Engineering
    [
      {
        question: 'Which React hook is used to manage local component state?',
        options: ['useEffect', 'useState', 'useMemo', 'useId'],
        correctIndex: 1,
        explanation: 'useState stores reactive local state and triggers re-renders on updates.',
      },
      {
        question: 'Why must items in a rendered React list have a unique "key" prop?',
        options: ['For SEO ranking', 'To help React accurately reconcile list updates', 'To apply CSS colors', 'To validate forms'],
        correctIndex: 1,
        explanation: 'Keys let React track which list items changed, were added, or removed.',
      },
      {
        question: 'When does useEffect with an empty dependency array [] run?',
        options: ['On every render', 'Once after initial mount', 'Only on unmount', 'Never'],
        correctIndex: 1,
        explanation: 'An empty dependency array runs the effect once after the component mounts.',
      },
      {
        question: 'What is the purpose of React Context API?',
        options: ['Sharing state across deeply nested components without prop drilling', 'Writing SQL queries', 'Bundling images', 'Compiling TypeScript'],
        correctIndex: 0,
        explanation: 'Context passes data like auth user or theme through the component tree.',
      },
      {
        question: 'How should you update an array in React state?',
        options: ['Mutate it directly with push()', 'Pass a new copied array to the state setter', 'Use delete arr[0]', 'Reload the page'],
        correctIndex: 1,
        explanation: 'Immutable updates ensure React detects the reference change and re-renders.',
      },
    ],
    // Module 5: Advanced — Node.js, Express, Auth & SQL
    [
      {
        question: 'Why should parameterized SQL queries (?) always be used instead of string concatenation?',
        options: ['Shorter code', 'Prevent SQL injection vulnerabilities', 'Faster CSS loading', 'Enable dark mode'],
        correctIndex: 1,
        explanation: 'Parameterized queries separate SQL logic from untrusted user data.',
      },
      {
        question: 'Which method securely hashes passwords with a unique per-user salt in Node.js?',
        options: ['Base64 encoding', 'crypto.scryptSync with random salt', 'MD5 without salt', 'JSON.stringify'],
        correctIndex: 1,
        explanation: 'scrypt is a memory-hard key derivation function suitable for password storage.',
      },
      {
        question: 'What is the role of Express middleware?',
        options: ['Style HTML buttons', 'Process requests/responses (e.g., auth, logging, JSON parsing) before route handlers', 'Store images in RAM', 'Render React JSX'],
        correctIndex: 1,
        explanation: 'Middleware functions run sequentially in the request-response pipeline.',
      },
      {
        question: 'Which HTTP status code should an API return when authentication is missing or invalid?',
        options: ['200', '201', '401', '404'],
        correctIndex: 2,
        explanation: '401 Unauthorized indicates valid authentication credentials are required.',
      },
      {
        question: 'What does a SQL UNIQUE constraint enforce?',
        options: ['Faster sorting', 'No duplicate values allowed in the specified column(s)', 'Automatic backups', 'Encryption at rest'],
        correctIndex: 1,
        explanation: 'UNIQUE prevents duplicate records at the database engine level.',
      },
    ],
    // Module 6: Capstone — Testing, Performance & Deployment
    [
      {
        question: 'Where should secret API keys be stored in a production full-stack app?',
        options: ['Hardcoded inside React components', 'Public GitHub README', 'Server-side environment variables', 'Browser localStorage'],
        correctIndex: 2,
        explanation: 'Secrets must stay on the server via environment variables, never exposed to browsers.',
      },
      {
        question: 'What does running "tsc --noEmit" verify?',
        options: ['Deploys to Vercel', 'Checks TypeScript types without outputting JS files', 'Starts Express server', 'Installs npm packages'],
        correctIndex: 1,
        explanation: 'It validates type safety across the codebase without writing compiled files.',
      },
      {
        question: 'Why are database indexes useful on foreign keys and search columns?',
        options: ['Reduce query lookup time on larger tables', 'Hide table columns', 'Replace passwords', 'Minify CSS'],
        correctIndex: 0,
        explanation: 'Indexes speed up SELECT filtering and JOIN operations.',
      },
      {
        question: 'Which response status indicates a duplicate resource conflict (e.g. second test attempt)?',
        options: ['204', '302', '409', '503'],
        correctIndex: 2,
        explanation: '409 Conflict clearly signals the action violates current resource state.',
      },
      {
        question: 'What is the goal of a production health check endpoint like /api/health?',
        options: ['Reset the database', 'Verify API and database connectivity are operational', 'Expose user passwords', 'Serve static CSS'],
        correctIndex: 1,
        explanation: 'Health checks help monitor whether the live backend is running properly.',
      },
    ],
  ],

  'web-designing': [
    [
      {
        question: 'Which factor ensures body text is readable against its background?',
        options: ['Neon gradients', 'Strong WCAG color contrast ratio', 'Tiny 8px font size', 'Centered paragraphs only'],
        correctIndex: 1,
        explanation: 'Adequate contrast (at least 4.5:1 for normal text) guarantees readability.',
      },
      {
        question: 'What does visual hierarchy help a visitor do first?',
        options: ['Notice the most important heading and action immediately', 'Download extra fonts', 'Close the page', 'Ignore navigation'],
        correctIndex: 0,
        explanation: 'Size, weight, and spacing guide the user eye from primary message to CTA.',
      },
      {
        question: 'How many font families are typically recommended for a clean brand website?',
        options: ['1 to 2 complementary families', '6 to 8 display fonts', 'At least 10 fonts', 'Only cursive fonts'],
        correctIndex: 0,
        explanation: 'Limiting to 1–2 font families creates consistency and crisp professionalism.',
      },
      {
        question: 'What is whitespace (negative space) used for in UI design?',
        options: ['Wasting screen space', 'Improving clarity, grouping, and visual breathing room', 'Hiding buttons', 'Slowing load times'],
        correctIndex: 1,
        explanation: 'Generous spacing separates sections and improves scannability.',
      },
      {
        question: 'What does WCAG stand for?',
        options: ['Web Content Accessibility Guidelines', 'Web Color Animation Group', 'Website CSS Alignment Grid', 'Wide Canvas Art Generator'],
        correctIndex: 0,
        explanation: 'WCAG sets international standards for accessible web design.',
      },
    ],
    [
      {
        question: 'What is the key benefit of Auto Layout in Figma?',
        options: ['Compresses PNGs', 'Frames automatically resize and align when content changes', 'Uploads sites to DNS', 'Removes typography'],
        correctIndex: 1,
        explanation: 'Auto Layout mirrors CSS Flexbox for responsive design components.',
      },
      {
        question: 'Why create reusable component variants in Figma?',
        options: ['Manage button/input states (hover, disabled) consistently', 'Prevent exporting SVG', 'Disable collaboration', 'Randomize colors'],
        correctIndex: 0,
        explanation: 'Variants keep interactive UI states unified across an entire design system.',
      },
      {
        question: 'Which file format stays sharp at any screen size for icons and logos?',
        options: ['BMP', 'SVG', 'JPEG', 'GIF'],
        correctIndex: 1,
        explanation: 'SVG is vector-based and scales infinitely without losing sharpness.',
      },
      {
        question: 'What is a wireframe used for early in a project?',
        options: ['Final photography', 'Low-fidelity layout structure and user flow planning', 'Database indexing', 'SSL setup'],
        correctIndex: 1,
        explanation: 'Wireframes clarify content placement before investing in polished visuals.',
      },
      {
        question: 'What does developer handoff in Figma provide?',
        options: ['Server passwords', 'Spacing, typography, colors, and exported assets', 'Domain registration', 'Bank details'],
        correctIndex: 1,
        explanation: 'Inspect panels communicate exact measurements and styles to engineers.',
      },
    ],
    [
      {
        question: 'Which HTML element provides alternative text for an image when it cannot load?',
        options: ['title', 'alt', 'src', 'href'],
        correctIndex: 1,
        explanation: 'The alt attribute describes images for accessibility and broken links.',
      },
      {
        question: 'Which HTML5 tag wraps the top introductory band of a page or article?',
        options: ['<footer>', '<header>', '<aside>', '<code>'],
        correctIndex: 1,
        explanation: '<header> represents introductory content or navigation aids.',
      },
      {
        question: 'Which input type automatically validates basic email format in browsers?',
        options: ['type="text"', 'type="email"', 'type="mail"', 'type="address"'],
        correctIndex: 1,
        explanation: 'type="email" activates built-in email validation and mobile @ keyboards.',
      },
      {
        question: 'Why link a <label> with an input using "for" and "id"?',
        options: ['Changes page font', 'Clicking the label focuses the input and aids screen readers', 'Makes images responsive', 'Adds shadows'],
        correctIndex: 1,
        explanation: 'Proper label association improves both usability and accessibility.',
      },
      {
        question: 'Which heading tag should typically appear once for the main page topic?',
        options: ['<h1>', '<h4>', '<h6>', '<p>'],
        correctIndex: 0,
        explanation: 'Using a single clear <h1> anchors document outline and SEO.',
      },
    ],
    [
      {
        question: 'Which CSS property creates smooth visual changes on hover?',
        options: ['transition', 'float', 'overflow', 'clear'],
        correctIndex: 0,
        explanation: 'transition interpolates CSS property changes smoothly over time.',
      },
      {
        question: 'What does "grid-cols-1 md:grid-cols-3" do in Tailwind CSS?',
        options: ['Always shows 3 columns', '1 column on mobile, 3 columns from md breakpoint upward', 'Hides on mobile', 'Creates 3 rows'],
        correctIndex: 1,
        explanation: 'It adapts grid columns responsively across mobile and desktop screens.',
      },
      {
        question: 'Which property prevents an image from stretching unevenly inside a fixed card box?',
        options: ['object-fit: cover', 'text-align: center', 'z-index: 10', 'visibility: hidden'],
        correctIndex: 0,
        explanation: 'object-fit: cover crops proportionally while filling the container.',
      },
      {
        question: 'Which CSS unit scales relative to the root font size?',
        options: ['px', 'rem', 'cm', 'pt'],
        correctIndex: 1,
        explanation: 'rem respects root/user font-size preferences for scalable UI.',
      },
      {
        question: 'What do media queries enable in CSS?',
        options: ['Database queries', 'Different styles depending on viewport width or device features', 'Sending emails', 'Video editing'],
        correctIndex: 1,
        explanation: 'Media queries make layouts respond gracefully across devices.',
      },
    ],
    [
      {
        question: 'What is a micro-interaction in UI design?',
        options: ['A full backend migration', 'Subtle feedback like button hover, toggle slide, or loading pulse', 'A 10-page PDF', 'DNS propagation'],
        correctIndex: 1,
        explanation: 'Micro-interactions confirm user actions and elevate perceived polish.',
      },
      {
        question: 'Why design explicit focus-visible outlines on buttons and links?',
        options: ['For decorative borders', 'Keyboard users need to see which element is active', 'To hide text', 'To disable clicks'],
        correctIndex: 1,
        explanation: 'Visible focus states are essential for keyboard accessibility.',
      },
      {
        question: 'What is a design system?',
        options: ['A single hero image', 'Standardized tokens, typography, colors, and reusable UI components', 'An antivirus tool', 'A hosting plan'],
        correctIndex: 1,
        explanation: 'Design systems keep large websites visually coherent and fast to build.',
      },
      {
        question: 'Which color role is typically reserved for primary call-to-action buttons?',
        options: ['Muted border gray', 'High-contrast accent brand color', 'Page background color', 'Disabled text gray'],
        correctIndex: 1,
        explanation: 'Primary actions should visually stand out from neutral surfaces.',
      },
      {
        question: 'What does CLS (Cumulative Layout Shift) measure?',
        options: ['Password strength', 'Unexpected visual jumping of elements while a page loads', 'Total font files', 'CSS file lines'],
        correctIndex: 1,
        explanation: 'Setting explicit image dimensions prevents jarring layout shifts.',
      },
    ],
    [
      {
        question: 'Before launching a client business website, what must be tested across devices?',
        options: ['Only desktop Chrome', 'Mobile, tablet, and desktop layouts plus forms and links', 'Only print view', 'Only dark mode'],
        correctIndex: 1,
        explanation: 'Cross-device QA ensures real visitors experience zero broken layouts.',
      },
      {
        question: 'Which modern image format offers strong compression for web photos?',
        options: ['BMP', 'WebP', 'TIFF', 'PSD'],
        correctIndex: 1,
        explanation: 'WebP achieves much smaller file sizes than PNG/JPEG with sharp quality.',
      },
      {
        question: 'What is the purpose of Open Graph (og:title, og:image) meta tags?',
        options: ['Improve rich preview cards when links are shared on WhatsApp/social media', 'Store CSS styles', 'Compress JavaScript', 'Run SQL backups'],
        correctIndex: 0,
        explanation: 'Social platforms read OG tags to render link titles, descriptions, and thumbnails.',
      },
      {
        question: 'Why audit page speed before handoff?',
        options: ['Faster pages reduce bounce rate and improve SEO', 'Slow sites rank higher', 'Removes mobile support', 'Hides logo'],
        correctIndex: 0,
        explanation: 'Fast Core Web Vitals keep users engaged and boost search ranking.',
      },
      {
        question: 'What makes a web designer portfolio strongest to employers?',
        options: ['Only raw screenshots', 'Live responsive projects explaining problem, design process, and outcome', 'Unreadable code dumps', 'Stock templates only'],
        correctIndex: 1,
        explanation: 'Case studies demonstrate real problem-solving alongside visual craft.',
      },
    ],
  ],

  'digital-marketing': [
    [
      {
        question: 'What are the three core stages of a classic marketing funnel?',
        options: ['Awareness, Consideration, Conversion', 'Coding, Testing, Hosting', 'Design, Print, Ship', 'Draft, Delete, Ignore'],
        correctIndex: 0,
        explanation: 'Funnels guide audiences from discovering a brand to taking action.',
      },
      {
        question: 'What is a buyer persona?',
        options: ['A website server', 'A research-based profile of your ideal target customer', 'An invoice number', 'A payment gateway'],
        correctIndex: 1,
        explanation: 'Personas clarify customer goals, pain points, and buying behavior.',
      },
      {
        question: 'Which metric measures the percentage of visitors who complete a desired goal?',
        options: ['Conversion Rate', 'Font Size', 'Page Height', 'Color Contrast'],
        correctIndex: 0,
        explanation: 'Conversion Rate = (Conversions / Total Visitors) × 100.',
      },
      {
        question: 'What is a Landing Page CTA?',
        options: ['Call To Action prompting the visitor to enroll, call, or buy', 'CSS Text Alignment', 'Cache Transfer API', 'Copyright Tag Area'],
        correctIndex: 0,
        explanation: 'Clear CTAs turn page traffic into leads or sales.',
      },
      {
        question: 'Why perform competitor analysis before launching campaigns?',
        options: ['Copy passwords', 'Understand positioning, offers, and gaps to differentiate your brand', 'Disable ads', 'Lower internet speed'],
        correctIndex: 1,
        explanation: 'Knowing competitor messaging helps highlight your unique value.',
      },
    ],
    [
      {
        question: 'What does SEO stand for?',
        options: ['Search Engine Optimization', 'Social Email Outreach', 'Server Error Output', 'Sales Event Order'],
        correctIndex: 0,
        explanation: 'SEO improves organic visibility in search engine results.',
      },
      {
        question: 'Which keyword type shows the strongest purchase intent?',
        options: ['"what is python"', '"best full stack course near me fee"', '"computer history"', '"coding meme"'],
        correctIndex: 1,
        explanation: 'Commercial/transactional keywords indicate readiness to enroll or buy.',
      },
      {
        question: 'Which file helps search engines discover all important URLs on a website?',
        options: ['sitemap.xml', 'readme.txt', 'styles.css', 'favicon.ico'],
        correctIndex: 0,
        explanation: 'XML sitemaps list indexable URLs for search engine crawlers.',
      },
      {
        question: 'What is most critical for ranking a local training institute on Google Maps?',
        options: ['Google Business Profile accuracy, reviews, and local keywords', 'Hiding address', 'Random hashtags', 'Using Flash'],
        correctIndex: 0,
        explanation: 'Complete GBP info and authentic reviews drive Local Pack rankings.',
      },
      {
        question: 'What does an on-page meta description influence most?',
        options: ['Click-through rate (CTR) from search result snippets', 'Server RAM', 'SSL expiry', 'Database size'],
        correctIndex: 0,
        explanation: 'Compelling descriptions encourage searchers to click your result.',
      },
    ],
    [
      {
        question: 'In Google Ads, what is PPC?',
        options: ['Pay-Per-Click', 'Post-Page-Cache', 'Paid-Print-Card', 'Pixel-Per-Column'],
        correctIndex: 0,
        explanation: 'Advertisers pay each time a user clicks the sponsored ad.',
      },
      {
        question: 'Why add negative keywords to a Google Search campaign?',
        options: ['Block irrelevant search queries and save ad budget', 'Increase fake clicks', 'Delete your website', 'Hide phone numbers'],
        correctIndex: 0,
        explanation: 'Negative keywords prevent ads from triggering on low-intent searches.',
      },
      {
        question: 'Which factor improves Google Ads Quality Score?',
        options: ['Ad relevance, expected CTR, and landing page experience', 'Ignoring mobile users', 'Broken links', 'Zero keywords'],
        correctIndex: 0,
        explanation: 'Higher Quality Score can lower cost-per-click and improve ad position.',
      },
      {
        question: 'What does CTR stand for?',
        options: ['Click-Through Rate', 'Cost-To-Rank', 'Customer-Time-Ratio', 'Campaign-Total-Reach'],
        correctIndex: 0,
        explanation: 'CTR = (Clicks / Impressions) × 100.',
      },
      {
        question: 'Which match type gives the tightest control over triggering search queries?',
        options: ['Exact match [keyword]', 'Broad match keyword', 'Auto match', 'Random match'],
        correctIndex: 0,
        explanation: 'Exact match targets searches matching the exact meaning or intent.',
      },
    ],
    [
      {
        question: 'What does installing a Meta Pixel on your website enable?',
        options: ['Track conversions, retarget visitors, and build lookalike audiences', 'Speed up Wi-Fi', 'Edit photos', 'Print invoices'],
        correctIndex: 0,
        explanation: 'Pixels report user actions back to Meta Ads for optimization.',
      },
      {
        question: 'What is a Lookalike Audience in Meta Ads?',
        options: ['People similar to your existing customers or leads', 'Duplicate admin logins', 'Spam bots', 'Competitor passwords'],
        correctIndex: 0,
        explanation: 'Meta finds new users sharing behaviors with your seed audience.',
      },
      {
        question: 'What is A/B testing in ad campaigns?',
        options: ['Running two creative/copy variations to see which performs better', 'Deleting all ads', 'Posting only once a year', 'Using identical ads twice'],
        correctIndex: 0,
        explanation: 'Controlled experiments reveal higher-converting creatives.',
      },
      {
        question: 'What does ROAS measure?',
        options: ['Return On Ad Spend (Revenue / Ad Cost)', 'Reach Of Audio Signals', 'Rate Of Account Signout', 'Ranking On App Store'],
        correctIndex: 0,
        explanation: 'ROAS shows how many rupees of revenue each rupee spent on ads generates.',
      },
      {
        question: 'Which format works well for immediate local student inquiries on Meta?',
        options: ['Click-to-WhatsApp lead ads', 'Blank text posts', 'Unlinked PDFs', 'Offline flyers only'],
        correctIndex: 0,
        explanation: 'WhatsApp ads reduce friction and start real-time counseling chats.',
      },
    ],
    [
      {
        question: 'What are UTM parameters added to URLs used for?',
        options: ['Track exact source, medium, and campaign in analytics', 'Encrypt passwords', 'Compress images', 'Host videos'],
        correctIndex: 0,
        explanation: 'UTMs show which specific link or ad drove traffic and conversions.',
      },
      {
        question: 'In Google Analytics 4 (GA4), everything is tracked primarily as:',
        options: ['Events', 'Static hits only', 'Print jobs', 'Emails'],
        correctIndex: 0,
        explanation: 'GA4 uses an event-based data model (page_view, click, purchase, etc.).',
      },
      {
        question: 'What is an email drip campaign?',
        options: ['Automated sequence of emails sent based on time or user action', 'Deleting subscriber lists', 'Sending one spam blast', 'Printing letters'],
        correctIndex: 0,
        explanation: 'Drip sequences nurture leads gradually toward enrollment.',
      },
      {
        question: 'Which KPI best tracks lead acquisition cost?',
        options: ['CPL (Cost Per Lead)', 'CPM (only impressions)', 'Word Count', 'Font Weight'],
        correctIndex: 0,
        explanation: 'CPL = Total Ad Spend / Number of Qualified Leads.',
      },
      {
        question: 'What does remarketing target?',
        options: ['Users who already visited your website or engaged with your content', 'People without internet', 'Unrelated industries', 'Fake traffic'],
        correctIndex: 0,
        explanation: 'Warm audiences convert significantly better than cold traffic.',
      },
    ],
    [
      {
        question: 'What should a monthly client digital marketing report highlight?',
        options: ['KPIs, leads/revenue generated, ad spend efficiency, and next-month actions', 'Raw server logs', 'Only vanity likes', 'Nothing about cost'],
        correctIndex: 0,
        explanation: 'Business-focused reporting ties marketing activity directly to ROI.',
      },
      {
        question: 'Why combine SEO with paid Google/Meta ads?',
        options: ['Ads capture immediate leads while SEO builds compounding organic traffic', 'SEO breaks ads', 'They cancel each other', 'Avoid analytics'],
        correctIndex: 0,
        explanation: 'Balanced acquisition delivers both short-term results and long-term cost reduction.',
      },
      {
        question: 'What is Customer Lifetime Value (CLV / LTV)?',
        options: ['Total net revenue expected from a customer over their relationship', 'Daily ad budget', 'Page load time', 'Email bounce count'],
        correctIndex: 0,
        explanation: 'Knowing LTV determines how much you can profitably spend to acquire a student.',
      },
      {
        question: 'Which practice keeps email deliverability high?',
        options: ['Clean lists, double opt-in, and relevant content', 'Buying random email lists', 'All-caps spam subjects', 'Hiding unsubscribe links'],
        correctIndex: 0,
        explanation: 'Permission-based lists protect sender reputation and inbox placement.',
      },
      {
        question: 'What is attribution modeling in analytics?',
        options: ['Assigning conversion credit across marketing touchpoints', 'Drawing website icons', 'Setting server ports', 'Editing reels'],
        correctIndex: 0,
        explanation: 'Attribution reveals which channels assist and close conversions.',
      },
    ],
  ],

  'computer-basics': [
    [
      {
        question: 'Which component acts as the "brain" executing instructions inside a computer?',
        options: ['CPU', 'Monitor', 'Keyboard', 'Speaker'],
        correctIndex: 0,
        explanation: 'The Central Processing Unit performs calculations and executes programs.',
      },
      {
        question: 'Which storage drive is significantly faster for booting Windows and apps?',
        options: ['SSD', 'Floppy Disk', 'CD-ROM', 'Old tape drive'],
        correctIndex: 0,
        explanation: 'Solid State Drives (SSD) have no moving parts and much faster read/write speeds.',
      },
      {
        question: 'What happens to data in RAM when power is turned off?',
        options: ['It is permanently saved', 'It is cleared (volatile memory)', 'It moves to the printer', 'It gets emailed'],
        correctIndex: 1,
        explanation: 'RAM is temporary working memory cleared on shutdown.',
      },
      {
        question: 'Which device is an INPUT device?',
        options: ['Monitor', 'Keyboard', 'Printer', 'Projector'],
        correctIndex: 1,
        explanation: 'A keyboard sends typed input data into the computer.',
      },
      {
        question: 'What is the safest way to turn off a desktop computer?',
        options: ['Pull the wall plug', 'Use Start → Power → Shut down', 'Hold reset forever', 'Press print screen'],
        correctIndex: 1,
        explanation: 'Proper shutdown closes apps cleanly and prevents file corruption.',
      },
    ],
    [
      {
        question: 'Which shortcut quickly copies selected files or text in Windows?',
        options: ['Ctrl + C', 'Ctrl + P', 'Ctrl + Z', 'Ctrl + F'],
        correctIndex: 0,
        explanation: 'Ctrl + C copies the selection to the clipboard.',
      },
      {
        question: 'Which shortcut undoes the last action?',
        options: ['Ctrl + S', 'Ctrl + Z', 'Ctrl + X', 'Ctrl + A'],
        correctIndex: 1,
        explanation: 'Ctrl + Z reverses the most recent edit or file action.',
      },
      {
        question: 'Why compress multiple files into a .zip archive?',
        options: ['Reduce total size and bundle into one easy-to-share file', 'Delete them permanently', 'Convert to audio', 'Break the OS'],
        correctIndex: 0,
        explanation: 'ZIP archives simplify emailing and backing up folders.',
      },
      {
        question: 'Where should you go to remove unused installed programs safely on Windows?',
        options: ['Settings → Apps → Installed Apps', 'Randomly delete C:\\Windows files', 'Empty keyboard', 'Restart router'],
        correctIndex: 0,
        explanation: 'Using the built-in uninstaller cleans program files and registry entries safely.',
      },
      {
        question: 'What does pressing Win + E open?',
        options: ['File Explorer', 'Calculator', 'Camera', 'Shutdown dialog'],
        correctIndex: 0,
        explanation: 'Win + E instantly launches File Explorer.',
      },
    ],
    [
      {
        question: 'Which keys are on the standard home row for left-hand typing?',
        options: ['A S D F', 'Q W E R', 'Z X C V', '1 2 3 4'],
        correctIndex: 0,
        explanation: 'Touch typing anchors left fingers on A S D F and right fingers on J K L ;.',
      },
      {
        question: 'Which shortcut saves your current document immediately?',
        options: ['Ctrl + S', 'Ctrl + N', 'Ctrl + W', 'Ctrl + D'],
        correctIndex: 0,
        explanation: 'Ctrl + S saves progress to prevent data loss.',
      },
      {
        question: 'What does Ctrl + F do inside documents and browsers?',
        options: ['Opens Find/Search box', 'Formats disk', 'Opens fullscreen', 'Closes tab'],
        correctIndex: 0,
        explanation: 'Ctrl + F searches for words on the current page or document.',
      },
      {
        question: 'What is Telugu phonetic typing?',
        options: ['Typing English pronunciation (e.g., "telugu") to produce తెలుగు script', 'Drawing with mouse only', 'Voice recording only', 'Printing numbers'],
        correctIndex: 0,
        explanation: 'Phonetic keyboards transliterate English letters into Telugu characters.',
      },
      {
        question: 'What matters first when building typing skill?',
        options: ['Accuracy before speed', 'Looking at keyboard only', 'Smashing keys fast', 'Using one finger'],
        correctIndex: 0,
        explanation: 'Consistent accuracy builds muscle memory, and speed follows naturally.',
      },
    ],
    [
      {
        question: 'In Gmail, what does BCC stand for?',
        options: ['Blind Carbon Copy (hides recipient addresses from others)', 'Backup Cloud Copy', 'Basic Contact Card', 'Browser Cache Clear'],
        correctIndex: 0,
        explanation: 'BCC protects recipient privacy in bulk emails.',
      },
      {
        question: 'What does HTTPS (padlock icon) in a browser address bar indicate?',
        options: ['Encrypted connection between your browser and the website', 'Website is offline', 'Free movies', 'Faster CPU'],
        correctIndex: 0,
        explanation: 'HTTPS protects data sent over the network using TLS encryption.',
      },
      {
        question: 'Where are files saved in Google Drive?',
        options: ['On secure cloud servers accessible from any logged-in device', 'Only on the monitor', 'Inside the keyboard', 'Nowhere'],
        correctIndex: 0,
        explanation: 'Cloud storage lets you back up and access files anywhere.',
      },
      {
        question: 'Which shortcut opens a new browser tab?',
        options: ['Ctrl + T', 'Ctrl + Q', 'Alt + F4', 'Ctrl + L'],
        correctIndex: 0,
        explanation: 'Ctrl + T opens a fresh tab in major browsers.',
      },
      {
        question: 'When sharing a sensitive Google Drive file, which permission is safest?',
        options: ['Specific people with Viewer access', 'Anyone with link can Delete', 'Post password publicly', 'Unknown email'],
        correctIndex: 0,
        explanation: 'Grant only the minimum access required to trusted recipients.',
      },
    ],
    [
      {
        question: 'What should you NEVER share with anyone over phone, SMS, or WhatsApp?',
        options: ['Bank OTP and UPI PIN', 'Institute address', 'Public website URL', 'Course name'],
        correctIndex: 0,
        explanation: 'Real banks and government staff never ask for your OTP or UPI PIN.',
      },
      {
        question: 'What is a phishing message?',
        options: ['A fake email/SMS trying to steal passwords or bank details', 'A Windows update', 'A keyboard shortcut', 'A printer test page'],
        correctIndex: 0,
        explanation: 'Phishing disguises malicious links as urgent trusted notices.',
      },
      {
        question: 'What does Two-Factor Authentication (2FA) add?',
        options: ['A second verification step (e.g. OTP/app code) beyond your password', 'Removes password', 'Doubles font size', 'Disables Wi-Fi'],
        correctIndex: 0,
        explanation: '2FA stops intruders even if your password is leaked.',
      },
      {
        question: 'When paying via UPI, when do you enter your UPI PIN?',
        options: ['Only when SENDING money from your account', 'When receiving money', 'To open a PDF', 'To check weather'],
        correctIndex: 0,
        explanation: 'You never need a UPI PIN to receive money into your account.',
      },
      {
        question: 'Which is the strongest password habit?',
        options: ['Long unique passwords using letters, numbers & symbols', '123456', 'Your birth year', 'Same password everywhere'],
        correctIndex: 0,
        explanation: 'Unique complex passwords reduce credential-stuffing risk.',
      },
    ],
    [
      {
        question: 'What is the 3-2-1 backup principle in simple terms?',
        options: ['Keep multiple copies including an external or cloud backup', 'Delete all files every 3 days', 'Only save on desktop', 'Never update software'],
        correctIndex: 0,
        explanation: 'Cloud plus local backups protect against hardware failure or theft.',
      },
      {
        question: 'Why should you keep your operating system and browser updated?',
        options: ['Security patches fix known vulnerabilities and improve stability', 'Uses more paper', 'Slows down typing', 'Removes folders'],
        correctIndex: 0,
        explanation: 'Updates close security holes exploited by malware.',
      },
      {
        question: 'Which shortcut locks your Windows PC immediately when stepping away?',
        options: ['Win + L', 'Ctrl + C', 'Shift + A', 'F5'],
        correctIndex: 0,
        explanation: 'Win + L protects your session on shared lab or office PCs.',
      },
      {
        question: 'What is a PDF best suited for?',
        options: ['Sharing resumes, certificates, and forms that keep exact layout on all devices', 'Editing video', 'Running antivirus', 'Drawing 3D models'],
        correctIndex: 0,
        explanation: 'PDFs preserve formatting consistently across phones and computers.',
      },
      {
        question: 'How do you safely access official Indian e-governance services?',
        options: ['Verify official .gov.in or .nic.in domains before entering details', 'Click random WhatsApp links', 'Share Aadhaar OTP in chat', 'Use public unencrypted forms'],
        correctIndex: 0,
        explanation: 'Checking official government domain endings avoids scam portals.',
      },
    ],
  ],

  'ms-office': [
    [
      {
        question: 'Which MS Word feature automatically creates a Table of Contents?',
        options: ['Built-in Heading styles (Heading 1, Heading 2)', 'Bold text only', 'Page border', 'Font color'],
        correctIndex: 0,
        explanation: 'Applying Heading styles lets Word generate and update TOCs automatically.',
      },
      {
        question: 'Which Word tool generates personalized letters or certificates for 100 people from Excel?',
        options: ['Mail Merge', 'WordArt', 'Track Changes', 'Drop Cap'],
        correctIndex: 0,
        explanation: 'Mail Merge links Word templates with Excel recipient lists.',
      },
      {
        question: 'What does a Section Break allow in MS Word?',
        options: ['Different headers, footers, or orientation (portrait/landscape) in one document', 'Delete whole file', 'Lock Excel formulas', 'Add audio'],
        correctIndex: 0,
        explanation: 'Section breaks isolate page formatting independently.',
      },
      {
        question: 'Which shortcut selects all text in a Word document?',
        options: ['Ctrl + A', 'Ctrl + D', 'Ctrl + B', 'Ctrl + H'],
        correctIndex: 0,
        explanation: 'Ctrl + A highlights the entire document content.',
      },
      {
        question: 'What does Track Changes help teams do?',
        options: ['Review edits and comments before accepting final text', 'Compress PDFs', 'Run Excel macros', 'Print labels'],
        correctIndex: 0,
        explanation: 'Track Changes records every insertion and deletion for collaboration.',
      },
    ],
    [
      {
        question: 'Every Excel formula must begin with which symbol?',
        options: ['=', '+', '$', '#'],
        correctIndex: 0,
        explanation: 'The equals sign tells Excel to evaluate the cell as a formula.',
      },
      {
        question: 'Which formula counts only cells meeting a specific condition?',
        options: ['COUNTIF', 'SUM', 'MAX', 'LEN'],
        correctIndex: 0,
        explanation: 'COUNTIF(range, criteria) counts matching cells.',
      },
      {
        question: 'What does $A$1 mean in an Excel formula?',
        options: ['Absolute cell reference that stays fixed when copied', 'Dollar currency format only', 'Error code', 'Hidden sheet'],
        correctIndex: 0,
        explanation: 'Dollar signs lock both column and row during fill/copy.',
      },
      {
        question: 'Which feature keeps header row visible while scrolling a large Excel sheet?',
        options: ['Freeze Panes', 'Wrap Text', 'Merge Cells', 'Sort A-Z'],
        correctIndex: 0,
        explanation: 'Freeze Panes locks selected top rows or left columns.',
      },
      {
        question: 'What does =SUM(B2:B10) calculate?',
        options: ['Total of numbers from cell B2 through B10', 'Average of B2 and B10', 'Count of blanks', 'Highest value'],
        correctIndex: 0,
        explanation: 'SUM adds all numeric values in the specified range.',
      },
    ],
    [
      {
        question: 'Which modern lookup function replaces VLOOKUP with left/right lookup flexibility?',
        options: ['XLOOKUP', 'CONCAT', 'TRIM', 'DATE'],
        correctIndex: 0,
        explanation: 'XLOOKUP searches any direction and includes built-in not-found handling.',
      },
      {
        question: 'What is a Pivot Table mainly used for?',
        options: ['Summarize, group, and analyze large datasets without complex formulas', 'Insert clip art', 'Spell check', 'Print envelopes'],
        correctIndex: 0,
        explanation: 'Pivot Tables turn thousands of rows into clean summary reports in seconds.',
      },
      {
        question: 'Which Excel tool creates dropdown lists inside cells?',
        options: ['Data Validation', 'Conditional Formatting', 'Goal Seek', 'Flash Fill'],
        correctIndex: 0,
        explanation: 'Data Validation restricts input to allowed lists or numeric ranges.',
      },
      {
        question: 'What does Conditional Formatting do?',
        options: ['Automatically colors/highlights cells based on their values', 'Sends email alerts', 'Locks workbook', 'Deletes duplicates'],
        correctIndex: 0,
        explanation: 'Visual rules highlight thresholds, trends, or errors instantly.',
      },
      {
        question: 'Which Excel button cleans repeated entries from a list?',
        options: ['Remove Duplicates', 'Text to Columns', 'Protect Sheet', 'Page Setup'],
        correctIndex: 0,
        explanation: 'Remove Duplicates strips duplicate rows based on selected columns.',
      },
    ],
    [
      {
        question: 'Why use Slide Master in PowerPoint?',
        options: ['Apply consistent fonts, colors, and logos across all slides from one place', 'Add audio noise', 'Sort Excel rows', 'Convert to CSV'],
        correctIndex: 0,
        explanation: 'Slide Master controls global layout templates effortlessly.',
      },
      {
        question: 'What is Presenter View useful for?',
        options: ['Viewing speaker notes and timer privately while audience sees only the slide', 'Showing passwords', 'Printing blank pages', 'Recording Excel'],
        correctIndex: 0,
        explanation: 'Presenter View supports confident delivery without cluttering slides.',
      },
      {
        question: 'Which design rule keeps PowerPoint slides clear and readable?',
        options: ['Concise bullet points, clean visuals, and strong contrast', 'Whole paragraphs of 10pt text', '10 flashing animations per word', 'Clashing neon backgrounds'],
        correctIndex: 0,
        explanation: 'Slides reinforce spoken points rather than acting as printed walls of text.',
      },
      {
        question: 'Which key starts a PowerPoint slideshow from the beginning?',
        options: ['F5', 'F1', 'Ctrl + Z', 'Esc'],
        correctIndex: 0,
        explanation: 'F5 launches presentation mode from slide 1.',
      },
      {
        question: 'SmartArt in PowerPoint is ideal for creating:',
        options: ['Org charts, processes, and visual diagrams', 'SQL tables', 'MP3 tracks', 'Pivot formulas'],
        correctIndex: 0,
        explanation: 'SmartArt turns structured lists into polished vector diagrams.',
      },
    ],
    [
      {
        question: 'Which Outlook/email field should hold recipients who only need to be informed?',
        options: ['CC', 'Subject', 'Password', 'Attachment'],
        correctIndex: 0,
        explanation: 'CC (Carbon Copy) keeps stakeholders informed while TO indicates primary action owners.',
      },
      {
        question: 'What do Inbox Rules automate in Outlook?',
        options: ['Move, tag, or categorize incoming emails automatically', 'Delete your Windows OS', 'Format hard drives', 'Design posters'],
        correctIndex: 0,
        explanation: 'Rules keep busy work inboxes organized without manual sorting.',
      },
      {
        question: 'When sending an Excel chart into PowerPoint, what does linking it do?',
        options: ['Updates the slide chart automatically when Excel source data changes', 'Freezes it forever', 'Removes numbers', 'Deletes Excel'],
        correctIndex: 0,
        explanation: 'Linked charts streamline recurring monthly reports.',
      },
      {
        question: 'What does setting a recurring Calendar Invite help with?',
        options: ['Automatically schedules weekly/monthly team meetings with reminders', 'Compresses files', 'Creates Pivot Tables', 'Checks spelling'],
        correctIndex: 0,
        explanation: 'Recurring events prevent missed standing meetings.',
      },
      {
        question: 'Why use clear descriptive email Subject lines?',
        options: ['Recipients immediately understand purpose and can search threads later', 'Hide spam', 'Increase file size', 'Disable reply'],
        correctIndex: 0,
        explanation: 'Actionable subject lines speed up workplace communication.',
      },
    ],
    [
      {
        question: 'Which Excel tool combines data cleanup, transformation, and repeatable import steps?',
        options: ['Power Query', 'WordArt', 'Page Break', 'Note Pad'],
        correctIndex: 0,
        explanation: 'Power Query automates ETL cleanup for recurring CSV/Excel reports.',
      },
      {
        question: 'What does Slicer add to a Pivot Table or Dashboard?',
        options: ['Interactive clickable filter buttons', 'A printer border', 'Font shadow', 'Spell check'],
        correctIndex: 0,
        explanation: 'Slicers let non-technical managers filter dashboards intuitively.',
      },
      {
        question: 'Which Excel error means a lookup value could not be found?',
        options: ['#N/A', '#DIV/0!', '#REF!', '#NAME?'],
        correctIndex: 0,
        explanation: '#N/A signals no matching key was located in the lookup table.',
      },
      {
        question: 'Why use IFERROR around lookup formulas in client reports?',
        options: ['Display clean fallback text instead of ugly error codes', 'Hide wrong passwords', 'Turn off formulas', 'Delete sheets'],
        correctIndex: 0,
        explanation: 'IFERROR keeps executive dashboards clean and readable.',
      },
      {
        question: 'What should you apply before sharing a finalized report externally?',
        options: ['Review print preview, formulas, and export as PDF or protected workbook', 'Delete headers', 'Leave test notes', 'Randomize totals'],
        correctIndex: 0,
        explanation: 'Final QA prevents broken references and formatting errors.',
      },
    ],
  ],

  'tally': [
    [
      {
        question: 'In double-entry accounting, every debit must have a matching:',
        options: ['Credit of equal value', 'Discount', 'Cash bill', 'Inventory item'],
        correctIndex: 0,
        explanation: 'Double-entry bookkeeping ensures Total Debits = Total Credits.',
      },
      {
        question: 'Which Golden Rule applies to Real Accounts (Cash, Machinery)?',
        options: ['Debit what comes in, Credit what goes out', 'Debit the receiver, Credit the giver', 'Debit expenses, Credit income', 'Debit bank only'],
        correctIndex: 0,
        explanation: 'Real accounts represent tangible/intangible assets.',
      },
      {
        question: 'Which TallyPrime shortcut opens Company/Gateway creation features?',
        options: ['Alt + K (Company menu)', 'Ctrl + P', 'Alt + F4', 'Esc only'],
        correctIndex: 0,
        explanation: 'Alt + K accesses company creation, alteration, and selection in TallyPrime.',
      },
      {
        question: 'Under which primary group should a Customer (credit buyer) ledger be placed?',
        options: ['Sundry Debtors', 'Sundry Creditors', 'Direct Expenses', 'Fixed Assets'],
        correctIndex: 0,
        explanation: 'Customers who owe money are Sundry Debtors.',
      },
      {
        question: 'Under which primary group should a Supplier (credit seller) ledger be placed?',
        options: ['Sundry Creditors', 'Sundry Debtors', 'Sales Accounts', 'Capital Account'],
        correctIndex: 0,
        explanation: 'Suppliers you owe money to are Sundry Creditors.',
      },
    ],
    [
      {
        question: 'Which voucher records cash deposited into or withdrawn from a bank account?',
        options: ['Contra Voucher (F4)', 'Sales Voucher (F8)', 'Purchase Voucher (F9)', 'Journal (F7)'],
        correctIndex: 0,
        explanation: 'Contra entries track fund transfers between Cash and Bank ledgers.',
      },
      {
        question: 'Which key opens the Payment Voucher in TallyPrime?',
        options: ['F5', 'F6', 'F8', 'F9'],
        correctIndex: 0,
        explanation: 'F5 = Payment, F6 = Receipt, F8 = Sales, F9 = Purchase.',
      },
      {
        question: 'What does a Bank Reconciliation Statement (BRS) verify?',
        options: ['Differences between book bank balance and actual bank passbook statement', 'Stock barcode', 'Employee salary', 'Laptop RAM'],
        correctIndex: 0,
        explanation: 'BRS catches unpresented cheques and bank charges.',
      },
      {
        question: 'Which voucher is used for Sales Returns from a customer?',
        options: ['Credit Note', 'Debit Note', 'Contra', 'Receipt'],
        correctIndex: 0,
        explanation: 'Credit Notes reduce receivable amounts when goods are returned.',
      },
      {
        question: 'Which voucher records money received from a customer?',
        options: ['Receipt (F6)', 'Payment (F5)', 'Contra (F4)', 'Delivery Note'],
        correctIndex: 0,
        explanation: 'F6 logs incoming cash or bank receipts.',
      },
    ],
    [
      {
        question: 'What is a Godown (Location) used for in TallyPrime?',
        options: ['Tracking where stock items are physically stored across warehouses', 'Recording GST rate', 'Calculating salary', 'Sending email'],
        correctIndex: 0,
        explanation: 'Multiple locations manage inventory movement between warehouses.',
      },
      {
        question: 'What is the purpose of setting Reorder Levels for inventory?',
        options: ['Alerts when stock falls low so fresh orders can be placed on time', 'Deletes expired ledgers', 'Increases tax', 'Closes company'],
        correctIndex: 0,
        explanation: 'Reorder levels prevent stockouts during peak sales.',
      },
      {
        question: 'What tracks product manufacturing/expiry dates in TallyPrime?',
        options: ['Batch-wise details', 'Narration field', 'Cost centre', 'Cheque register'],
        correctIndex: 0,
        explanation: 'Batch tracking is essential for pharmacy, food, and FMCG businesses.',
      },
      {
        question: 'Which voucher transfers inventory from one godown to another?',
        options: ['Stock Journal (Alt + F7)', 'Payment (F5)', 'Receipt (F6)', 'Sales (F8)'],
        correctIndex: 0,
        explanation: 'Stock Journals adjust quantities between locations without sales/purchase.',
      },
      {
        question: 'What does Unit of Measure define for a stock item?',
        options: ['Counting basis such as Nos, Kg, Box, or Ltr', 'Party address', 'IFSC code', 'Tax slab'],
        correctIndex: 0,
        explanation: 'Units ensure quantities and rates calculate accurately.',
      },
    ],
    [
      {
        question: 'Which taxes apply on an intra-state sale (same state) under GST?',
        options: ['CGST + SGST', 'IGST only', 'TDS only', 'No invoice needed'],
        correctIndex: 0,
        explanation: 'Intra-state supply splits GST equally between Central and State GST.',
      },
      {
        question: 'Which tax applies on an inter-state sale (between two different states)?',
        options: ['IGST', 'CGST only', 'SGST only', 'Cess only'],
        correctIndex: 0,
        explanation: 'Integrated GST applies when supplier and place of supply are in different states.',
      },
      {
        question: 'Which GSTR return summarizes outward sales invoices?',
        options: ['GSTR-1', 'GSTR-2B', 'TDS-26Q', 'Form-16'],
        correctIndex: 0,
        explanation: 'GSTR-1 reports details of all outward taxable supplies.',
      },
      {
        question: 'What do HSN/SAC codes identify on GST invoices?',
        options: ['Standardized classification of goods (HSN) and services (SAC)', 'Bank account type', 'Employee ID', 'Wi-Fi password'],
        correctIndex: 0,
        explanation: 'HSN/SAC codes ensure accurate GST tax rate mapping.',
      },
      {
        question: 'What does TDS stand for?',
        options: ['Tax Deducted at Source', 'Total Discount Summary', 'Tally Data Sync', 'Tax Delivery Slip'],
        correctIndex: 0,
        explanation: 'TDS deducts income tax when making specified business payments.',
      },
    ],
    [
      {
        question: 'Which report shows whether an organization made a Net Profit or Net Loss?',
        options: ['Profit & Loss A/c', 'Day Book', 'Godown Summary', 'Bank List'],
        correctIndex: 0,
        explanation: 'P&L compares income against direct and indirect expenses.',
      },
      {
        question: 'Which statement lists Assets and Liabilities as of a specific date?',
        options: ['Balance Sheet', 'Sales Register', 'Cheque Book', 'Payroll Slip'],
        correctIndex: 0,
        explanation: 'The Balance Sheet reflects financial position (Assets = Liabilities + Capital).',
      },
      {
        question: 'What does TallyVault provide?',
        options: ['Encrypted password protection for company accounting data', 'Printer sharing', 'Internet speed boost', 'Video calling'],
        correctIndex: 0,
        explanation: 'TallyVault encrypts company files so unauthorized users cannot view data.',
      },
      {
        question: 'In Payroll, what represents earnings/deductions like Basic Pay, HRA, or PF?',
        options: ['Pay Heads', 'Stock Groups', 'Godowns', 'Cost Categories'],
        correctIndex: 0,
        explanation: 'Pay Heads structure salary computation rules and payslips.',
      },
      {
        question: 'What does a Trial Balance verify?',
        options: ['Arithmetical accuracy confirming total debit and credit balances match', 'Customer phone numbers', 'Stock images', 'Bank OTP'],
        correctIndex: 0,
        explanation: 'Equal debit and credit totals indicate balanced ledger postings.',
      },
    ],
    [
      {
        question: 'What does the Ratio Analysis report help business owners evaluate?',
        options: ['Liquidity, solvency, profitability, and working capital efficiency', 'Printer ink level', 'Keyboard speed', 'Email storage'],
        correctIndex: 0,
        explanation: 'Financial ratios turn raw accounts into actionable management insights.',
      },
      {
        question: 'Why export regular TallyPrime backups to an external/cloud drive?',
        options: ['Protect financial records against PC crash, theft, or ransomware', 'Increase GST rate', 'Delete old entries', 'Slow down reporting'],
        correctIndex: 0,
        explanation: 'Accounting history must be recoverable at all times for audits.',
      },
      {
        question: 'What is Audit Trail (Edit Log) in accounting software?',
        options: ['Permanent history tracking who created, altered, or deleted vouchers', 'Print layout', 'Barcode label', 'Expense category'],
        correctIndex: 0,
        explanation: 'Edit logs satisfy statutory compliance and prevent silent tampering.',
      },
      {
        question: 'What is Cash Flow analysis used to monitor?',
        options: ['Actual cash inflows and outflows over a period', 'Employee birthdays', 'Desk layouts', 'Font colors'],
        correctIndex: 0,
        explanation: 'Even profitable firms need healthy cash flow to pay dues on time.',
      },
      {
        question: 'Before closing the financial year, what should accountants reconcile?',
        options: ['Banks, GST returns, debtor/creditor balances, and closing stock', 'Desktop wallpaper', 'Mouse DPI', 'Browser bookmarks'],
        correctIndex: 0,
        explanation: 'Year-end reconciliation ensures clean audited final accounts.',
      },
    ],
  ],

  'hardware-and-networking': [
    [
      {
        question: 'Which component converts AC wall power into regulated DC power for PC parts?',
        options: ['PSU (Power Supply Unit)', 'GPU', 'CPU Cooler', 'NIC'],
        correctIndex: 0,
        explanation: 'The PSU supplies safe 12V/5V/3.3V DC rails to motherboard and drives.',
      },
      {
        question: 'Why wear an anti-static wrist strap (ESD protection) when touching internal parts?',
        options: ['Prevent static electricity from damaging delicate circuits', 'Make PC faster', 'Clean dust', 'Charge phone'],
        correctIndex: 0,
        explanation: 'Electrostatic discharge can silently fry RAM or motherboard chips.',
      },
      {
        question: 'Which slot holds a modern NVMe SSD directly on the motherboard?',
        options: ['M.2 slot', 'USB 2.0', 'RJ45', 'PS/2'],
        correctIndex: 0,
        explanation: 'M.2 PCIe slots connect high-speed NVMe SSDs directly to CPU/chipset lanes.',
      },
      {
        question: 'What tool checks voltage levels on PSU cables?',
        options: ['Digital Multimeter', 'Screwdriver', 'Cable crimper', 'Hair dryer'],
        correctIndex: 0,
        explanation: 'A multimeter measures DC voltages accurately during power diagnostics.',
      },
      {
        question: 'Why match CPU socket type to motherboard chipset?',
        options: ['Ensure physical and electrical compatibility', 'Change cabinet color', 'Increase Wi-Fi range', 'Add extra fans'],
        correctIndex: 0,
        explanation: 'CPUs only fit and operate in compatible socket designs.',
      },
    ],
    [
      {
        question: 'What is applied between the CPU heatspreader and cooler base?',
        options: ['Thermal paste', 'Cooking oil', 'Glue', 'Water'],
        correctIndex: 0,
        explanation: 'Thermal compound fills microscopic air gaps to transfer heat effectively.',
      },
      {
        question: 'What does POST stand for when a PC powers on?',
        options: ['Power-On Self-Test', 'Printer Output System Tool', 'Port Override Setup Test', 'PC Operating Speed Timer'],
        correctIndex: 0,
        explanation: 'POST checks CPU, RAM, GPU, and key hardware before booting the OS.',
      },
      {
        question: 'What do repeated BIOS beep codes typically indicate?',
        options: ['Specific hardware faults such as unseated RAM or missing GPU', 'Incoming email', 'Full SSD', 'Good Wi-Fi'],
        correctIndex: 0,
        explanation: 'Beep patterns diagnose startup failures when the monitor stays blank.',
      },
      {
        question: 'Which setting in UEFI controls which drive starts first?',
        options: ['Boot Order / Boot Priority', 'Fan RGB', 'Time Zone', 'Audio Volume'],
        correctIndex: 0,
        explanation: 'Boot priority chooses between OS SSD, USB installer, or network boot.',
      },
      {
        question: 'Which type of RAM is currently standard on modern desktops for higher bandwidth?',
        options: ['DDR4 / DDR5', 'SDRAM', 'DDR1', 'SIMM'],
        correctIndex: 0,
        explanation: 'DDR4 and DDR5 deliver fast dual-channel memory performance.',
      },
    ],
    [
      {
        question: 'Which partition scheme is required for modern UEFI systems and drives over 2TB?',
        options: ['GPT', 'MBR', 'FAT12', 'ISO'],
        correctIndex: 0,
        explanation: 'GPT supports disks larger than 2TB and more than four primary partitions.',
      },
      {
        question: 'What do device drivers allow?',
        options: ['Operating system to communicate correctly with hardware components', 'Boost Wi-Fi bills', 'Print without paper', 'Edit photos'],
        correctIndex: 0,
        explanation: 'Chipset, GPU, and network drivers unlock full hardware functionality.',
      },
      {
        question: 'What is a System Restore Point used for?',
        options: ['Roll Windows settings/drivers back to an earlier working state', 'Erase personal photos', 'Format SSD', 'Update BIOS'],
        correctIndex: 0,
        explanation: 'Restore points recover from bad driver or software updates quickly.',
      },
      {
        question: 'What is disk cloning?',
        options: ['Making an exact bootable copy of one drive onto another', 'Defragmenting keyboard', 'Deleting RAM', 'Renaming Wi-Fi'],
        correctIndex: 0,
        explanation: 'Cloning migrates OS, apps, and files smoothly during SSD upgrades.',
      },
      {
        question: 'Why boot into Safe Mode during troubleshooting?',
        options: ['Start Windows with minimal drivers to remove malware or faulty software', 'Play 3D games', 'Format BIOS', 'Overclock CPU'],
        correctIndex: 0,
        explanation: 'Safe Mode isolates software/driver conflicts.',
      },
    ],
    [
      {
        question: 'How many layers are in the OSI networking model?',
        options: ['7 layers', '3 layers', '12 layers', '5 layers'],
        correctIndex: 0,
        explanation: 'Physical, Data Link, Network, Transport, Session, Presentation, Application.',
      },
      {
        question: 'Which connector terminates a Cat6 Ethernet LAN cable?',
        options: ['RJ45', 'HDMI', 'VGA', 'SATA'],
        correctIndex: 0,
        explanation: '8P8C RJ45 plugs connect twisted-pair Ethernet cables.',
      },
      {
        question: 'Which cable wiring standard is most common in modern straight-through Cat6 LANs?',
        options: ['T568B on both ends', 'Random order', 'USB pinout', 'Coaxial'],
        correctIndex: 0,
        explanation: 'Matching T568B on both ends produces a standard straight-through Ethernet cable.',
      },
      {
        question: 'How many bits are in an IPv4 address like 192.168.1.10?',
        options: ['32 bits', '8 bits', '64 bits', '128 bits'],
        correctIndex: 0,
        explanation: 'IPv4 uses four 8-bit octets totaling 32 bits.',
      },
      {
        question: 'Which device connects different networks and routes IP packets?',
        options: ['Router', 'Keyboard', 'Monitor', 'UPS'],
        correctIndex: 0,
        explanation: 'Routers operate at Layer 3 to forward packets between subnets/internet.',
      },
    ],
    [
      {
        question: 'What service automatically assigns IP addresses to devices on a LAN?',
        options: ['DHCP', 'HTTP', 'SMTP', 'FTP'],
        correctIndex: 0,
        explanation: 'DHCP hands out IP, subnet mask, gateway, and DNS settings automatically.',
      },
      {
        question: 'What does DNS translate?',
        options: ['Domain names (google.com) into IP addresses', 'Audio to video', 'AC to DC', 'Text to Telugu'],
        correctIndex: 0,
        explanation: 'DNS acts like the internet address book.',
      },
      {
        question: 'Which command tests basic network reachability to another host?',
        options: ['ping', 'dir', 'copy', 'mkdir'],
        correctIndex: 0,
        explanation: 'ping sends ICMP echo requests to verify connectivity and latency.',
      },
      {
        question: 'Which Wi-Fi security protocol is strongest for modern routers?',
        options: ['WPA3 / WPA2-AES', 'WEP', 'Open (no password)', 'TKIP only'],
        correctIndex: 0,
        explanation: 'WPA3/WPA2-AES encrypts wireless traffic strongly against attacks.',
      },
      {
        question: 'Which Windows command shows your computer IP address, gateway, and DNS?',
        options: ['ipconfig /all', 'format c:', 'calc', 'mspaint'],
        correctIndex: 0,
        explanation: 'ipconfig /all displays full network adapter configuration.',
      },
    ],
    [
      {
        question: 'What does tracert (traceroute) show?',
        options: ['Every router hop packets take to reach a destination', 'CPU temperature', 'Battery health', 'RAM brand'],
        correctIndex: 0,
        explanation: 'traceroute identifies where latency or packet drops occur along the path.',
      },
      {
        question: 'Why divide an office network into VLANs on a managed switch?',
        options: ['Isolate departments/guest Wi-Fi for security and lower broadcast traffic', 'Slow internet', 'Eliminate cables', 'Disable DHCP'],
        correctIndex: 0,
        explanation: 'VLANs logically segment traffic over shared switching hardware.',
      },
      {
        question: 'What does a patch panel organize inside a server rack?',
        options: ['Cleanly terminates permanent wall Cat6 runs for easy patching', 'Generates Wi-Fi', 'Cools CPU', 'Stores backups'],
        correctIndex: 0,
        explanation: 'Patch panels keep structured office cabling neat and maintainable.',
      },
      {
        question: 'Which command verifies DNS lookup for a domain?',
        options: ['nslookup', 'ping -t', 'cls', 'notepad'],
        correctIndex: 0,
        explanation: 'nslookup queries DNS servers directly for IP records.',
      },
      {
        question: 'What is a UPS essential for on lab servers and routers?',
        options: ['Provide backup battery power during outages and guard against voltage surges', 'Boost GPU FPS', 'Replace RAM', 'Share printers'],
        correctIndex: 0,
        explanation: 'UPS prevents sudden power-cut data corruption and downtime.',
      },
    ],
  ],

  'c-programming': [
    [
      {
        question: 'Which function is the mandatory entry point of every C program?',
        options: ['main()', 'start()', 'run()', 'init()'],
        correctIndex: 0,
        explanation: 'Execution always begins inside the main() function.',
      },
      {
        question: 'Which header file provides printf() and scanf()?',
        options: ['<stdio.h>', '<math.h>', '<time.h>', '<ctype.h>'],
        correctIndex: 0,
        explanation: 'Standard Input Output header declares console I/O functions.',
      },
      {
        question: 'Which format specifier prints an integer (int) in printf()?',
        options: ['%d', '%f', '%c', '%s'],
        correctIndex: 0,
        explanation: '%d formats signed decimal integers.',
      },
      {
        question: 'What symbol passes a variable address to scanf()?',
        options: ['&', '*', '#', '%'],
        correctIndex: 0,
        explanation: 'scanf needs the memory address (&var) to write input into the variable.',
      },
      {
        question: 'Which tool compiles C source code into an executable on Linux?',
        options: ['gcc', 'npm', 'pip', 'git'],
        correctIndex: 0,
        explanation: 'GCC (GNU Compiler Collection) translates C code to machine binaries.',
      },
    ],
    [
      {
        question: 'Which loop always executes its body at least once?',
        options: ['do-while', 'for', 'while', 'none'],
        correctIndex: 0,
        explanation: 'do-while evaluates its condition after running the loop body once.',
      },
      {
        question: 'What does the break statement do inside a loop or switch?',
        options: ['Immediately exits the enclosing loop or switch', 'Skips only current iteration', 'Restarts program', 'Declares variable'],
        correctIndex: 0,
        explanation: 'break terminates the innermost loop or switch block.',
      },
      {
        question: 'What does continue do inside a loop?',
        options: ['Skips the rest of the current iteration and jumps to the next check', 'Exits main()', 'Deletes variables', 'Stops compilation'],
        correctIndex: 0,
        explanation: 'continue advances directly to the next loop iteration.',
      },
      {
        question: 'What is an off-by-one error?',
        options: ['Loop runs one time too many or too few (e.g., <= instead of <)', 'Missing semicolon', 'Wrong filename', 'Syntax warning'],
        correctIndex: 0,
        explanation: 'Zero-based indexing makes boundary conditions crucial.',
      },
      {
        question: 'Which operator checks equality between two integers in C?',
        options: ['==', '=', ':=', '=>'],
        correctIndex: 0,
        explanation: '== compares values while = performs assignment.',
      },
    ],
    [
      {
        question: 'What is recursion?',
        options: ['A function calling itself until reaching a base case', 'A nested if statement', 'A global array', 'A comment'],
        correctIndex: 0,
        explanation: 'Recursion breaks problems into smaller self-similar subproblems.',
      },
      {
        question: 'What happens if a recursive function lacks a valid base case?',
        options: ['Stack overflow crash', 'Runs faster', 'Auto returns 0', 'Compiles to SQL'],
        correctIndex: 0,
        explanation: 'Infinite calls exhaust the call stack memory.',
      },
      {
        question: 'In Call by Value, changing a parameter inside a function:',
        options: ['Does NOT alter the caller original variable', 'Always modifies caller', 'Deletes RAM', 'Creates a pointer'],
        correctIndex: 0,
        explanation: 'The function receives a copy of the argument value.',
      },
      {
        question: 'Which storage class keeps a local variable value across multiple function calls?',
        options: ['static', 'auto', 'register', 'void'],
        correctIndex: 0,
        explanation: 'static local variables retain state for the lifetime of the program.',
      },
      {
        question: 'What does a function prototype tell the C compiler?',
        options: ['Function name, return type, and parameter types before definition', 'CPU clock speed', 'File permissions', 'Font size'],
        correctIndex: 0,
        explanation: 'Prototypes let the compiler verify function calls safely.',
      },
    ],
    [
      {
        question: 'What is the index of the first element in a C array?',
        options: ['0', '1', '-1', 'Depends on size'],
        correctIndex: 0,
        explanation: 'C arrays use zero-based indexing.',
      },
      {
        question: 'What terminates every standard C string?',
        options: ["Null character '\\0'", 'Space', 'Period', 'Newline only'],
        correctIndex: 0,
        explanation: 'String functions stop scanning at the null terminator byte.',
      },
      {
        question: 'What does a pointer variable store?',
        options: ['The memory address of another variable', 'Only text', 'HTML tags', 'A compiler flag'],
        correctIndex: 0,
        explanation: 'Pointers hold addresses and dereference them via *.',
      },
      {
        question: 'Which function dynamically allocates uninitialized heap memory in C?',
        options: ['malloc()', 'printf()', 'scanf()', 'strlen()'],
        correctIndex: 0,
        explanation: 'malloc allocates raw bytes on the heap; calloc zero-initializes them.',
      },
      {
        question: 'Which function MUST release memory allocated with malloc/calloc to prevent leaks?',
        options: ['free()', 'delete()', 'clear()', 'close()'],
        correctIndex: 0,
        explanation: 'Always pair every allocation with free() when done.',
      },
    ],
    [
      {
        question: 'How does a struct differ from an array in C?',
        options: ['A struct groups variables of DIFFERENT data types under one name', 'Arrays cannot hold ints', 'Structs only store chars', 'Structs have no memory'],
        correctIndex: 0,
        explanation: 'Structs model real-world records like Student { id, name, score }.',
      },
      {
        question: 'Which operator accesses a struct member through a pointer?',
        options: ['->', '.', '&', '%'],
        correctIndex: 0,
        explanation: 'ptr->member is shorthand for (*ptr).member.',
      },
      {
        question: 'How do members of a union share memory?',
        options: ['All members occupy the same overlapping memory location', 'Each gets separate block', 'Stored on disk', 'No memory used'],
        correctIndex: 0,
        explanation: 'Union size equals its largest member.',
      },
      {
        question: 'Which function opens a file on disk in C?',
        options: ['fopen()', 'openfile()', 'fstart()', 'fread()'],
        correctIndex: 0,
        explanation: 'fopen returns a FILE* stream for reading/writing.',
      },
      {
        question: 'Why call fclose(fp) after reading/writing a file?',
        options: ['Flush buffered output and release the OS file handle', 'Delete the file', 'Compile faster', 'Reset RAM'],
        correctIndex: 0,
        explanation: 'Closing ensures data is safely written and prevents handle leaks.',
      },
    ],
    [
      {
        question: 'What is a dangling pointer?',
        options: ['A pointer referencing memory that has already been freed', 'An initialized int', 'A NULL check', 'A global macro'],
        correctIndex: 0,
        explanation: 'Setting ptr = NULL after free(ptr) avoids dangling pointer bugs.',
      },
      {
        question: 'Which time complexity does Binary Search achieve on a sorted array?',
        options: ['O(log n)', 'O(n²)', 'O(n!)', 'O(n³)'],
        correctIndex: 0,
        explanation: 'Binary search halves the search space each iteration.',
      },
      {
        question: 'What data structure links nodes dynamically using struct pointers?',
        options: ['Linked List', 'Static matrix', 'Single enum', 'Macro'],
        correctIndex: 0,
        explanation: 'Each node stores data and a pointer to the next node.',
      },
      {
        question: 'What prevents multiple inclusion of a C header file?',
        options: ['Include guards (#ifndef / #define / #endif)', 'printf()', 'free()', 'goto'],
        correctIndex: 0,
        explanation: 'Header guards avoid duplicate declaration compile errors.',
      },
      {
        question: 'What does sizeof(int) return?',
        options: ['Number of bytes used by an int on the target platform', 'Maximum loop count', 'Pointer value', 'File size'],
        correctIndex: 0,
        explanation: 'sizeof evaluates storage byte size at compile time.',
      },
    ],
  ],

  'cpp-programming': [
    [
      {
        question: 'Which object handles standard console output in C++?',
        options: ['std::cout', 'printf_cpp', 'Console.Log', 'System.print'],
        correctIndex: 0,
        explanation: 'std::cout writes formatted output via the << insertion operator.',
      },
      {
        question: 'What is the purpose of a namespace in C++?',
        options: ['Prevent name collisions across libraries and files', 'Allocate heap RAM', 'Sort arrays', 'Compile faster'],
        correctIndex: 0,
        explanation: 'Namespaces group identifiers logically (e.g., std::).',
      },
      {
        question: 'How does a C++ reference differ from a raw pointer?',
        options: ['A reference must be initialized and acts as an alias that cannot be reseated', 'References can be NULL safely', 'Pointers cannot point to ints', 'No difference'],
        correctIndex: 0,
        explanation: 'References provide safer aliasing without explicit dereferencing.',
      },
      {
        question: 'What does function overloading allow?',
        options: ['Multiple functions with the same name but different parameter lists', 'Duplicate identical main()', 'Infinite loops', 'Skipping headers'],
        correctIndex: 0,
        explanation: 'The compiler chooses the overload matching argument types/count.',
      },
      {
        question: 'What does the "auto" keyword do in modern C++?',
        options: ['Deduces variable type from its initializer at compile time', 'Makes variable dynamic at runtime', 'Skips memory', 'Deletes variable'],
        correctIndex: 0,
        explanation: 'auto keeps strong static typing while reducing verbose declarations.',
      },
    ],
    [
      {
        question: 'What is encapsulation in OOP?',
        options: ['Bundling data and methods inside a class while restricting direct internal access', 'Copying code', 'Global variables everywhere', 'Deleting classes'],
        correctIndex: 0,
        explanation: 'private/protected members protect object invariants.',
      },
      {
        question: 'When is a class constructor invoked?',
        options: ['Automatically when an object is created', 'Only when deleted', 'Only manually', 'Never'],
        correctIndex: 0,
        explanation: 'Constructors initialize new objects cleanly.',
      },
      {
        question: 'When is a destructor (~ClassName) executed?',
        options: ['Automatically when an object goes out of scope or is deleted', 'At compile time', 'Before main()', 'Only on error'],
        correctIndex: 0,
        explanation: 'Destructors release resources automatically (RAII).',
      },
      {
        question: 'What does the "this" pointer refer to inside a member function?',
        options: ['The address of the current object instance', 'The parent class file', 'Heap start', 'Static counter'],
        correctIndex: 0,
        explanation: 'this points to the invoking object.',
      },
      {
        question: 'Which access specifier restricts access solely to the declaring class and friends?',
        options: ['private', 'public', 'global', 'export'],
        correctIndex: 0,
        explanation: 'private enforces strict encapsulation boundaries.',
      },
    ],
    [
      {
        question: 'Which keyword enables runtime polymorphism in a C++ base class method?',
        options: ['virtual', 'static', 'const', 'inline'],
        correctIndex: 0,
        explanation: 'virtual methods dispatch dynamically via vtable based on object type.',
      },
      {
        question: 'What is a pure virtual function (= 0)?',
        options: ['A method making the class abstract so derived classes must override it', 'A deleted function', 'A static macro', 'A fast loop'],
        correctIndex: 0,
        explanation: 'Pure virtual methods define clean interfaces.',
      },
      {
        question: 'Why should a polymorphic base class have a virtual destructor?',
        options: ['Ensure derived destructors run when deleting via base pointer', 'Speed up cout', 'Prevent copying', 'Remove headers'],
        correctIndex: 0,
        explanation: 'Prevents partial destruction and resource leaks.',
      },
      {
        question: 'What is operator overloading?',
        options: ['Defining custom behavior for operators like + or == on user-defined classes', 'Breaking math', 'Overclocking CPU', 'Adding comments'],
        correctIndex: 0,
        explanation: 'Overloading lets custom types like Complex or Vector behave naturally.',
      },
      {
        question: 'Which inheritance model lets a child inherit from two separate base classes?',
        options: ['Multiple inheritance', 'Single inheritance', 'Zero inheritance', 'Private struct'],
        correctIndex: 0,
        explanation: 'C++ supports multiple inheritance (watch for the diamond problem).',
      },
    ],
    [
      {
        question: 'What do C++ templates enable?',
        options: ['Generic type-safe functions and classes working across multiple data types', 'HTML rendering', 'SQL backups', 'Audio playback'],
        correctIndex: 0,
        explanation: 'Templates power generic containers like std::vector<T>.',
      },
      {
        question: 'Which smart pointer enforces exclusive ownership of a heap object?',
        options: ['std::unique_ptr', 'std::shared_ptr', 'Raw int*', 'void*'],
        correctIndex: 0,
        explanation: 'unique_ptr automatically deletes the object when ownership leaves scope.',
      },
      {
        question: 'Which keywords handle runtime exceptions in C++?',
        options: ['try, catch, throw', 'if, else, end', 'begin, stop, exit', 'open, close, run'],
        correctIndex: 0,
        explanation: 'Exceptions separate error-handling paths cleanly from normal flow.',
      },
      {
        question: 'Which stream class reads data from files in C++?',
        options: ['std::ifstream', 'std::ofstream', 'std::cout', 'std::cerr'],
        correctIndex: 0,
        explanation: 'ifstream = input file stream; ofstream = output file stream.',
      },
      {
        question: 'What problem does std::shared_ptr solve?',
        options: ['Automatic reference-counted cleanup when multiple owners share an object', 'Compile speed', 'Disk encryption', 'Text colors'],
        correctIndex: 0,
        explanation: 'Memory frees automatically when the last shared_ptr releases it.',
      },
    ],
    [
      {
        question: 'Which STL container stores elements contiguously and resizes dynamically?',
        options: ['std::vector', 'std::list', 'std::set', 'std::queue'],
        correctIndex: 0,
        explanation: 'vector offers O(1) random access and cache-friendly contiguous storage.',
      },
      {
        question: 'What is the average lookup complexity of std::unordered_map?',
        options: ['O(1)', 'O(n)', 'O(n²)', 'O(log n)'],
        correctIndex: 0,
        explanation: 'unordered_map uses hashing for constant average lookup time.',
      },
      {
        question: 'Which STL container enforces FIFO (First-In, First-Out) order?',
        options: ['std::queue', 'std::stack', 'std::vector', 'std::set'],
        correctIndex: 0,
        explanation: 'Queues process elements in arrival order.',
      },
      {
        question: 'Which STL container stores unique keys kept in sorted order?',
        options: ['std::set', 'std::vector', 'std::deque', 'std::stack'],
        correctIndex: 0,
        explanation: 'std::set uses a balanced BST to maintain unique sorted elements.',
      },
      {
        question: 'What is the time complexity of std::sort on N elements?',
        options: ['O(n log n)', 'O(n²)', 'O(1)', 'O(log n)'],
        correctIndex: 0,
        explanation: 'std::sort guarantees O(n log n) performance.',
      },
    ],
    [
      {
        question: 'Why pass large std::vector objects by const reference (const vector<int>&)?',
        options: ['Avoid expensive copying while guaranteeing read-only safety', 'Sort automatically', 'Delete items', 'Allow mutation'],
        correctIndex: 0,
        explanation: 'const& gives zero-copy efficiency and immutability protection.',
      },
      {
        question: 'Which STL structure is LIFO (Last-In, First-Out), ideal for bracket matching?',
        options: ['std::stack', 'std::queue', 'std::map', 'std::list'],
        correctIndex: 0,
        explanation: 'Stacks pop the most recently pushed element first.',
      },
      {
        question: 'What does a lambda expression provide in modern C++?',
        options: ['Concise inline anonymous functions (great for custom comparators)', 'File compression', 'New data type', 'Pointer casting'],
        correctIndex: 0,
        explanation: 'Lambdas simplify STL algorithms like sort and find_if.',
      },
      {
        question: 'What does move semantics (std::move) optimize?',
        options: ['Transfers resource ownership instead of deep-copying temporary objects', 'Runs two CPUs', 'Skips destructors', 'Removes types'],
        correctIndex: 0,
        explanation: 'Move constructors dramatically reduce unnecessary heap allocations.',
      },
      {
        question: 'Which algorithm finds the shortest path in unweighted graphs?',
        options: ['Breadth-First Search (BFS)', 'Bubble Sort', 'Binary Search', 'Linear Scan'],
        correctIndex: 0,
        explanation: 'BFS explores level by level, finding shortest edge-count paths.',
      },
    ],
  ],

  'python': [
    [
      {
        question: 'How does Python define code blocks inside if statements, loops, and functions?',
        options: ['Indentation', 'Curly braces {}', 'begin/end keywords', 'Semicolons'],
        correctIndex: 0,
        explanation: 'Consistent indentation is mandatory syntax in Python.',
      },
      {
        question: 'Which prefix creates a readable formatted string literal (f-string)?',
        options: ['f"Hello {name}"', '$"Hello {name}"', 'fmt("Hello")', 'r"Hello"'],
        correctIndex: 0,
        explanation: 'f-strings embed expressions cleanly inside braces.',
      },
      {
        question: 'What does a Python virtual environment (venv) isolate?',
        options: ['Project-specific pip package versions without affecting global Python', 'Monitor brightness', 'CPU cores', 'Wi-Fi'],
        correctIndex: 0,
        explanation: 'venvs avoid conflicting dependency versions across projects.',
      },
      {
        question: 'What does "python"[0:3] evaluate to?',
        options: ['"pyt"', '"pyth"', '"yth"', '"hon"'],
        correctIndex: 0,
        explanation: 'Slicing includes start index 0 and stops before end index 3.',
      },
      {
        question: 'What does *args accept inside a Python function definition?',
        options: ['Variable number of positional arguments as a tuple', 'Only one integer', 'Only strings', 'A dictionary'],
        correctIndex: 0,
        explanation: '*args collects extra positional args; **kwargs collects keyword args.',
      },
    ],
    [
      {
        question: 'Which built-in Python collection is IMMUTABLE once created?',
        options: ['tuple', 'list', 'dict', 'set'],
        correctIndex: 0,
        explanation: 'Tuples cannot be modified after creation.',
      },
      {
        question: 'Which collection automatically stores only unique items?',
        options: ['set', 'list', 'tuple', 'str'],
        correctIndex: 0,
        explanation: 'Sets eliminate duplicates and offer fast membership checks.',
      },
      {
        question: 'What does [x*2 for x in range(3)] produce?',
        options: ['[0, 2, 4]', '[2, 4, 6]', '[1, 2, 3]', '[0, 1, 2]'],
        correctIndex: 0,
        explanation: 'range(3) produces 0, 1, 2; doubling yields [0, 2, 4].',
      },
      {
        question: 'What does the yield keyword create inside a Python function?',
        options: ['A memory-efficient generator producing values lazily', 'A syntax error', 'A class', 'A global dict'],
        correctIndex: 0,
        explanation: 'Generators emit one item at a time without loading everything into RAM.',
      },
      {
        question: 'Which method safely returns a default value when a dictionary key is missing?',
        options: ['dict.get("key", default)', 'dict["key"]', 'dict.pop()', 'dict.clear()'],
        correctIndex: 0,
        explanation: '.get() avoids raising a KeyError on absent keys.',
      },
    ],
    [
      {
        question: 'What is __init__ inside a Python class?',
        options: ['The initializer method run when creating a new instance', 'The destructor', 'A global loop', 'A decorator'],
        correctIndex: 0,
        explanation: '__init__ sets initial instance attributes.',
      },
      {
        question: 'Which block runs whether an exception occurred or not?',
        options: ['finally', 'except', 'else', 'raise'],
        correctIndex: 0,
        explanation: 'finally is ideal for cleanup tasks like releasing resources.',
      },
      {
        question: 'Why use a @dataclass decorator in Python?',
        options: ['Auto-generates __init__, __repr__, and __eq__ for data-holding classes', 'Encrypts JSON', 'Replaces SQL', 'Formats HTML'],
        correctIndex: 0,
        explanation: 'Dataclasses cut repetitive boilerplate cleanly.',
      },
      {
        question: 'What is the first conventional parameter of an instance method in Python?',
        options: ['self', 'this', 'cls', 'me'],
        correctIndex: 0,
        explanation: 'self references the current object instance.',
      },
      {
        question: 'Which file lists project dependencies for reproducible pip installs?',
        options: ['requirements.txt', 'index.html', 'styles.css', 'readme.pdf'],
        correctIndex: 0,
        explanation: 'pip install -r requirements.txt restores project packages.',
      },
    ],
    [
      {
        question: 'Why open files with "with open(...) as f:" in Python?',
        options: ['Automatically closes the file even if an exception occurs', 'Makes file larger', 'Encrypts disk', 'Skips reading'],
        correctIndex: 0,
        explanation: 'Context managers guarantee clean resource release.',
      },
      {
        question: 'Which built-in module parses and serializes JSON strings/files?',
        options: ['json', 'csv', 'os', 'random'],
        correctIndex: 0,
        explanation: 'json.loads() / json.dumps() convert between JSON and Python dicts/lists.',
      },
      {
        question: 'Which popular library makes HTTP GET/POST calls to REST APIs simple?',
        options: ['requests', 'turtle', 'tkinter', 'math'],
        correctIndex: 0,
        explanation: 'requests provides clean APIs for HTTP communication.',
      },
      {
        question: 'Which built-in module interacts with SQLite databases in Python?',
        options: ['sqlite3', 'urllib', 're', 'sys'],
        correctIndex: 0,
        explanation: 'sqlite3 ships in the Python standard library.',
      },
      {
        question: 'Which module helps automate file path handling cleanly across OSes?',
        options: ['pathlib', 'time', 'statistics', 'hashlib'],
        correctIndex: 0,
        explanation: 'pathlib provides object-oriented cross-platform paths.',
      },
    ],
    [
      {
        question: 'Which library provides fast vectorized N-dimensional numerical arrays?',
        options: ['NumPy', 'Flask', 'Pygame', 'Selenium'],
        correctIndex: 0,
        explanation: 'NumPy executes C-backed array math much faster than Python loops.',
      },
      {
        question: 'What is a Pandas DataFrame?',
        options: ['A 2D labeled tabular structure (rows and columns like a spreadsheet)', 'A JSON error', 'A Wi-Fi tool', 'A loop counter'],
        correctIndex: 0,
        explanation: 'DataFrames simplify filtering, grouping, cleaning, and exporting datasets.',
      },
      {
        question: 'Which Pandas method groups rows to compute summaries like average fee per course?',
        options: ['df.groupby()', 'df.head()', 'df.shape', 'df.copy()'],
        correctIndex: 0,
        explanation: 'groupby() enables split-apply-combine aggregation.',
      },
      {
        question: 'Which Pandas method handles missing NaN values by filling defaults?',
        options: ['df.fillna()', 'df.columns', 'df.dtypes', 'df.tail()'],
        correctIndex: 0,
        explanation: 'fillna() replaces missing entries cleanly before analysis.',
      },
      {
        question: 'Which method displays the first 5 rows of a DataFrame?',
        options: ['df.head()', 'df.top()', 'df.first()', 'df.slice()'],
        correctIndex: 0,
        explanation: 'df.head() quickly inspects dataset structure and values.',
      },
    ],
    [
      {
        question: 'What does a Python decorator (@decorator) do?',
        options: ['Wraps a function/class to extend behavior (auth, logging, caching)', 'Colors terminal text', 'Deletes files', 'Runs SQL'],
        correctIndex: 0,
        explanation: 'Decorators compose cross-cutting logic cleanly without duplicating code.',
      },
      {
        question: 'Why write unit tests with pytest?',
        options: ['Automatically verify functions keep working after code changes', 'Replace documentation', 'Slow runtime', 'Skip debugging'],
        correctIndex: 0,
        explanation: 'Automated tests catch regressions early.',
      },
      {
        question: 'What is the purpose of type hints (def add(a: int, b: int) -> int:)?',
        options: ['Improve code clarity and enable static checking tools like mypy', 'Break Python runtime', 'Hide code', 'Force compilation'],
        correctIndex: 0,
        explanation: 'Type annotations document contracts and prevent bugs.',
      },
      {
        question: 'Which framework builds lightweight fast Python REST APIs?',
        options: ['FastAPI / Flask', 'Pandas', 'Matplotlib', 'Pillow'],
        correctIndex: 0,
        explanation: 'FastAPI and Flask turn Python logic into production web APIs.',
      },
      {
        question: 'Which environment variable practice protects API keys in Python projects?',
        options: ['Read from os.environ / .env (never commit .env to Git)', 'Hardcode in main.py', 'Print in logs', 'Put in README'],
        correctIndex: 0,
        explanation: 'Keeping secrets out of source control prevents credential leaks.',
      },
    ],
  ],

  'angular-js': [
    [
      {
        question: 'What language is modern Angular primarily built with?',
        options: ['TypeScript', 'PHP', 'Ruby', 'Java only'],
        correctIndex: 0,
        explanation: 'Angular uses TypeScript for strong typing, decorators, and tooling.',
      },
      {
        question: 'Which command creates a new Angular workspace using CLI?',
        options: ['ng new project-name', 'npm start', 'tsc init', 'ng build'],
        correctIndex: 0,
        explanation: 'Angular CLI scaffolds project structure, configs, and scripts.',
      },
      {
        question: 'What syntax displays component data inside an Angular template?',
        options: ['{{ expression }} (interpolation)', '[expression]', '(expression)', '#expression'],
        correctIndex: 0,
        explanation: 'Double curly braces interpolate component properties into HTML.',
      },
      {
        question: 'What syntax binds a DOM event like click to a component method?',
        options: ['(click)="save()"', '[click]="save()"', '{{click}}', '*click="save()"'],
        correctIndex: 0,
        explanation: 'Parentheses denote event binding; square brackets denote property binding.',
      },
      {
        question: 'What decorator identifies an Angular component class?',
        options: ['@Component', '@Service', '@Module', '@Route'],
        correctIndex: 0,
        explanation: '@Component attaches template, styles, and selector metadata.',
      },
    ],
    [
      {
        question: 'Which modern control flow syntax loops through an array in Angular templates?',
        options: ['@for (item of items; track item.id)', '*if', '@loop', 'ng-repeat'],
        correctIndex: 0,
        explanation: 'Modern Angular uses built-in @if and @for blocks with track.',
      },
      {
        question: 'How does a parent pass data down into a child component?',
        options: ['@Input() / input() signal', '@Output()', 'RouterLink', 'HttpClient'],
        correctIndex: 0,
        explanation: '@Input receives bound values from the parent template.',
      },
      {
        question: 'How does a child emit an event back up to its parent component?',
        options: ['@Output() with EventEmitter', '@Input()', 'Pipe', 'CSS'],
        correctIndex: 0,
        explanation: '@Output broadcasts custom events to parent listeners.',
      },
      {
        question: 'What is a Pipe (e.g., {{ amount | currency }}) used for?',
        options: ['Transform displayed values directly inside templates', 'Delete records', 'Make HTTP calls', 'Compile Sass'],
        correctIndex: 0,
        explanation: 'Pipes format dates, currency, casing, and async streams cleanly.',
      },
      {
        question: 'Which lifecycle hook runs once after component inputs are initialized?',
        options: ['ngOnInit', 'ngOnDestroy', 'constructor only', 'ngAfterAll'],
        correctIndex: 0,
        explanation: 'ngOnInit is standard for initial data setup.',
      },
    ],
    [
      {
        question: 'What is Dependency Injection (DI) used for in Angular?',
        options: ['Provide reusable singleton services cleanly to components', 'Add CSS shadows', 'Compress images', 'Replace HTML'],
        correctIndex: 0,
        explanation: 'DI decouples components from instantiating API/state services directly.',
      },
      {
        question: 'What library powers reactive Observable streams in Angular?',
        options: ['RxJS', 'Lodash', 'jQuery', 'Moment'],
        correctIndex: 0,
        explanation: 'RxJS powers HttpClient, Router events, and async pipelines.',
      },
      {
        question: 'Which RxJS operator cancels previous HTTP searches when a user keeps typing?',
        options: ['switchMap', 'map', 'tap', 'merge'],
        correctIndex: 0,
        explanation: 'switchMap unsubscribes from outdated inner observables automatically.',
      },
      {
        question: 'Why use async pipe ({{ data$ | async }}) in templates?',
        options: ['Auto-subscribes and auto-unsubscribes to prevent memory leaks', 'Compiles CSS', 'Speeds Wi-Fi', 'Disables typing'],
        correctIndex: 0,
        explanation: 'The async pipe handles subscription cleanup on component destroy.',
      },
      {
        question: 'Which Angular service performs REST API HTTP calls?',
        options: ['HttpClient', 'Router', 'FormGroup', 'Title'],
        correctIndex: 0,
        explanation: 'HttpClient sends typed GET, POST, PATCH, and DELETE requests.',
      },
    ],
    [
      {
        question: 'What is a Route Guard used for in Angular?',
        options: ['Protect routes (e.g. redirect unauthenticated users away from /admin)', 'Minify HTML', 'Format currency', 'Animate buttons'],
        correctIndex: 0,
        explanation: 'Guards check permissions before activating routes.',
      },
      {
        question: 'What does an HTTP Interceptor allow?',
        options: ['Automatically attach Authorization Bearer tokens or handle errors globally', 'Style inputs', 'Store PNGs', 'Compile TypeScript'],
        correctIndex: 0,
        explanation: 'Interceptors centralize request headers and error handling.',
      },
      {
        question: 'What is lazy loading of routes?',
        options: ['Loading feature bundles only when the user navigates to them', 'Disabling buttons', 'Making pages slower', 'Skipping auth'],
        correctIndex: 0,
        explanation: 'Lazy loading shrinks initial bundle size and speeds startup.',
      },
      {
        question: 'Which Angular forms approach offers explicit FormControl/FormGroup logic in TypeScript?',
        options: ['Reactive Forms', 'Inline HTML', 'Static PDF', 'Table forms'],
        correctIndex: 0,
        explanation: 'Reactive Forms are scalable, testable, and ideal for complex validation.',
      },
      {
        question: 'Which built-in validator checks that an email input follows valid format?',
        options: ['Validators.email', 'Validators.max(10)', 'Validators.minLength', 'Validators.patternOnly'],
        correctIndex: 0,
        explanation: 'Validators.email marks invalid email strings automatically.',
      },
    ],
    [
      {
        question: 'What do Angular Signals primarily improve?',
        options: ['Fine-grained reactive state updates and predictable change detection', 'Image resizing', 'DNS routing', 'SQL backup'],
        correctIndex: 0,
        explanation: 'Signals notify Angular precisely which views depend on changed state.',
      },
      {
        question: 'What does ngOnDestroy prevent when tearing down manual RxJS subscriptions?',
        options: ['Memory leaks and duplicate handlers', 'CSS overflow', '404 pages', 'Font glitches'],
        correctIndex: 0,
        explanation: 'Unsubscribing cleans up timers and long-lived streams.',
      },
      {
        question: 'Which command builds an optimized production Angular bundle?',
        options: ['ng build', 'ng test', 'ng lint', 'ng new'],
        correctIndex: 0,
        explanation: 'ng build outputs minified, tree-shaken assets to dist/.',
      },
      {
        question: 'What is a BehaviorSubject in RxJS?',
        options: ['An Observable holding a current value emitted immediately to new subscribers', 'A CSS class', 'A static file', 'A route path'],
        correctIndex: 0,
        explanation: 'BehaviorSubjects are popular for simple reactive app state.',
      },
      {
        question: 'What prevents XSS attacks by default in Angular templates?',
        options: ['Built-in template sanitization and escaping', 'Disabling HTTPS', 'Using innerHTML everywhere', 'Plain text passwords'],
        correctIndex: 0,
        explanation: 'Angular automatically escapes interpolated values against script injection.',
      },
    ],
    [
      {
        question: 'Why use environment config files in Angular?',
        options: ['Separate API base URLs between local development and production builds', 'Store secret DB passwords in browser', 'Remove TypeScript', 'Add fonts'],
        correctIndex: 0,
        explanation: 'Note: never put private secrets inside frontend environment files.',
      },
      {
        question: 'Which file rewrite is required when hosting an Angular SPA on Vercel?',
        options: ['Fallback non-API routes to index.html for client-side routing', 'Block /assets', 'Redirect all to 404', 'Disable JS'],
        correctIndex: 0,
        explanation: 'SPA fallback prevents 404 errors when refreshing nested routes.',
      },
      {
        question: 'What is the main benefit of Standalone Components?',
        options: ['Simpler architecture removing unnecessary NgModule boilerplate', 'Slower compile', 'Removes CSS', 'Requires jQuery'],
        correctIndex: 0,
        explanation: 'Standalone components declare imports directly where used.',
      },
      {
        question: 'What should unit tests for an Angular service verify?',
        options: ['Business logic, HTTP request URLs, and error handling paths', 'Browser brand', 'Monitor color', 'Wi-Fi password'],
        correctIndex: 0,
        explanation: 'Testing services isolates logic reliably from DOM flakiness.',
      },
      {
        question: 'What does AOT (Ahead-Of-Time) compilation do in Angular?',
        options: ['Compiles templates during build for faster startup and early error detection', 'Runs SQL in browser', 'Disables routing', 'Hides bugs'],
        correctIndex: 0,
        explanation: 'AOT ships pre-compiled views with smaller runtime overhead.',
      },
    ],
  ],

  'react-js': [
    [
      {
        question: 'What is JSX in React?',
        options: ['Syntax extension allowing HTML-like markup inside JavaScript/TypeScript', 'A SQL dialect', 'A CSS framework', 'A browser plugin'],
        correctIndex: 0,
        explanation: 'JSX compiles into React element creation calls.',
      },
      {
        question: 'How do you pass data from a parent component to a child in React?',
        options: ['Props', 'SQL', 'localStorage', 'Window global'],
        correctIndex: 0,
        explanation: 'Props are read-only inputs passed to components.',
      },
      {
        question: 'Which build tool provides near-instant dev server startup for React apps?',
        options: ['Vite', 'FTP', 'Telnet', 'Word'],
        correctIndex: 0,
        explanation: 'Vite uses native ESM in development and fast bundling in production.',
      },
      {
        question: 'Why do React component names start with a capital letter?',
        options: ['So JSX distinguishes custom components from lowercase HTML tags', 'For CSS colors', 'Required by Windows', 'To compress JS'],
        correctIndex: 0,
        explanation: 'Lowercase tags compile to native DOM elements; capitalized tags invoke components.',
      },
      {
        question: 'What does a React component return?',
        options: ['A single root JSX element (or Fragment <>...</>)', 'A database table', 'A CSS file', 'A TCP socket'],
        correctIndex: 0,
        explanation: 'Fragments group siblings without adding extra wrapper DOM nodes.',
      },
    ],
    [
      {
        question: 'What happens when a component calls its useState setter with a new value?',
        options: ['React schedules a re-render with the updated state', 'Whole page reloads', 'Server restarts', 'Nothing happens'],
        correctIndex: 0,
        explanation: 'State updates drive reactive UI synchronization.',
      },
      {
        question: 'What is a controlled form input in React?',
        options: ['An input whose value is driven by React state and updated via onChange', 'A disabled input', 'A hidden input', 'An uncontrolled file'],
        correctIndex: 0,
        explanation: 'Controlled inputs keep UI and form state in a single source of truth.',
      },
      {
        question: 'Why return a cleanup function from useEffect?',
        options: ['Cancel timers, listeners, or subscriptions to avoid leaks/race conditions', 'Submit forms', 'Rename state', 'Minify CSS'],
        correctIndex: 0,
        explanation: 'Cleanup executes before the effect re-runs and on unmount.',
      },
      {
        question: 'What is useRef commonly used for?',
        options: ['Hold a DOM element reference or mutable value that does not trigger re-renders', 'Fetch SQL', 'Replace props', 'Add routing'],
        correctIndex: 0,
        explanation: 'Updating ref.current persists across renders silently.',
      },
      {
        question: 'What does useMemo optimize?',
        options: ['Caches an expensive computed value until dependencies change', 'Sends emails', 'Saves to disk', 'Creates routes'],
        correctIndex: 0,
        explanation: 'useMemo avoids redundant heavy calculations on unrelated re-renders.',
      },
    ],
    [
      {
        question: 'What is a custom hook in React?',
        options: ['A reusable function starting with "use" that composes React hooks', 'A CSS mixin', 'An API key', 'A server route'],
        correctIndex: 0,
        explanation: 'Custom hooks share stateful logic cleanly across components.',
      },
      {
        question: 'When is useReducer preferred over useState?',
        options: ['When state has multiple interdependent transitions or complex sub-values', 'For one boolean toggle', 'For static text', 'Never'],
        correctIndex: 0,
        explanation: 'Reducers centralize predictable state updates via actions.',
      },
      {
        question: 'What problem does Context API solve?',
        options: ['Passing global data (auth, theme) without deep prop drilling', 'Image compression', 'SQL indexing', 'DNS lookup'],
        correctIndex: 0,
        explanation: 'Any descendant inside a Provider can read context values.',
      },
      {
        question: 'How do protected routes work in a React SPA?',
        options: ['Check auth/role state and redirect unauthorized users to login', 'Hide CSS text only', 'Remove HTTPS', 'Trust local URL only'],
        correctIndex: 0,
        explanation: 'Always enforce real authorization on backend APIs too!',
      },
      {
        question: 'Which rule must ALL React hooks follow?',
        options: ['Call hooks at the top level of components/custom hooks (never inside conditions or loops)', 'Call only inside if blocks', 'Call inside setTimeout', 'Rename without "use"'],
        correctIndex: 0,
        explanation: 'Consistent call order lets React track hook state across renders.',
      },
    ],
    [
      {
        question: 'Why show loading skeletons and error banners when fetching API data?',
        options: ['Give users clear feedback during slow or failed network requests', 'Slow down app', 'Hide buttons', 'Increase bundle size'],
        correctIndex: 0,
        explanation: 'Graceful async states prevent blank screens and confusion.',
      },
      {
        question: 'Where do you attach a Bearer JWT/token on protected fetch() calls?',
        options: ['Authorization: Bearer <token> HTTP header', 'Inside CSS class', 'In HTML title', 'As font name'],
        correctIndex: 0,
        explanation: 'Authorization headers authenticate API requests cleanly.',
      },
      {
        question: 'Which pattern prevents setting state on an unmounted component after fetch?',
        options: ['Using an active/cancelled flag or AbortController in useEffect cleanup', 'Reloading window', 'Removing useEffect', 'Using eval()'],
        correctIndex: 0,
        explanation: 'Cancellation avoids stale responses overwriting newer data.',
      },
      {
        question: 'Why avoid dangerouslySetInnerHTML with untrusted user input?',
        options: ['Prevents Cross-Site Scripting (XSS) security vulnerabilities', 'Makes text smaller', 'Breaks Tailwind', 'Disables clicks'],
        correctIndex: 0,
        explanation: 'React escapes standard JSX text safely by default.',
      },
      {
        question: 'What does Tailwind CSS "overflow-x-auto" solve on mobile dashboards?',
        options: ['Allows wide data tables to scroll horizontally without breaking page width', 'Deletes columns', 'Hides text', 'Fixes fonts'],
        correctIndex: 0,
        explanation: 'Responsive table wrappers keep mobile layouts clean.',
      },
    ],
    [
      {
        question: 'What is code splitting with React.lazy() and Suspense?',
        options: ['Loads heavy components/pages on demand to reduce initial JS download', 'Splits CSS files', 'Encrypts APIs', 'Stops caching'],
        correctIndex: 0,
        explanation: 'Lazy chunks make initial page load noticeably faster.',
      },
      {
        question: 'Why add aria-label to icon-only buttons (like eye toggle or close X)?',
        options: ['Screen readers announce the button purpose clearly', 'Changes icon color', 'Adds drop shadow', 'Triggers click'],
        correctIndex: 0,
        explanation: 'Icon-only controls lack visible text for assistive technology.',
      },
      {
        question: 'What does useCallback preserve across renders?',
        options: ['A memoized function reference until its dependencies change', 'Database rows', 'DOM scroll position', 'CSS rules'],
        correctIndex: 0,
        explanation: 'Prevents unnecessary re-renders of memoized child components.',
      },
      {
        question: 'Why use explicit button type="button" on non-submit buttons inside a <form>?',
        options: ['Prevents accidental form submission when clicking toggles or cancels', 'Adds blue border', 'Makes button larger', 'Skips CSS'],
        correctIndex: 0,
        explanation: 'Buttons inside forms default to type="submit" otherwise.',
      },
      {
        question: 'What does strict TypeScript catch in React props?',
        options: ['Missing required props and mismatched callback/value types before runtime', 'Slow Wi-Fi', 'Color contrast', 'Server uptime'],
        correctIndex: 0,
        explanation: 'Typed interfaces prevent silent runtime undefined bugs.',
      },
    ],
    [
      {
        question: 'What should happen before deploying a React + Vite app to production?',
        options: ['Run type check (tsc --noEmit) and production build (vite build)', 'Skip errors', 'Hardcode localhost URL', 'Commit node_modules'],
        correctIndex: 0,
        explanation: 'Clean build and lint verification catch broken imports early.',
      },
      {
        question: 'How do you reference Vite client-side env variables safely?',
        options: ['Prefix with VITE_ (never put private secrets in them)', 'Put DB passwords in VITE_', 'Use SECRET_ in browser', 'Hardcode keys'],
        correctIndex: 0,
        explanation: 'Anything prefixed VITE_ is bundled publicly into browser JS.',
      },
      {
        question: 'What is the purpose of an Error Boundary in React?',
        options: ['Catch unexpected render crashes and show a friendly fallback UI', 'Encrypt network', 'Handle SQL joins', 'Sort lists'],
        correctIndex: 0,
        explanation: 'Error boundaries prevent one broken widget from blanking the entire app.',
      },
      {
        question: 'Why inspect bundle size after adding heavy npm libraries?',
        options: ['Large bundles slow mobile load times and hurt Core Web Vitals', 'Larger bundles load faster', 'Required for HTML', 'Disables HTTPS'],
        correctIndex: 0,
        explanation: 'Lean bundles improve real-world user speed.',
      },
      {
        question: 'Which approach shows the strongest React capstone portfolio?',
        options: ['Full working SPA with auth, API integration, responsive UI, and clean error states', 'One Hello World page', 'Broken links', 'Unstyled raw HTML'],
        correctIndex: 0,
        explanation: 'Production-quality polish demonstrates real job readiness.',
      },
    ],
  ],

  'canva': [
    [
      {
        question: 'Why use Grids and Alignment Guides in Canva?',
        options: ['Keep text, images, and logos balanced and neatly aligned', 'Add random blur', 'Lower resolution', 'Hide fonts'],
        correctIndex: 0,
        explanation: 'Alignment gives designs an instantly polished, professional look.',
      },
      {
        question: 'What is the recommended font pairing practice for posters?',
        options: ['1 bold display/heading font + 1 clean readable body font', '6 decorative scripts', 'Only cursive fonts', 'Tiny thin text'],
        correctIndex: 0,
        explanation: 'Simple pairing maintains clarity and brand hierarchy.',
      },
      {
        question: 'What helps white text stay clearly readable over a busy photograph?',
        options: ['Add a dark translucent overlay/gradient behind the text', 'Make text smaller', 'Use bright yellow', 'Remove contrast'],
        correctIndex: 0,
        explanation: 'Overlays separate text cleanly from photographic noise.',
      },
      {
        question: 'What is the standard square aspect ratio for an Instagram feed post?',
        options: ['1:1 (e.g., 1080 × 1080 px)', '16:9', '1:4', '9:1'],
        correctIndex: 0,
        explanation: '1080×1080 (or 4:5 portrait) fills mobile feeds sharply.',
      },
      {
        question: 'What do Frames do in Canva?',
        options: ['Crop and mask dropped photos into specific shapes or device mockups', 'Record audio', 'Export CSV', 'Delete text'],
        correctIndex: 0,
        explanation: 'Frames keep compositions consistent when swapping photos.',
      },
    ],
    [
      {
        question: 'What does a Canva Brand Kit store?',
        options: ['Brand logos, official hex color palettes, and approved fonts', 'Bank PIN', 'Website DNS', 'Video scripts'],
        correctIndex: 0,
        explanation: 'Brand Kits keep every social post and brochure visually consistent.',
      },
      {
        question: 'Which format preserves transparency for logos placed on colored backgrounds?',
        options: ['PNG (with transparent background)', 'JPEG', 'BMP', 'TXT'],
        correctIndex: 0,
        explanation: 'Transparent PNG or SVG avoids ugly white boxes behind logos.',
      },
      {
        question: 'Which file format is best for crisp commercial printing of business cards?',
        options: ['PDF Print (with crop marks & bleed)', 'Low-res GIF', 'Screenshot', 'Thumbnail JPG'],
        correctIndex: 0,
        explanation: 'PDF Print preserves sharp vectors and print-ready bleed margins.',
      },
      {
        question: 'Why design consistent visiting cards and letterheads?',
        options: ['Builds instant visual trust and brand recall for businesses', 'Wastes ink', 'Hides contact details', 'Avoids logos'],
        correctIndex: 0,
        explanation: 'Unified stationery reinforces professional brand identity.',
      },
      {
        question: 'What is a hex color code (e.g. #0E7490)?',
        options: ['An exact standardized digital color value', 'A font size', 'A file password', 'A frame ratio'],
        correctIndex: 0,
        explanation: 'Hex codes ensure identical brand colors across web and Canva.',
      },
    ],
    [
      {
        question: 'What is the ideal YouTube thumbnail aspect ratio?',
        options: ['16:9 (1280 × 720 px)', '1:1', '9:16', '4:1'],
        correctIndex: 0,
        explanation: '16:9 widescreen fills YouTube video cards cleanly.',
      },
      {
        question: 'What makes a promotional flyer or ad creative get more clicks?',
        options: ['Bold short headline, clear offer, focal visual, and strong CTA', 'Tiny wall of text', 'No contact info', 'Blurry watermarked image'],
        correctIndex: 0,
        explanation: 'Mobile viewers scan ads in 1–2 seconds—clarity wins.',
      },
      {
        question: 'What does Background Remover help create quickly?',
        options: ['Clean product/person cutouts for thumbnails and banners', 'Longer videos', 'PDF passwords', 'Spreadsheets'],
        correctIndex: 0,
        explanation: 'Cutouts layer subjects dramatically over clean branded backgrounds.',
      },
      {
        question: 'What is the vertical aspect ratio for Instagram Reels & WhatsApp Status?',
        options: ['9:16 (1080 × 1920 px)', '16:9', '1:1', '21:9'],
        correctIndex: 0,
        explanation: '9:16 fills full-screen mobile vertical placements.',
      },
      {
        question: 'Why keep key text away from the very top and bottom edges of Reels?',
        options: ['Avoid platform captions/buttons covering your text', 'Save pixels', 'Change color', 'Lower volume'],
        correctIndex: 0,
        explanation: 'Respecting safe zones keeps ads readable on every app.',
      },
    ],
    [
      {
        question: 'What is "Bleed" in print design?',
        options: ['Extra background extending past the trim edge so no white border shows after cutting', 'Broken color ink', 'Blurry text', 'Font shadow'],
        correctIndex: 0,
        explanation: 'Bleed protects edge-to-edge prints from minor paper cutter shifts.',
      },
      {
        question: 'Which color profile is used by professional offset printers?',
        options: ['CMYK', 'RGB', 'HTML', 'HEX'],
        correctIndex: 0,
        explanation: 'CMYK (Cyan, Magenta, Yellow, Key/Black) matches physical print inks.',
      },
      {
        question: 'What makes an executive presentation deck visually effective?',
        options: ['One clear takeaway per slide with simple charts and whitespace', 'Tiny 8pt tables', 'Overloaded clip art', 'No slide numbers'],
        correctIndex: 0,
        explanation: 'Visual storytelling helps audiences grasp data effortlessly.',
      },
      {
        question: 'What is an Infographic ideal for?',
        options: ['Simplifying complex stats, timelines, or processes visually', 'Editing audio', 'Writing C code', 'Sending OTPs'],
        correctIndex: 0,
        explanation: 'Structured visual summaries drive higher retention and shares.',
      },
      {
        question: 'Why check margins on a tri-fold brochure before printing?',
        options: ['Ensure text never crosses directly onto fold creases', 'Add extra colors', 'Shrink photos', 'Skip bleed'],
        correctIndex: 0,
        explanation: 'Keeping content inside panel margins produces clean folded brochures.',
      },
    ],
    [
      {
        question: 'What keeps viewers watching a short promotional Reel?',
        options: ['Strong visual hook in the first 3 seconds, crisp pacing, and readable captions', '10-second blank intro', 'Unreadable text', 'No call to action'],
        correctIndex: 0,
        explanation: 'Most viewers scroll away immediately without a clear opening hook.',
      },
      {
        question: 'Why add on-screen captions to social videos?',
        options: ['Many viewers watch on mute or in noisy environments', 'Slows playback', 'Removes audio', 'Blocks logo'],
        correctIndex: 0,
        explanation: 'Captions widen accessibility and boost watch-time.',
      },
      {
        question: 'What does a Canva "Template Link" let clients do?',
        options: ['Edit their own copy without altering your original master design', 'Delete your account', 'See your billing card', 'Change passwords'],
        correctIndex: 0,
        explanation: 'Template links protect masters while letting teams reuse designs safely.',
      },
      {
        question: 'What format should animated Reels be exported as?',
        options: ['MP4 Video', 'PNG', 'PDF', 'TXT'],
        correctIndex: 0,
        explanation: 'MP4 delivers broad mobile compatibility and compact video size.',
      },
      {
        question: 'Why sync text transitions to background audio beats?',
        options: ['Creates energetic, cohesive motion that feels professionally edited', 'Reduces colors', 'Deletes margins', 'Adds bleed'],
        correctIndex: 0,
        explanation: 'Timed motion makes short-form videos feel intentional and engaging.',
      },
    ],
    [
      {
        question: 'What should you confirm before handing off a freelance design project?',
        options: ['Spelling, contact details, brand colors, correct export formats, and licensing', 'Leave placeholder Lorem Ipsum', 'Export wrong ratio', 'Skip client proof'],
        correctIndex: 0,
        explanation: 'Final proofreading prevents costly reprints and builds client trust.',
      },
      {
        question: 'Why organize folders in Canva for each client?',
        options: ['Keep assets, templates, and approvals easy to find and scale', 'Hide logos', 'Slow loading', 'Remove colors'],
        correctIndex: 0,
        explanation: 'Clean folder structures save hours on recurring campaigns.',
      },
      {
        question: 'What is the best way to present logo concepts to a business client?',
        options: ['Show real mockups (signboard, card, social avatar) alongside light/dark variations', 'Raw tiny clip art', 'Screenshot of editor', 'No explanation'],
        correctIndex: 0,
        explanation: 'Mockups help clients visualize how the identity works in real life.',
      },
      {
        question: 'When using stock images in commercial client work, what should you check?',
        options: ['Proper license/usage permissions (avoid watermarked copyrighted photos)', 'Pick any Google image', 'Ignore watermarks', 'Skip quality'],
        correctIndex: 0,
        explanation: 'Licensed assets protect both you and your clients legally.',
      },
      {
        question: 'What turns a Canva designer portfolio into paying freelance work?',
        options: ['Diverse real-world brand kits, ads, print mockups, and before/after results', 'One empty slide', 'Blurry exports', 'Only personal selfies'],
        correctIndex: 0,
        explanation: 'Clients hire designers who prove measurable visual impact.',
      },
    ],
  ],
};

export function getModuleQuiz(courseSlug: string, moduleIndex: number): QuizQuestion[] {
  const courseQuizzes = COURSE_MODULE_QUIZZES[courseSlug];
  if (courseQuizzes && courseQuizzes[moduleIndex]) {
    return courseQuizzes[moduleIndex];
  }
  // Fallback generic quiz if Admin creates a custom new course/module
  return [
    {
      question: `What is the best way to master Module ${moduleIndex + 1} concepts effectively?`,
      options: [
        'Practice every listed topic hands-on in the Computer Lab and review notes',
        'Skip practical exercises completely',
        'Ignore module topics',
        'Memorize without understanding',
      ],
      correctIndex: 0,
      explanation: 'Hands-on practice reinforces real-world understanding of every module topic.',
    },
    {
      question: 'Why are modules ordered from Beginner to Advanced?',
      options: [
        'To build foundational skills step-by-step before complex projects',
        'To make learning harder without reason',
        'To hide basic concepts',
        'Order does not matter',
      ],
      correctIndex: 0,
      explanation: 'Progressive structuring helps learners master basics before advanced workflows.',
    },
    {
      question: 'How many attempts are allowed for each official module test?',
      options: ['One attempt only', 'Unlimited attempts', 'Ten attempts', 'Zero attempts'],
      correctIndex: 0,
      explanation: 'Each module test allows a single graded attempt recorded for your administrator.',
    },
    {
      question: 'What should you do when you finish studying a module?',
      options: [
        'Complete the module test honestly to record your score and unlock progress',
        'Close without saving progress',
        'Share answers with others',
        'Skip reviewing feedback',
      ],
      correctIndex: 0,
      explanation: 'Submitting the module test records your score and updates course progress.',
    },
    {
      question: 'Where can you review your mistakes after submitting a module test?',
      options: [
        'In the immediate score & question-by-question review screen',
        'Mistakes are never shown',
        'Only by deleting your account',
        'In browser settings',
      ],
      correctIndex: 0,
      explanation: 'After submitting, the test shows correct answers and explanations for learning.',
    },
  ];
}
