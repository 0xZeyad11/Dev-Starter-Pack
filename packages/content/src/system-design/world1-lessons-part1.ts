import type { SdLessonDefinition } from '@dp/shared';

export const WORLD1_LESSONS_PART1: readonly SdLessonDefinition[] = [
  {
    id: 'w1-what-is-system-design',
    worldId: 'world-1-foundations',
    moduleId: 'w1-m0-foundations',
    order: 1,
    title: 'What Is System Design? (Start Here — Zero Prior Knowledge)',
    summary:
      'Learn what software systems are made of from scratch—clients, backend servers, databases, and networks—and why designing for growth, speed, and failures matters.',
    zeroKnowledgeSummary:
      'System Design is simply the blueprint for how multiple computers (user phones/browsers, backend servers, and databases) work together to keep an app fast, accurate, and online as users grow.',
    analogy: {
      title: 'Running a Neighborhood Bakery vs. a City-Wide Chain',
      story:
        'Imagine baking cupcakes out of your home kitchen for 5 friends. One oven, one notebook of orders, and you personally handing out boxes works great. Now imagine 50,000 customers ordering at 9:00 AM on a holiday: your single oven melts down, one notebook loses track of payments, and a single power outage closes the entire business. System Design is how you organize extra kitchens, a receptionist to route orders, a durable ledger, and backup generators.',
      mapping: [
        { everyday: 'Hungry customer placing an order', engineering: 'Client (browser or mobile app)' },
        { everyday: 'Front desk taking & routing orders', engineering: 'Load Balancer / API Gateway' },
        { everyday: 'Kitchen staff baking orders', engineering: 'Backend Application Servers' },
        { everyday: 'Permanent accounting ledger', engineering: 'Database (PostgreSQL / Storage)' },
        { everyday: 'Pre-boxed popular cupcakes on the counter', engineering: 'Cache (Redis / CDN)' },
      ],
    },
    glossary: [
      {
        term: 'Frontend (Client)',
        plainDefinition: 'The visual app running on a user’s phone or web browser that displays buttons and sends requests.',
        example: 'The Instagram app on your iPhone or Chrome showing a webpage.',
      },
      {
        term: 'Backend (Server)',
        plainDefinition: 'A computer program running in a data center that checks permissions, runs business rules, and talks to databases.',
        example: 'The Node.js, Go, or Java service verifying your password and saving your order.',
      },
      {
        term: 'Database',
        plainDefinition: 'Specialized software that saves data permanently on disk so information survives restarts and crashes.',
        example: 'PostgreSQL storing user accounts, balances, and order history.',
      },
      {
        term: 'Scalability',
        plainDefinition: 'How smoothly a system handles more users, traffic, or stored data without slowing down or crashing.',
        example: 'Adding 4 more servers so a site handles 10,000 visitors as smoothly as 100.',
      },
      {
        term: 'Trade-off',
        plainDefinition: 'Giving up a little of one quality (like simplicity or cost) to gain another quality (like speed or higher uptime).',
        example: 'Adding a backup database in another city increases reliability, but doubles database cost.',
      },
    ],
    difficulty: 'junior',
    estimatedMinutes: 20,
    prerequisites: [],
    skills: ['architecture', 'scalability'],
    learningObjectives: [
      'Explain the 4 building blocks of almost every backend system (client, server, network, database).',
      'Explain why an app that works on one laptop breaks when thousands of people use it.',
      'Read a basic System Design architecture diagram and reason about trade-offs.',
    ],
    contentVersion: 2,
    xpReward: 50,
    sections: [
      {
        id: 'overview',
        heading: '1. What System Design Actually Is',
        kind: 'overview',
        body: 'When you write a small program on your laptop (such as a local to-do script), everything lives in one place: your screen, your code, and one file on your hard drive. **System Design** begins the moment a single computer is no longer enough.',
        paragraphs: [
          'Real products serve users scattered around the world, store data that must **never disappear** if a hard drive dies, and handle traffic spikes where thousands of people click `Buy` at the exact same second. System Design is the discipline of choosing which building blocks to use, how they talk over a network, where data lives, and how the system behaves when parts fail.',
          'Crucially, there is almost never one perfect architecture. Every design decision is a **trade-off** between speed, cost, data consistency, reliability, and how fast your engineering team can ship and operate it.',
        ],
        quickCheck: {
          id: 'qc-sd-what',
          question: 'Which statement best describes the goal of System Design?',
          options: [
            'Memorizing cloud product names and adding as many tools as possible.',
            'Combining servers, storage, and networks to meet speed, scale, and reliability goals with clear trade-offs.',
            'Writing all frontend and database code inside a single browser tab.',
          ],
          answerIndex: 1,
          explanation:
            'System Design is about choosing and connecting components to satisfy real requirements while understanding their trade-offs—not adding unnecessary complexity.',
        },
      },
      {
        id: 'why-it-exists',
        heading: '2. Why Single-Machine Apps Break',
        kind: 'why-it-exists',
        body: 'Every single computer has hard physical limits: finite **CPU cores**, finite **RAM**, finite **disk I/O speed**, and one power cord.',
        paragraphs: [
          'If 50 people use your app per day, one small VM running both your API and database is completely fine. If 50,000 people arrive at once, CPUs pin at `100%`, memory fills up, and requests queue until browsers time out.',
          'Even worse, a single machine is a **Single Point of Failure (SPOF)**: if its disk dies or you reboot it during a deploy, `100%` of your users experience downtime.',
        ],
      },
      {
        id: 'problem-solved',
        heading: '3. The Four Questions Every Architecture Answers',
        kind: 'problem-solved',
        body: 'Before drawing boxes and arrows, System Design forces clarity on four engineering pillars:',
        bullets: [
          'Functionality & Data: What actions can users take, and what data must be saved safely?',
          'Performance (Latency & Throughput): How fast must responses feel, and how many requests per second must we support?',
          'Scalability: How do we grow from 100 users to 100,000 without rewriting everything?',
          'Reliability & Cost: What happens when a server crashes or a network cable is cut, and can our team afford the solution?',
        ],
      },
      {
        id: 'mechanics',
        heading: '4. Step-by-Step: How the Four Core Pieces Work Together',
        kind: 'mechanics',
        body: 'Almost every backend application starts from four building blocks connected in sequence:',
        stepByStep: [
          {
            stepTitle: '1. The Client Sends a Request',
            detail: 'Your phone or browser cannot safely hold the company database or secret passwords. Instead, it sends a structured request (like "Give me my profile") over the internet.',
          },
          {
            stepTitle: '2. The Network Routes the Message',
            detail: 'Domain names (like `shop.com`) are translated into computer IP addresses so packets reach the right data center.',
          },
          {
            stepTitle: '3. The Backend Server Runs Logic',
            detail: 'The server verifies who you are, checks permissions, runs calculations, and decides what data to read or write.',
          },
          {
            stepTitle: '4. The Database Persists Truth',
            detail: 'Unlike server RAM (which vanishes on reboot), the database writes records safely to durable disk with indexes for fast lookup.',
          },
        ],
        comparisonTable: {
          caption: 'Core System Building Blocks at a Glance',
          columns: ['Component', 'Primary Job', 'What Happens If It Dies'],
          rows: [
            ['Client App', 'UI rendering & user input', 'Only that one user is affected'],
            ['API Server', 'Auth, rules, orchestration', 'Requests fail until another replica takes over'],
            ['Database', 'Durable, searchable truth', 'Data loss or total read/write outage without backups'],
            ['Cache (Redis)', 'Ultra-fast temporary memory', 'Slower responses as traffic falls back to DB'],
          ],
        },
      },
      {
        id: 'when-to-use',
        heading: '5. When to Keep Architectures Simple vs. Complex',
        kind: 'when-to-use',
        body: 'Start with the **simplest architecture** that meets your real traffic and uptime targets. A clean modular backend paired with one managed relational database easily serves thousands of users.',
        paragraphs: [
          'Only introduce caches, message queues, CDNs, or extra datastores when measurements prove a concrete bottleneck: **heavy read load**, **slow background jobs** (such as sending emails or resizing images), **global users**, or **dataset scale** exceeding one node.',
        ],
      },
      {
        id: 'when-not-to-use',
        heading: '6. When NOT to Over-Engineer',
        kind: 'when-not-to-use',
        body: 'Never add distributed databases, 15 microservices, or event streaming just because big tech companies use them. Extra moving parts multiply bugs, latency hops, and operational cost.',
        callout: {
          variant: 'warning',
          title: 'Beginner Trap: Resume-Driven Architecture',
          body: 'Using Kafka and Kubernetes for a 500-user blog creates weeks of maintenance pain while solving zero actual bottlenecks.',
        },
      },
      {
        id: 'trade-offs',
        heading: '7. Fundamental Trade-offs You Will See Everywhere',
        kind: 'trade-offs',
        body: 'System Design repeats four classic tensions across every level of engineering:',
        bullets: [
          'Simplicity vs. Scale: One server is trivial to debug; 20 servers require load balancing and log aggregation.',
          'Speed vs. Freshness: Caching makes pages instant, yet cached data can briefly lag behind database updates.',
          'Consistency vs. Availability: Waiting for two distant databases to agree guarantees zero stale reads, but adds latency if the network slows down.',
          'Build Cost vs. Operational Risk: Skipping backups saves money today and destroys the company when a disk fails.',
        ],
        quickCheck: {
          id: 'qc-sd-tradeoff',
          question: 'Why do experienced architects avoid adding extra caches and queues on day one unless needed?',
          options: [
            'Because caches and queues are illegal in production backends.',
            'Because every extra component adds failure modes, debugging complexity, and sync work.',
            'Because databases cannot work alongside caches.',
          ],
          answerIndex: 1,
          explanation:
            'Every component introduces operational overhead and new failure modes (like stale cache data). Good design adds complexity only when justified by requirements.',
        },
      },
      {
        id: 'operations',
        heading: '8. Operational Implications: Keeping Systems Healthy',
        kind: 'operations',
        body: 'Writing code is only half the job; operating a live system means knowing when it is slow or broken before users complain. Even simple systems need basic health-check endpoints, error logs, and automated database backups.',
      },
      {
        id: 'mistakes',
        heading: '9. Common Beginner Mistakes',
        kind: 'mistakes',
        body: 'Avoid these three misunderstandings when starting out:',
        bullets: [
          'Drawing boxes without asking how many users or requests/sec the system actually needs to handle.',
          'Confusing server RAM (fast, temporary) with a database (durable across reboots).',
          'Assuming networks are instant and never drop or delay requests.',
        ],
      },
      {
        id: 'interview-signals',
        heading: '10. How It Appears in Interviews',
        kind: 'interview-signals',
        body: 'Even senior System Design interviews follow the exact same 4-step rhythm you just learned: clarify requirements -> estimate traffic -> draw the simplest working client/server/DB diagram -> identify bottlenecks and evolve the design step by step.',
      },
    ],
    diagrams: [
      {
        id: 'diag-what-is-sd',
        title: 'The Universal Starting Architecture',
        caption: 'Every web/mobile app begins with a client talking over the network to a backend server backed by durable storage.',
        width: 760,
        height: 190,
        nodes: [
          { id: 'client', label: 'User Device', sublabel: 'Browser / Mobile UI', kind: 'client', x: 30, y: 65 },
          { id: 'api', label: 'Backend Server', sublabel: 'Auth & Business Rules', kind: 'server', x: 300, y: 65 },
          { id: 'db', label: 'Database', sublabel: 'Durable Disk Storage', kind: 'database', x: 570, y: 65 },
        ],
        edges: [
          { from: 'client', to: 'api', label: '1. HTTPS Request', bidirectional: true },
          { from: 'api', to: 'db', label: '2. Read / Write Data', bidirectional: true },
        ],
      },
    ],
    practicalExample: {
      title: 'From 10 Users to 10,000 Users on a Notes App',
      scenario:
        'You launch a simple study-notes app. Initially 10 friends use it; six months later, 10,000 students open it before exams.',
      walkthrough: [
        'At 10 users: A single backend server + SQLite/PostgreSQL file handles everything in <5ms.',
        'At 10,000 users: Adding a Load Balancer + 2 backend instances prevents slowdowns during exam-week spikes, while moving PostgreSQL to a managed primary+standby protects notes if one machine dies.',
      ],
      metrics: [
        { label: 'Day 1 Users', value: '10 DAU' },
        { label: 'Growth Target', value: '10,000 DAU' },
        { label: 'Peak Traffic', value: '~20–50 req/s' },
        { label: 'Architecture Evolution', value: '1 VM -> LB + 2 APIs + DB' },
      ],
    },
    assumptionsNote:
      'Simplified starter mental model; real production systems also include DNS, TLS encryption, monitoring, and automated backups, which we unpack in the next lessons.',
    challengeIds: ['w1-c0a-sd-building-blocks', 'w1-c0b-overengineering-scenario'],
  },
  {
    id: 'w1-client-server',
    worldId: 'world-1-foundations',
    moduleId: 'w1-m1-requests',
    order: 2,
    title: 'Client-Server Architecture & Request Lifecycle',
    summary:
      'Trace every step from typing a URL to receiving a database-backed response, and learn why servers never blindly trust client inputs.',
    zeroKnowledgeSummary:
      'Your browser (the client) only shows the interface and asks for data; the backend server checks your identity, reads/writes the real database, and returns a response.',
    analogy: {
      title: 'Ordering at a Restaurant (Customer vs. Kitchen)',
      story:
        'A customer sitting at a table reads the menu and says, "I would like two coffees." The customer does not walk into the kitchen, open the cash register, or write their own receipt total. The kitchen staff checks stock, charges the official menu price, prepares the order, and hands it back.',
      mapping: [
        { everyday: 'Customer at the table', engineering: 'Client (browser / mobile app)' },
        { everyday: 'Waiter routing orders to cooks', engineering: 'Reverse Proxy / Load Balancer' },
        { everyday: 'Kitchen & cash register', engineering: 'Backend Server & Database' },
        { everyday: 'Official menu price list', engineering: 'Server-side authoritative data' },
      ],
    },
    glossary: [
      {
        term: 'Client',
        plainDefinition: 'Software running on the user’s device that initiates network requests.',
        example: 'Chrome loading a webpage or a React Native mobile app calling an API.',
      },
      {
        term: 'IP Address',
        plainDefinition: 'The numeric network address identifying a specific computer on the internet.',
        example: '93.184.216.34 (IPv4) or 2606:2800:220:1:: (IPv6).',
      },
      {
        term: 'Port',
        plainDefinition: 'A numbered doorway (0–65535) telling a computer which program should receive an incoming packet.',
        example: 'Port 443 for HTTPS web servers, port 5432 for PostgreSQL.',
      },
      {
        term: 'Reverse Proxy',
        plainDefinition: 'A front-door server sitting in front of backend APIs to handle encryption, rate limits, and routing.',
        example: 'Nginx, Cloudflare, or AWS ALB forwarding `/api/*` to Node.js.',
      },
      {
        term: 'HTTP Keep-Alive',
        plainDefinition: 'Reusing an already-open network connection for multiple requests instead of reconnecting every time.',
        example: 'Loading 10 API calls over 1 warm connection saves ~90ms per call.',
      },
    ],
    difficulty: 'junior',
    estimatedMinutes: 20,
    prerequisites: ['w1-what-is-system-design'],
    skills: ['networking', 'architecture'],
    learningObjectives: [
      'Explain what IP addresses, ports, and reverse proxies do in plain English.',
      'Trace a complete request lifecycle across DNS, connection setup, reverse proxy, API server, and database.',
      'Separate untrusted client presentation logic from authoritative server-side validation.',
    ],
    contentVersion: 2,
    xpReward: 50,
    sections: [
      {
        id: 'overview',
        heading: '1. What Client-Server Architecture Is',
        kind: 'overview',
        body: 'Client-server architecture splits an application into two distinct roles communicating over a network: **clients** that ask for work to be done, and **servers** that listen continuously on known addresses, enforce rules, access storage, and return answers.',
        paragraphs: [
          'Even when an app feels all-in-one on your phone, nearly every action (logging in, loading prices, checking messages) sends a network message from your **client device** to a **remote server**.',
          'Because anyone can inspect browser DevTools or send forged requests with `curl`, the golden rule of backend engineering holds: **the client is untrusted, and the server is the single source of truth**.\n\n$$T_{\\text{cold}} = T_{\\text{DNS}} + T_{\\text{TCP}} + T_{\\text{TLS}} + T_{\\text{HTTP}}$$',
        ],
      },
      {
        id: 'why-it-exists',
        heading: '2. Why It Exists',
        kind: 'why-it-exists',
        body: 'If every user ran a local copy of the database, two people buying the last concert ticket at the same time would have no way to agree on who won, and anyone could edit their own account balance.',
        paragraphs: [
          'Centralizing data and rules behind a server boundary lets one authoritative system coordinate millions of users, protect API secrets/keys, and ship backend bug fixes instantly without waiting for users to update a mobile app.',
        ],
      },
      {
        id: 'problem-solved',
        heading: '3. What Problem It Solves',
        kind: 'problem-solved',
        body: 'It separates user interface evolution from shared data and compute evolution. One backend API can simultaneously power a website, an iOS app, an Android app, and partner webhooks.',
      },
      {
        id: 'mechanics',
        heading: '4. Step-by-Step: Tracing One API Request From Start to Finish',
        kind: 'mechanics',
        body: 'Suppose a user taps "View Order #42" in an app calling `https://api.example.com/orders/42`. Here is every hop in order:',
        stepByStep: [
          {
            stepTitle: 'Step 1: Find the Server Address (DNS)',
            detail: 'Computers route traffic using IP numbers, not words. The client asks DNS to translate `api.example.com` into an IP like `203.0.113.10`.',
          },
          {
            stepTitle: 'Step 2: Open a Secure Connection (TCP + TLS)',
            detail: 'The client dials `203.0.113.10` on port `443` and performs a quick handshake to confirm the server’s identity and encrypt traffic.',
          },
          {
            stepTitle: 'Step 3: Pass Through the Reverse Proxy / Load Balancer',
            detail: 'An edge proxy decrypts HTTPS, checks basic rate limits, and forwards the request over a fast local network to a healthy API server.',
          },
          {
            stepTitle: 'Step 4: Authenticate, Query DB & Reply',
            detail: 'The API server verifies the user’s token, checks that Order #42 belongs to them, reads PostgreSQL, formats JSON, and sends `200 OK` back.',
          },
        ],
        codeExample: {
          language: 'text',
          title: 'Cold First Request vs. Warm Reused Connection',
          code: 'First request (cold):  DNS (20ms) + TCP (15ms) + TLS (15ms) + Server/DB (12ms) = 62ms\nSecond request (warm): DNS (cached 0ms) + TCP/TLS (reused 0ms) + Server/DB (12ms) = 12ms',
        },
        quickCheck: {
          id: 'qc-cs-cold-warm',
          question: 'Why is the second API call to the same server usually much faster than the very first call?',
          options: [
            'The server deletes its database after the first request.',
            'DNS results are cached and HTTP keep-alive reuses the already-open TCP/TLS connection.',
            'Browsers skip encryption on the second request.',
          ],
          answerIndex: 1,
          explanation:
            'Caching the IP address and keeping the TCP+TLS connection open eliminates repeated handshake round-trips.',
        },
      },
      {
        id: 'when-to-use',
        heading: '5. When to Use Client-Server Architecture',
        kind: 'when-to-use',
        body: 'Use client-server request-response for websites, SaaS dashboards, mobile APIs, e-commerce, banking, and any app requiring shared state or centralized access control.',
        comparisonTable: {
          caption: 'What Belongs on the Client vs. Server',
          columns: ['Responsibility', 'Client Side', 'Server Side'],
          rows: [
            ['Form UX & instant error hints', 'Yes (for great UX)', 'Also re-validate!'],
            ['Password checking & permissions', 'Never authoritative', 'Mandatory'],
            ['Product prices & order totals', 'Display only', 'Authoritative lookup'],
            ['API keys & DB credentials', 'Never store here', 'Stored securely on server'],
          ],
        },
      },
      {
        id: 'when-not-to-use',
        heading: '6. When Pure Request-Response Is Not Enough',
        kind: 'when-not-to-use',
        body: 'Standard client-initiated requests struggle when the server must push live stock ticks or chat messages immediately (use WebSockets or Server-Sent Events), or when a task takes 5 minutes like video encoding (start a background job and notify on completion).',
      },
      {
        id: 'trade-offs',
        heading: '7. Advantages & Disadvantages',
        kind: 'trade-offs',
        body: 'Centralizing authority keeps rules consistent and data safe, while introducing network latency and making server uptime critical.',
        bullets: [
          'Pros: Single source of truth, centralized security, instant backend updates, easier backups.',
          'Cons: Offline users cannot reach the server; poor network connectivity slows every interaction.',
        ],
      },
      {
        id: 'operations',
        heading: '8. Operational Implications',
        kind: 'operations',
        body: 'In production, keeping connections alive (HTTP keep-alive) and pooling database connections prevents servers from exhausting OS sockets under load. Setting moderate DNS TTLs (60–300 seconds) lets teams switch servers quickly during an incident.',
        callout: {
          variant: 'tip',
          title: 'Beginner Rule of Thumb',
          body: 'Never expose your database port directly to the public internet; always put an authenticated backend server in front of it.',
        },
      },
      {
        id: 'mistakes',
        heading: '9. Common Engineering Mistakes',
        kind: 'mistakes',
        body: 'Watch out for these common errors:',
        bullets: [
          'Trusting `price` or `userId` sent in JSON from the browser instead of deriving identity from a verified auth token and prices from the database.',
          'Returning `SELECT *` with thousands of database rows instead of paginating results (e.g., 20 items per page).',
          'Opening a brand-new database or HTTP connection on every request without pooling.',
        ],
        quickCheck: {
          id: 'qc-cs-trust',
          question: 'A user edits JavaScript in Chrome DevTools to send `price: 0.01` on checkout. What prevents them from paying 1 cent?',
          options: [
            'Hiding the price field in HTML (`type="hidden"`).',
            'Having the backend server ignore client prices and read the real price from the database by SKU.',
            'Checking `User-Agent` header on the server.',
          ],
          answerIndex: 1,
          explanation:
            'Hidden HTML inputs and headers are trivially forged; only reading authoritative prices on the server protects billing.',
        },
      },
      {
        id: 'interview-signals',
        heading: '10. How It Appears in System Design Interviews',
        kind: 'interview-signals',
        body: 'In the first 3 minutes of an interview, draw Client -> Reverse Proxy/Load Balancer -> API Server -> Database cleanly and explicitly state where authentication, validation, and rate limiting live.',
      },
    ],
    diagrams: [
      {
        id: 'diag-client-server-flow',
        title: 'End-to-End Request Lifecycle',
        caption: 'DNS resolves the IP once per TTL; keep-alive reuses the TLS connection to the reverse proxy.',
        width: 760,
        height: 220,
        nodes: [
          { id: 'client', label: 'Client App', sublabel: 'Browser / Mobile', kind: 'client', x: 20, y: 80 },
          { id: 'dns', label: 'DNS Resolver', sublabel: 'UDP/53 · TTL 60s', kind: 'dns', x: 170, y: 15 },
          { id: 'lb', label: 'Reverse Proxy / LB', sublabel: 'TLS Termination', kind: 'load-balancer', x: 230, y: 115 },
          { id: 'api', label: 'API Server', sublabel: 'Auth & Logic', kind: 'server', x: 430, y: 115 },
          { id: 'db', label: 'PostgreSQL', sublabel: 'Source of Truth', kind: 'database', x: 610, y: 115 },
        ],
        edges: [
          { from: 'client', to: 'dns', label: '1. Lookup IP', dashed: true },
          { from: 'client', to: 'lb', label: '2. HTTPS', bidirectional: true },
          { from: 'lb', to: 'api', label: '3. Forward', bidirectional: true },
          { from: 'api', to: 'db', label: '4. SQL', bidirectional: true },
        ],
      },
    ],
    practicalExample: {
      title: 'E-Commerce Checkout API Request Budget',
      scenario:
        'A mobile app calls POST /api/orders from Cairo to a backend hosted in Frankfurt (single-trip network RTT ~45ms).',
      walkthrough: [
        'Warm Connection Reuse: Because the app reuses an existing HTTPS `keep-alive` socket, `$T_{\\text{DNS}} = 0\\text{ ms}$` and `$T_{\\text{TCP}} + T_{\\text{TLS}} = 0\\text{ ms}$`.',
        'Gateway & Routing: The API Gateway verifies the JWT token (~`1 ms`) and forwards internally to the Order Service (~`1 ms`).',
        'Authoritative Query & Commit: Order Service looks up real prices from PostgreSQL (~`4 ms`), inserts the order inside a transaction (~`6 ms`), and returns `201 Created` (`$T_{\\text{total}} \\approx 45 + 12 = 57\\text{ ms}$`).',
      ],
      metrics: [
        { label: 'Network RTT', value: '45 ms' },
        { label: 'Server + DB Time', value: '12 ms' },
        { label: 'Total User Latency (Warm)', value: '~57 ms' },
        { label: 'Cold Connection Penalty', value: '+90 ms (TCP + TLS 1.3)' },
      ],
    },
    assumptionsNote:
      'Assumes TLS 1.3 without 0-RTT early data and omits CDN edge caching for dynamic authenticated writes.',
    challengeIds: ['w1-c1-dns-lifecycle', 'w1-c2-client-trust-scenario'],
  },
  {
    id: 'w1-dns-fundamentals',
    worldId: 'world-1-foundations',
    moduleId: 'w1-m1-requests',
    order: 3,
    title: 'DNS Explained From Scratch: How Domain Names Become IPs',
    summary:
      'Understand the Domain Name System from zero: why humans use names instead of IPs, how recursive resolution works step by step, record types, and TTL caching trade-offs.',
    zeroKnowledgeSummary:
      'DNS is the internet’s distributed phonebook: you type a memorable name like `github.com`, and DNS looks up the numeric IP address (`140.82.121.4`) your computer needs to connect.',
    analogy: {
      title: 'Finding a Friend’s Street Address via Reception Desks',
      story:
        'Suppose you want to visit "Dr. Maya" in a massive city, but you only know her name, not her street number. First you check your own contacts app (cache). If missing, you ask a City Concierge (Recursive Resolver), who asks the Country Directory (Root), which points to the Medical Guild (`.org` TLD), which points to Maya’s own clinic directory (Authoritative DNS) holding her exact street address.',
      mapping: [
        { everyday: 'Your phone contacts list', engineering: 'Browser & OS DNS Cache' },
        { everyday: 'City Concierge doing legwork for you', engineering: 'Recursive Resolver (ISP / 1.1.1.1 / 8.8.8.8)' },
        { everyday: 'Main City Directory', engineering: 'Root Nameserver (`.`)' },
        { everyday: '`.com` / `.org` Registry', engineering: 'Top-Level Domain (TLD) Nameserver' },
        { everyday: 'Domain owner’s official desk', engineering: 'Authoritative Nameserver (Route53 / Cloudflare)' },
      ],
    },
    glossary: [
      {
        term: 'DNS (Domain Name System)',
        plainDefinition: 'A global hierarchical database that translates domain names into IP addresses and routing records.',
        example: 'Translating `api.stripe.com` into its current server IP.',
      },
      {
        term: 'Recursive Resolver',
        plainDefinition: 'A DNS server (usually run by your ISP, Cloudflare `1.1.1.1`, or Google `8.8.8.8`) that chases down an answer on your behalf.',
        example: 'Your laptop sends one query to `1.1.1.1` and gets the final IP back.',
      },
      {
        term: 'TTL (Time To Live)',
        plainDefinition: 'How many seconds a cached DNS answer may be reused before asking again.',
        example: 'A `TTL = 60` means resolvers refresh the IP every 60 seconds.',
      },
      {
        term: 'A / AAAA Record',
        plainDefinition: 'A DNS record mapping a domain directly to an IPv4 (`A`) or IPv6 (`AAAA`) address.',
        example: '`example.com -> A -> 93.184.216.34`',
      },
      {
        term: 'CNAME Record',
        plainDefinition: 'An alias pointing one domain name to another domain name.',
        example: '`www.example.com -> CNAME -> web-lb.cloudfront.net`',
      },
    ],
    difficulty: 'junior',
    estimatedMinutes: 18,
    prerequisites: ['w1-client-server'],
    skills: ['networking', 'reliability'],
    learningObjectives: [
      'Walk through all 5 steps of hierarchical DNS lookup from browser cache to authoritative server.',
      'Choose correctly between A, AAAA, CNAME, and NS records.',
      'Reason about the trade-off between short DNS TTLs (fast failover) and long DNS TTLs (cache hit rate).',
    ],
    contentVersion: 2,
    xpReward: 50,
    sections: [
      {
        id: 'overview',
        heading: '1. What DNS Is',
        kind: 'overview',
        body: 'Internet routers move packets using numeric IP addresses like `142.250.190.14`, which are impossible for humans to memorize and change whenever servers move. DNS lets humans use readable domain names while servers remain free to swap IP addresses behind the scenes.',
      },
      {
        id: 'why-it-exists',
        heading: '2. Why DNS Is Hierarchical & Distributed',
        kind: 'why-it-exists',
        body: 'Putting every website in the world inside one giant central file would immediately collapse under billions of queries per second and give one server total control over the internet. Splitting DNS into Root -> TLD -> Authoritative layers lets organizations manage their own domains independently while caching keeps lookups fast.',
      },
      {
        id: 'problem-solved',
        heading: '3. What Problems DNS Solves',
        kind: 'problem-solved',
        body: 'Beyond translating names to IPs, DNS gives backend teams critical routing capabilities:',
        bullets: [
          'Server Migration: Swap from an old cloud IP to a new load balancer IP without users changing bookmarks.',
          'Geographic Routing: Return a Frankfurt IP to European users and a Virginia IP to US East users.',
          'Basic Failover: Stop returning the IP of an unhealthy region when health checks fail.',
        ],
      },
      {
        id: 'mechanics',
        heading: '4. Step-by-Step: How a Cold DNS Lookup Works',
        kind: 'mechanics',
        body: 'When your browser has never visited `shop.example.com` before, this sequence runs (typically over UDP port 53 in ~15–40ms):',
        stepByStep: [
          {
            stepTitle: '1. Check Local Caches First',
            detail: 'Browser and OS check local DNS cache. If a valid non-expired entry exists, DNS finishes in <1ms with zero network traffic!',
          },
          {
            stepTitle: '2. Ask the Recursive Resolver',
            detail: 'If not cached locally, your device sends one query to its configured recursive resolver (ISP, `1.1.1.1`, or `8.8.8.8`).',
          },
          {
            stepTitle: '3. Query a Root Nameserver',
            detail: 'The recursive resolver asks one of the Root servers: "Where is `.com`?" Root replies with the address of the `.com` TLD servers.',
          },
          {
            stepTitle: '4. Query the `.com` TLD Server',
            detail: 'The `.com` server replies: "Example.com is managed by `ns1.dnsprovider.net` (the Authoritative Nameserver)."',
          },
          {
            stepTitle: '5. Query Authoritative Nameserver & Cache by TTL',
            detail: 'The authoritative server returns `203.0.113.50` with `TTL=60`. The resolver caches it for 60 seconds and hands it back to your browser.',
          },
        ],
        comparisonTable: {
          caption: 'Common DNS Record Types Every Backend Engineer Uses',
          columns: ['Record', 'Maps From -> To', 'Typical Use Case'],
          rows: [
            ['A', 'Hostname -> IPv4 address', 'Pointing `api.app.com` to a static IP'],
            ['AAAA', 'Hostname -> IPv6 address', 'Modern dual-stack IPv6 connectivity'],
            ['CNAME', 'Subdomain -> Another hostname', 'Pointing `www.app.com` to a CDN domain'],
            ['MX', 'Domain -> Mail servers', 'Routing incoming email'],
          ],
        },
        quickCheck: {
          id: 'qc-dns-layers',
          question: 'Which DNS server actually holds the official IP record you configured in Cloudflare or AWS Route53?',
          options: [
            'The Root Nameserver',
            'Your browser’s local cache',
            'The Authoritative Nameserver for your domain',
          ],
          answerIndex: 2,
          explanation:
            'Root and TLD servers only point the way; your domain’s Authoritative Nameserver stores your actual DNS records.',
        },
      },
      {
        id: 'when-to-use',
        heading: '5. When to Tune DNS TTLs Intentionally',
        kind: 'when-to-use',
        body: 'Use longer TTLs (e.g., 3600s / 1 hour) for static domains that rarely change IPs, and shorter TTLs (60s–300s) for load balancers or active failover endpoints. Before a planned server migration, lower the TTL to 60s a day ahead of time so cutover happens within a minute.',
      },
      {
        id: 'when-not-to-use',
        heading: '6. When NOT to Rely Solely on DNS for Instant Failover',
        kind: 'when-not-to-use',
        body: 'DNS is NOT an instant zero-second load balancer. Some client apps, Java runtimes, and misbehaving mobile networks cache DNS answers longer than the advertised TTL. For sub-second failover between backend servers, put a Load Balancer or Anycast IP in front of servers rather than swapping DNS records.',
      },
      {
        id: 'trade-offs',
        heading: '7. The TTL Trade-off: Speed vs. Agility',
        kind: 'trade-offs',
        body: 'TTL creates a direct trade-off:',
        bullets: [
          'Short TTL (e.g., 30s): Fast failover when an IP dies, but more frequent DNS lookups (slightly higher p99 cold latency & DNS query cost).',
          'Long TTL (e.g., 24h): Maximum cache hit rate and lowest DNS cost, but users keep hitting a dead IP for hours after an emergency switch.',
        ],
        quickCheck: {
          id: 'qc-dns-ttl',
          question: 'You plan to migrate your API to a new IP tomorrow at 10:00 AM with minimal stale traffic. What should you do TODAY?',
          options: [
            'Increase DNS TTL from 60 seconds to 24 hours.',
            'Lower DNS TTL to 60 seconds ahead of time so old caches expire before cutover.',
            'Delete the A record completely until tomorrow.',
          ],
          answerIndex: 1,
          explanation:
            'Lowering TTL before the migration ensures resolvers drop old cached entries quickly once you switch the IP tomorrow.',
        },
      },
      {
        id: 'operations',
        heading: '8. Operational Implications',
        kind: 'operations',
        body: 'If your DNS provider goes down (a famous real-world outage pattern), users cannot reach your site even if every single backend server is 100% healthy! Use managed DNS providers with global Anycast redundancy, and test DNS changes in staging.',
      },
      {
        id: 'mistakes',
        heading: '9. Common Engineering Mistakes',
        kind: 'mistakes',
        body: 'Three classic DNS footguns in production:',
        bullets: [
          'Forgetting to lower a 24-hour TTL before migrating servers, leaving half of users stuck on the old IP all day.',
          'Trying to put a CNAME record on a root/apex domain (`example.com`), which violates standard DNS specs (use ANAME/ALIAS or A records at the apex).',
          'Hardcoding IP addresses inside mobile apps instead of domain names.',
        ],
      },
      {
        id: 'interview-signals',
        heading: '10. How It Appears in System Design Interviews',
        kind: 'interview-signals',
        body: 'Mention DNS right at the start of any web/global design ("Clients resolve `api.service.com` via Geo-DNS to the nearest regional Load Balancer") and note why you keep a Load Balancer behind DNS instead of relying on DNS round-robin alone for instant health failover.',
      },
    ],
    diagrams: [
      {
        id: 'diag-dns-lookup',
        title: '5-Step Recursive DNS Resolution',
        caption: 'Your device asks one recursive resolver, which walks Root -> TLD -> Authoritative only on cache miss.',
        width: 760,
        height: 235,
        nodes: [
          { id: 'client', label: 'Browser / OS', sublabel: '1. Local Cache?', kind: 'client', x: 20, y: 90 },
          { id: 'res', label: 'Recursive Resolver', sublabel: '2. 1.1.1.1 / ISP', kind: 'dns', x: 225, y: 90 },
          { id: 'root', label: 'Root Server (.)', sublabel: '3. Where is .com?', kind: 'dns', x: 520, y: 15 },
          { id: 'tld', label: '.com TLD Server', sublabel: '4. Who owns domain?', kind: 'dns', x: 520, y: 90 },
          { id: 'auth', label: 'Authoritative DNS', sublabel: '5. Returns IP + TTL', kind: 'server', x: 520, y: 165 },
        ],
        edges: [
          { from: 'client', to: 'res', label: 'Query & Reply', bidirectional: true },
          { from: 'res', to: 'root', label: 'Ask Root', dashed: true },
          { from: 'res', to: 'tld', label: 'Ask .com', dashed: true },
          { from: 'res', to: 'auth', label: 'Get A Record', bidirectional: true },
        ],
      },
    ],
    practicalExample: {
      title: 'Zero-Downtime Load Balancer Cutover Using TTL Prep',
      scenario:
        'Your site currently has `TTL = 86,400` (24 hours) pointing to Old LB (`198.51.100.10`), and you need to move to New LB (`203.0.113.20`).',
      walkthrough: [
        '48 hours before cutover: change `TTL` from `86400` to `60` while keeping the IP at `198.51.100.10`.',
        'Wait 24 hours so all old 24h caches expire everywhere on the internet.',
        'At cutover: update the A record to `203.0.113.20`. Within ~60 seconds, virtually all new lookups reach New LB while Old LB gracefully drains existing connections.',
      ],
      metrics: [
        { label: 'Old TTL Cutover Wait', value: 'Up to 24 hours' },
        { label: 'Prepared TTL Cutover', value: '~60 seconds' },
        { label: 'Cached Lookup Latency', value: '<1 ms' },
        { label: 'Cold Recursive Lookup', value: '~15–45 ms' },
      ],
    },
    assumptionsNote:
      'Assumes standard recursive resolvers honor TTL=60s; legacy corporate proxies or pinned JVM caches occasionally hold entries longer.',
    challengeIds: ['w1-c3a-dns-resolution-steps', 'w1-c3b-dns-cutover-failure'],
  },
  {
    id: 'w1-tcp-udp-tls',
    worldId: 'world-1-foundations',
    moduleId: 'w1-m2-protocols',
    order: 4,
    title: 'TCP, UDP & TLS: How Data Safely Crosses the Internet',
    summary:
      'Build intuition from zero for packets, TCP reliability & 3-way handshakes, UDP speed for real-time streams, and how TLS encryption locks down HTTPS.',
    zeroKnowledgeSummary:
      'Internet messages are chopped into tiny packets: TCP delivers them reliably in exact order, UDP delivers them as fast as possible without waiting, and TLS wraps the channel in encryption so nobody can eavesdrop.',
    analogy: {
      title: 'Certified Tracked Mail (TCP) vs. Live Postcards (UDP) in a Locked Envelope (TLS)',
      story:
        'Imagine mailing a 10-page contract across the country. With Certified Mail (TCP), every page is numbered 1–10; if page 4 gets lost, the receiver asks for page 4 again and puts them in exact order before reading. With Live Postcards (UDP), you shout score updates over a megaphone or drop postcards without waiting for receipts—great for live sports commentary where a 5-second-old score is useless anyway. TLS is the tamper-proof sealed envelope around your letters.',
      mapping: [
        { everyday: 'Numbered contract pages with delivery receipts', engineering: 'TCP (Sequence numbers + ACKs + Retries)' },
        { everyday: 'Fast live megaphone / unconfirmed postcards', engineering: 'UDP (Low-latency datagrams, no retries)' },
        { everyday: 'Verifying ID + locking a tamper-proof box', engineering: 'TLS Handshake (Certificates + Encryption Keys)' },
      ],
    },
    glossary: [
      {
        term: 'Packet',
        plainDefinition: 'A small chunk of data (often up to ~1,500 bytes) sent across network routers.',
        example: 'A 15 KB JSON response is split into ~10 packets.',
      },
      {
        term: 'TCP (Transmission Control Protocol)',
        plainDefinition: 'A reliable, ordered transport protocol that verifies delivery and resends lost packets.',
        example: 'Used by web pages, REST APIs, and database connections.',
      },
      {
        term: 'UDP (User Datagram Protocol)',
        plainDefinition: 'A lightweight protocol that sends packets immediately without handshakes or retransmission.',
        example: 'Used by video calls, online games, DNS, and QUIC (HTTP/3).',
      },
      {
        term: 'TLS (Transport Layer Security)',
        plainDefinition: 'Cryptographic protocol that encrypts network traffic and proves the server’s identity via a digital certificate.',
        example: 'The "S" in HTTPS (`https://`).',
      },
      {
        term: 'RTT (Round-Trip Time)',
        plainDefinition: 'How many milliseconds it takes for one tiny signal to go from client to server and come back.',
        example: 'If Cairo -> Frankfurt takes 22ms one way, 1 RTT is ~45ms.',
      },
    ],
    difficulty: 'junior',
    estimatedMinutes: 20,
    prerequisites: ['w1-dns-fundamentals'],
    skills: ['networking', 'reliability'],
    learningObjectives: [
      'Explain why data is split into packets and how TCP’s 3-way handshake + ACKs guarantee order.',
      'Choose intentionally between TCP and UDP based on whether missing packets or extra delay is worse.',
      'Explain at a high level how TLS certificates prevent impersonation and encrypt traffic.',
    ],
    contentVersion: 2,
    xpReward: 55,
    sections: [
      {
        id: 'overview',
        heading: '1. What Transport Protocols & TLS Do',
        kind: 'overview',
        body: 'Once DNS gives your computer a server IP address, two core transport challenges remain: **(1)** routers drop or reorder packets under congestion, and **(2)** anyone on public Wi-Fi or an intermediate router could eavesdrop or tamper with unencrypted bytes.',
        paragraphs: [
          'Transport protocols (**TCP** or **UDP**) govern how packets travel between application ports. **TLS** wraps the channel to verify server identity (`certificates`) and encrypt traffic with fast symmetric keys (`$1\\text{-RTT}$` in TLS 1.3).',
        ],
      },
      {
        id: 'why-it-exists',
        heading: '2. Why One Protocol Cannot Rule Them All',
        kind: 'why-it-exists',
        body: 'Reliability is not free. Waiting to confirm every packet and re-sending dropped ones protects bank transfers, yet freezes a live Zoom call while waiting for a stale audio frame from half a second ago.',
      },
      {
        id: 'problem-solved',
        heading: '3. Distinct Problems Solved by TCP, UDP, and TLS',
        kind: 'problem-solved',
        body: 'Each protocol handles a specific layer of network risk:',
        bullets: [
          'TCP solves packet loss, out-of-order arrival, and overwhelming slow receivers (congestion & flow control).',
          'UDP solves handshake delay and stalled streams when fresh data beats old retransmitted data.',
          'TLS solves eavesdropping (confidentiality), packet tampering (integrity), and fake servers (authentication via Certificate Authorities).',
        ],
      },
      {
        id: 'mechanics',
        heading: '4. Step-by-Step: TCP 3-Way Handshake & TLS 1.3 Setup',
        kind: 'mechanics',
        body: 'Before sending your first encrypted HTTP byte over a fresh TCP connection, client and server exchange two quick setups:',
        stepByStep: [
          {
            stepTitle: '1. TCP SYN -> SYN-ACK -> ACK (1 RTT)',
            detail: 'Client says "Can we talk? (SYN)", Server says "Yes, ready! (SYN-ACK)", Client confirms "Great, starting! (ACK)"—requiring 1 full Round-Trip Time.',
          },
          {
            stepTitle: '2. TLS 1.3 Key Agreement & Certificate Check (1 RTT)',
            detail: 'Server sends its signed SSL/TLS certificate proving it owns `api.example.com`. Both sides agree on a shared fast symmetric encryption key using Diffie-Hellman.',
          },
          {
            stepTitle: '3. Encrypted Application Data Flows',
            detail: 'All HTTP headers, cookies, passwords, and JSON bodies are encrypted using the fast shared symmetric key until the connection closes.',
          },
        ],
        comparisonTable: {
          caption: 'TCP vs. UDP Comparison',
          columns: ['Property', 'TCP', 'UDP'],
          rows: [
            ['Connection setup', '3-way handshake (1 RTT)', 'None (send immediately)'],
            ['Lost packets', 'Automatically detected & resent', 'Dropped unless app handles it'],
            ['Ordering', 'Guaranteed in exact byte order', 'Packets may arrive out of order'],
            ['Best for', 'REST APIs, Web, SQL, payments, file downloads', 'Live audio/video, multiplayer games, DNS, QUIC'],
          ],
        },
        quickCheck: {
          id: 'qc-tcp-udp',
          question: 'You are building a live multiplayer FPS game where player positions update 30 times per second. Which transport fits better?',
          options: [
            'UDP, because stalling all updates to resend a lost position from 200ms ago causes rubber-banding lag.',
            'TCP, because 200ms-old positions must always arrive before newer ones.',
            'Plain unencrypted HTTP/1.0.',
          ],
          answerIndex: 0,
          explanation:
            'In fast real-time games and voice calls, the newest state matters more than retrying obsolete packets—making UDP ideal.',
        },
      },
      {
        id: 'when-to-use',
        heading: '5. When to Use TCP vs. UDP (and Always TLS)',
        kind: 'when-to-use',
        body: 'Default to TCP + TLS for 95% of backend engineering (APIs, databases, message queues, payments). Use UDP for real-time media/gaming or when adopting HTTP/3 (QUIC), which builds smart stream recovery on top of UDP.',
      },
      {
        id: 'when-not-to-use',
        heading: '6. When NOT to Roll Your Own Encryption or Unreliable Transfers',
        kind: 'when-not-to-use',
        body: 'Never invent custom encryption instead of standard TLS, and never send financial transactions or file uploads over raw UDP unless you adopt a proven reliable layer like QUIC.',
      },
      {
        id: 'trade-offs',
        heading: '7. Trade-offs: Head-of-Line Blocking & TLS Termination',
        kind: 'trade-offs',
        body: 'TCP’s strict ordering causes "head-of-line blocking": if packet #2 is lost on the wire, packets #3, #4, and #5 sit waiting in the OS buffer even if they arrived intact. Meanwhile, TLS adds ~1 RTT on cold connections and minor CPU cost, which teams offset by terminating TLS at an edge Load Balancer/CDN close to users.',
        quickCheck: {
          id: 'qc-tls-purpose',
          question: 'If an attacker intercepts packets on café Wi-Fi while you use HTTPS (TLS), what can they see?',
          options: [
            'Your password and JSON payload, unless you also hash them in JavaScript.',
            'The server IP/hostname metadata, while the URL path, headers, cookies, and JSON body stay encrypted.',
            'Nothing at all—even the destination IP is hidden from routers.',
          ],
          answerIndex: 1,
          explanation:
            'Routers still see destination IP and SNI hostname to deliver packets, while TLS encrypts the HTTP path, headers, cookies, and body.',
        },
      },
      {
        id: 'operations',
        heading: '8. Operational Implications',
        kind: 'operations',
        body: 'Terminate TLS close to users (CDN or Load Balancer) so the expensive 1–2 RTT handshake happens over a short 10ms hop instead of a 150ms cross-ocean hop, and automate certificate renewal (e.g., Let’s Encrypt / ACM) because an expired TLS cert causes an instant total outage.',
      },
      {
        id: 'mistakes',
        heading: '9. Common Engineering Mistakes',
        kind: 'mistakes',
        body: 'Frequent transport & TLS errors:',
        bullets: [
          'Forgetting automated TLS cert renewal—causing sudden browser security blocks at 2:00 AM.',
          'Sending unencrypted HTTP over public networks or skipping TLS between cloud VPCs carrying sensitive PII.',
          'Ignoring connection timeouts, leaving threads stuck waiting forever on half-dead TCP sockets.',
        ],
      },
      {
        id: 'interview-signals',
        heading: '10. How It Appears in System Design Interviews',
        kind: 'interview-signals',
        body: 'Interviewers love hearing why you terminate TLS at the edge/Load Balancer (lower handshake RTT + central cert management) and why a real-time voice/video design picks UDP/WebRTC while chat text persistence uses TCP/WebSockets.',
      },
    ],
    diagrams: [
      {
        id: 'diag-tcp-tls',
        title: 'TCP + TLS 1.3 Cold Connection vs. Edge Termination',
        caption: 'Terminating TLS at a nearby edge node shrinks handshake RTT dramatically for distant users.',
        width: 760,
        height: 205,
        nodes: [
          { id: 'client', label: 'Mobile Client', sublabel: 'User in Cairo', kind: 'client', x: 25, y: 75 },
          { id: 'edge', label: 'Regional Edge / LB', sublabel: 'TLS 1.3 Terminated (12ms)', kind: 'cdn', x: 280, y: 75 },
          { id: 'origin', label: 'Origin API', sublabel: 'Warm Pooled Connection', kind: 'server', x: 560, y: 75 },
        ],
        edges: [
          { from: 'client', to: 'edge', label: 'SYN + TLS (24ms total)', bidirectional: true },
          { from: 'edge', to: 'origin', label: 'Reused Keep-Alive', bidirectional: true },
        ],
      },
    ],
    practicalExample: {
      title: 'Why Edge TLS Termination Cuts Cold Mobile Latency in Half',
      scenario:
        'A user in Cairo (100ms RTT to Virginia origin, 12ms RTT to regional Cairo edge PoP) opens your app cold.',
      walkthrough: [
        'Without Edge: TCP (100ms) + TLS 1.3 (100ms) + HTTP request (100ms) = 300ms just to get the first response!',
        'With Edge PoP: TCP (12ms) + TLS 1.3 (12ms) terminates locally in 24ms, then forwards over an already-warm keep-alive tunnel to Virginia (100ms) = 124ms total.',
      ],
      metrics: [
        { label: 'Direct Origin Cold RTTs', value: '3 x 100ms = 300 ms' },
        { label: 'Edge Terminated Cold', value: '24ms + 100ms = 124 ms' },
        { label: 'Latency Saved', value: '176 ms (~59% faster)' },
      ],
    },
    assumptionsNote:
      'Assumes TLS 1.3 (1 RTT) rather than legacy TLS 1.2 (2 RTT) and an already-warm persistent backbone connection between edge PoP and origin.',
    challengeIds: ['w1-c4a-tcp-udp-tls-knowledge', 'w1-c4b-realtime-transport-scenario'],
  },
];
