import type { SdLessonDefinition } from '@dp/shared';

export const WORLD1_LESSONS_PART2: readonly SdLessonDefinition[] = [
  {
    id: 'w1-http-fundamentals',
    worldId: 'world-1-foundations',
    moduleId: 'w1-m2-protocols',
    order: 5,
    title: 'HTTP, HTTPS, REST & RPC Explained Step by Step',
    summary:
      'Learn what an HTTP message looks like inside, how status codes and idempotency work, how HTTP/1.1, HTTP/2, and HTTP/3 differ, and when to pick REST vs. gRPC.',
    zeroKnowledgeSummary:
      'HTTP is the standard text/binary envelope browsers and APIs use to ask for or update data (like `GET /orders/42`), returning status codes like `200 OK` or `404 Not Found`; HTTPS adds TLS encryption around it.',
    analogy: {
      title: 'Standardized Postal Forms (HTTP/REST) vs. Internal Pneumatic Tubes (gRPC)',
      story:
        'Imagine sending a public letter to any business in the country: everyone understands a standard envelope with a verb ("READ" vs "CREATE"), a destination address (`/orders/42`), and a return slip (`200 Delivered` or `404 Unknown`). That universal readability is HTTP + REST. Inside one busy warehouse, however, automated stations use compact binary canisters shot through pneumatic tubes (gRPC/Protobuf) because speed and strict slot sizes matter more than human readability.',
      mapping: [
        { everyday: 'Action written on envelope (Read / Create / Delete)', engineering: 'HTTP Method (GET / POST / DELETE)' },
        { everyday: 'Return stamp (`Delivered` vs `Missing`)', engineering: 'HTTP Status Code (200 / 201 / 404 / 503)' },
        { everyday: 'Human-readable paper form', engineering: 'REST + JSON payload' },
        { everyday: 'Compact warehouse pneumatic canister', engineering: 'gRPC + Protobuf binary payload' },
      ],
    },
    glossary: [
      {
        term: 'HTTP (Hypertext Transfer Protocol)',
        plainDefinition: 'The request-response protocol that structures web and API messages into a method, URL path, headers, and optional body.',
        example: '`GET /api/products HTTP/1.1`',
      },
      {
        term: 'HTTP Status Code',
        plainDefinition: 'A 3-digit number telling the client whether a request succeeded (`2xx`), was invalid (`4xx`), or failed on the server (`5xx`).',
        example: '`201 Created`, `401 Unauthorized`, `429 Too Many Requests`, `503 Service Unavailable`.',
      },
      {
        term: 'Idempotency',
        plainDefinition: 'An operation you can safely repeat multiple times without causing extra side effects beyond the first time.',
        example: 'Clicking "Pay $20" twice with an `Idempotency-Key` only charges your card once.',
      },
      {
        term: 'REST (Representational State Transfer)',
        plainDefinition: 'An API style built around URL nouns (`/users/7/orders`) and standard HTTP verbs + JSON.',
        example: '`POST /orders` creates an order; `GET /orders/7` reads it.',
      },
      {
        term: 'gRPC / RPC',
        plainDefinition: 'A high-speed Remote Procedure Call framework using compact binary Protobuf schemas over HTTP/2.',
        example: 'Calling `BillingService.ChargeCard(req)` between internal microservices.',
      },
    ],
    difficulty: 'junior',
    estimatedMinutes: 22,
    prerequisites: ['w1-tcp-udp-tls'],
    skills: ['networking', 'architecture'],
    learningObjectives: [
      'Read a raw HTTP request and response (method, headers, status code, JSON body) from scratch.',
      'Explain why idempotency matters when clients retry timed-out requests.',
      'Compare HTTP/1.1, HTTP/2, and HTTP/3, and choose cleanly between REST/JSON and gRPC.',
    ],
    contentVersion: 2,
    xpReward: 60,
    sections: [
      {
        id: 'overview',
        heading: '1. Anatomy of an HTTP Request & Response',
        kind: 'overview',
        body: 'Once TCP and TLS establish a secure pipe, HTTP defines the language spoken inside that pipe. Every HTTP call consists of two simple messages: a Request from client to server, and a Response from server to client.',
        paragraphs: [
          'A Request has a Method (`GET`, `POST`, `PUT`, `DELETE`), a Path (`/orders/42`), Metadata Headers (`Authorization`, `Content-Type`), and an optional JSON Body. A Response sends back a 3-digit Status Code (`200`, `404`, `500`), Response Headers (`Cache-Control`), and an optional Body.',
          'Status code families make automation work: `2xx` = success, `3xx` = redirect, `4xx` = caller error (fix your input or auth—do not blindly retry!), `5xx` = server error (safe to retry with backoff if idempotent).',
        ],
        codeExample: {
          language: 'text',
          title: 'Inside a Real HTTP Request & Response',
          code: '--- REQUEST ---\nPOST /api/orders HTTP/2\nHost: api.example.com\nAuthorization: Bearer eyJhbGci...\nIdempotency-Key: req-9f81c2\nContent-Type: application/json\n\n{"sku": "book-101", "quantity": 1}\n\n--- RESPONSE ---\nHTTP/2 201 Created\nContent-Type: application/json\n\n{"orderId": "ord_42", "status": "confirmed"}',
        },
      },
      {
        id: 'why-it-exists',
        heading: '2. Why HTTP Versions Evolved (1.1 -> 2 -> 3)',
        kind: 'why-it-exists',
        body: 'HTTP/1.1 (1997) sent plain text and could only wait on one active request per connection cleanly, forcing browsers to open ~6 parallel TCP connections per domain. Modern pages and microservice backends send dozens of concurrent calls, driving HTTP/2 multiplexing and HTTP/3 over QUIC.',
      },
      {
        id: 'problem-solved',
        heading: '3. Problems Solved by HTTP/2, HTTP/3, and Idempotency',
        kind: 'problem-solved',
        body: 'Modern HTTP versions and idempotency solve three concrete production pain points:',
        bullets: [
          'HTTP/2 Multiplexing: Sends dozens of concurrent requests/responses simultaneously over ONE TCP+TLS connection using binary frames and header compression.',
          'HTTP/3 (QUIC over UDP): Solves TCP head-of-line blocking—if one packet drops, only that single logical stream pauses while other streams finish normally.',
          'Idempotency Keys: Solves double-charging when a mobile user hits "Pay" in an elevator, times out, and retries the exact same request.',
        ],
        quickCheck: {
          id: 'qc-http-status',
          question: 'A user sends a `POST /orders` request without a valid login token. What status code should the API return?',
          options: [
            '`200 OK` with `{"error": "not logged in"}`',
            '`401 Unauthorized` so clients, load balancers, and monitors immediately know authentication failed',
            '`500 Internal Server Error`',
          ],
          answerIndex: 1,
          explanation:
            'Returning semantic status codes like `401` lets monitoring avoid false server-crash alerts and tells clients not to blindly retry without logging in.',
        },
      },
      {
        id: 'mechanics',
        heading: '4. Step-by-Step: REST vs. gRPC Mechanics',
        kind: 'mechanics',
        body: 'Two dominant API styles sit on top of HTTP: REST (Resource-oriented) and gRPC (Action/Procedure-oriented).',
        stepByStep: [
          {
            stepTitle: 'REST Style (Public & Browser-Friendly)',
            detail: 'Models nouns as URLs (`/users/5/orders`), uses HTTP verbs (`GET`, `POST`, `PATCH`, `DELETE`), exchanges human-readable JSON, and works natively with curl, browsers, and CDNs.',
          },
          {
            stepTitle: 'gRPC Style (High-Speed Internal Microservices)',
            detail: 'Defines strict `.proto` contracts (`ChargeCard(ChargeRequest) returns (ChargeReply)`), encodes payloads into compact binary Protobuf over HTTP/2, and supports bidirectional streaming.',
          },
        ],
        comparisonTable: {
          caption: 'HTTP/1.1 vs. HTTP/2 vs. HTTP/3 & REST vs. gRPC',
          columns: ['Protocol / Style', 'Transport', 'Strengths', 'Limitations'],
          rows: [
            ['HTTP/1.1', 'TCP', 'Simple text, universal proxy support', '6 connections/origin; slow head-of-line queue'],
            ['HTTP/2', 'TCP', '1 connection multiplexed; binary framing', 'Lost TCP packet stalls all streams'],
            ['HTTP/3', 'QUIC (UDP)', 'Zero cross-stream stall on packet loss', 'Some strict firewalls block UDP/443'],
            ['REST / JSON', 'HTTP/1.1–3', 'Human-readable, browser & CDN native', 'Larger JSON payloads; looser schemas'],
            ['gRPC / Protobuf', 'HTTP/2', '3–10x smaller binary payloads; strict IDL', 'Needs proxy for browsers; L7 LB required'],
          ],
        },
      },
      {
        id: 'when-to-use',
        heading: '5. When to Use REST vs. gRPC',
        kind: 'when-to-use',
        body: 'Expose HTTPS REST/JSON at your public edge for browsers, mobile apps, and external developers where easy debugging and HTTP caching shine. Use gRPC internally between backend services when throughput, streaming, and strict cross-team contracts matter.',
      },
      {
        id: 'when-not-to-use',
        heading: '6. When NOT to Use Raw gRPC or `GET` for Mutations',
        kind: 'when-not-to-use',
        body: 'Avoid forcing external web browsers to speak raw gRPC directly without a REST/gRPC-Web gateway, and NEVER use `GET` to create, charge, or delete data—web crawlers, link pre-fetchers, and proxies assume `GET` is read-only and safe to repeat!',
      },
      {
        id: 'trade-offs',
        heading: '7. Trade-offs & L7 Load Balancing',
        kind: 'trade-offs',
        body: 'Multiplexed HTTP/2 connections stay open for minutes to one backend IP. A simple L4 (TCP-level) load balancer pins ALL requests on that HTTP/2 connection to a single backend instance! Using an L7 (HTTP-aware) load balancer inspects each request/stream and spreads traffic evenly across all healthy servers.',
        quickCheck: {
          id: 'qc-http2-lb',
          question: 'Why does an L4 (TCP-only) load balancer fail to balance 1,000 gRPC calls sent over one persistent HTTP/2 connection?',
          options: [
            'L4 load balancers only route at TCP connection open time, so all 1,000 multiplexed streams go to the same backend server.',
            'gRPC disables TLS automatically on L4 load balancers.',
            'HTTP/2 drops packets on port 443.',
          ],
          answerIndex: 0,
          explanation:
            'Because HTTP/2 reuses one TCP socket for many streams, you need an L7 (application-aware) load balancer or client-side balancing to distribute individual RPCs.',
        },
      },
      {
        id: 'operations',
        heading: '8. Operational Implications',
        kind: 'operations',
        body: 'Always attach explicit request timeouts and retry rules only on idempotent methods (`GET`, `PUT`, or `POST` carrying an `Idempotency-Key`). Set `Cache-Control` headers cleanly so static public endpoints can be cached safely while private user data is never cached by shared proxies.',
      },
      {
        id: 'mistakes',
        heading: '9. Common Engineering Mistakes',
        kind: 'mistakes',
        body: 'Watch for these recurring bugs in backend designs:',
        bullets: [
          'Using `GET /delete-account?id=5` instead of `DELETE /accounts/5` or `POST`.',
          'Returning `200 OK` for failures with `{ "ok": false }`, breaking load balancer health checks and retry logic.',
          'Omitting idempotency keys on `POST /payments` endpoints.',
        ],
      },
      {
        id: 'interview-signals',
        heading: '10. How It Appears in System Design Interviews',
        kind: 'interview-signals',
        body: 'Strong candidates specify HTTPS REST at the public API Gateway, gRPC internally where high QPS justifies it, L7 load balancing, and `Idempotency-Key` headers on write endpoints.',
      },
    ],
    diagrams: [
      {
        id: 'diag-http-gateway-grpc',
        title: 'External HTTPS REST + Internal gRPC Boundary',
        caption: 'API Gateway terminates public HTTPS/REST and translates to L7-balanced internal gRPC.',
        width: 760,
        height: 210,
        nodes: [
          { id: 'client', label: 'Web / Mobile', sublabel: 'HTTP/2 + JSON', kind: 'client', x: 25, y: 85 },
          { id: 'gw', label: 'API Gateway', sublabel: 'L7 Proxy + TLS', kind: 'api-gateway', x: 245, y: 85 },
          { id: 'svc1', label: 'Orders Service', sublabel: 'gRPC / Protobuf', kind: 'server', x: 485, y: 30 },
          { id: 'svc2', label: 'Payments Service', sublabel: 'gRPC / Idempotent', kind: 'server', x: 485, y: 140 },
        ],
        edges: [
          { from: 'client', to: 'gw', label: 'HTTPS REST', bidirectional: true },
          { from: 'gw', to: 'svc1', label: 'HTTP/2 gRPC', bidirectional: true },
          { from: 'gw', to: 'svc2', label: 'HTTP/2 gRPC', bidirectional: true },
        ],
      },
    ],
    practicalExample: {
      title: 'Mobile Checkout Over Lossy 4G Network',
      scenario:
        'A user loads a product page requiring 12 API/asset fetches over a mobile link experiencing 2% packet loss.',
      walkthrough: [
        'With HTTP/1.1, requests queue across 6 TCP connections, incurring multiple slow-start penalties and stalls.',
        'With HTTP/2, all 12 streams share 1 TLS connection, cutting handshakes—yet one lost TCP packet pauses all 12 streams briefly.',
        'With HTTP/3 (QUIC), packet loss on stream #3 only delays stream #3 while the remaining 11 deliver immediately.',
      ],
      metrics: [
        { label: 'HTTP/1.1 Handshakes', value: '6 TCP + 6 TLS' },
        { label: 'HTTP/2 Handshakes', value: '1 TCP + 1 TLS' },
        { label: 'HTTP/3 Handshake', value: '1 QUIC / 0-RTT resume' },
      ],
    },
    assumptionsNote:
      'Assumes edge CDN/LB supports QUIC (UDP/443). Restrictive firewalls blocking UDP/443 automatically fall back to HTTP/2 over TCP.',
    challengeIds: ['w1-c3-protocol-selection', 'w1-c4-rest-vs-grpc-tradeoff'],
  },
  {
    id: 'w1-latency-throughput',
    worldId: 'world-1-foundations',
    moduleId: 'w1-m3-performance',
    order: 6,
    title: 'Latency, Throughput & Bandwidth — With Step-by-Step Math',
    summary:
      'Build rock-solid intuition for latency vs. throughput vs. bandwidth, learn why averages lie compared to p95/p99 percentiles, and walk through capacity estimation math from scratch.',
    zeroKnowledgeSummary:
      'Latency is how fast ONE request finishes (ms), Throughput is how many requests finish per second (req/s), and Bandwidth is how wide the network pipe is (Mbps).',
    analogy: {
      title: 'Cars on a Highway',
      story:
        'Imagine driving from City A to City B. How many minutes YOUR car takes is Latency. How many cars cross the toll booth per hour is Throughput. How many lanes wide the asphalt highway is (maximum possible traffic) is Bandwidth. Adding 8 lanes (more bandwidth) lets more cars through per hour (higher throughput), yet it does NOT let a single car break the speed limit to cut travel time in half!',
      mapping: [
        { everyday: 'Minutes for one car to finish the trip', engineering: 'Latency (milliseconds per request)' },
        { everyday: 'Cars crossing the finish line per hour', engineering: 'Throughput (Requests Per Second / RPS)' },
        { everyday: 'Number of highway lanes (max capacity)', engineering: 'Bandwidth (Mbps / Gbps)' },
        { everyday: 'Slowest 1% of cars stuck behind an accident', engineering: 'p99 Tail Latency' },
      ],
    },
    glossary: [
      {
        term: 'Latency',
        plainDefinition: 'The time elapsed from sending a single request until the response arrives (measured in ms).',
        example: 'An API call returning in 45 ms.',
      },
      {
        term: 'Throughput (RPS / QPS)',
        plainDefinition: 'How many requests or queries a system completes every second.',
        example: 'Handling 500 requests per second (`500 req/s`).',
      },
      {
        term: 'Percentile (`p50`, `p95`, `p99`)',
        plainDefinition: 'The speed threshold met by X% of requests when sorted fastest to slowest.',
        example: '`p99 = 120 ms` means 99% of requests finished in <= 120 ms, and the slowest 1% took > 120 ms.',
      },
      {
        term: 'Bandwidth',
        plainDefinition: 'Maximum data volume a network link can transmit per second (often in Megabits/sec `Mbps`, where 8 bits = 1 byte).',
        example: '1,000 Mbps (1 Gbps) = 125 MB/s maximum.',
      },
      {
        term: 'Little’s Law',
        plainDefinition: 'A simple rule: Concurrent in-flight requests = Arrival Rate (RPS) × Average Response Time (seconds).',
        example: '500 req/s taking 0.2s each = 100 requests active simultaneously.',
      },
    ],
    difficulty: 'mid',
    estimatedMinutes: 25,
    prerequisites: ['w1-http-fundamentals'],
    skills: ['scalability', 'networking'],
    learningObjectives: [
      'Distinguish latency, throughput, and bandwidth using concrete units.',
      'Explain why averages hide severe tail latency (`p95`/`p99`) and how parallel fan-out amplifies tail delays.',
      'Calculate average RPS, peak RPS, and egress bandwidth in `MB/s` and `Mbps` step by step.',
    ],
    contentVersion: 2,
    xpReward: 70,
    sections: [
      {
        id: 'overview',
        heading: '1. Latency vs. Throughput vs. Bandwidth',
        kind: 'overview',
        body: 'Beginners often say "make the server faster" without specifying whether a single request feels slow (latency) or the server cannot handle enough simultaneous users (throughput). Knowing which metric is hurting dictates completely different fixes.',
      },
      {
        id: 'why-it-exists',
        heading: '2. Why "Average Latency" Lies to You',
        kind: 'why-it-exists',
        body: 'Suppose 99 users get a webpage in 10 ms, and 1 user waits 5,000 ms (5 seconds) because of a database lock. The average is ~60 ms—looking totally fine on a dashboard—while your slowest 1% of paying customers think the site is frozen!',
        paragraphs: [
          'That is why backend teams monitor percentiles: `p50` (median typical user), `p95` (slow 1-in-20 request), and `p99` (slowest 1-in-100 tail). Your busiest power users make the most clicks, so they hit `p99` almost every day.',
        ],
        quickCheck: {
          id: 'qc-p99-meaning',
          question: 'Your checkout API reports `p50 = 30ms` and `p99 = 1,800ms`. What does `p99 = 1,800ms` mean?',
          options: [
            '99% of checkout requests take at least 1,800ms.',
            '99% of requests finish in 1,800ms or less, while the slowest 1% take more than 1,800ms.',
            'Only 1 request per year takes 1,800ms.',
          ],
          answerIndex: 1,
          explanation:
            '`p99` means 99 out of every 100 requests finish within that latency, and the slowest 1% exceed it.',
        },
      },
      {
        id: 'problem-solved',
        heading: '3. Why Capacity Math Comes Before Drawing Boxes',
        kind: 'problem-solved',
        body: 'Back-of-the-envelope estimation turns vague user counts ("250,000 daily users") into concrete engineering numbers (`~350 peak req/s`, `~28 Mbps` bandwidth) in 60 seconds—so you immediately know whether 2 servers suffice or 200 servers are needed.',
      },
      {
        id: 'mechanics',
        heading: '4. Step-by-Step Capacity & Tail-Latency Formulas',
        kind: 'mechanics',
        body: 'Walk through these **4 core sizing & tail-latency formulas**. Every estimation relies on clear unit conversion and first-principles arithmetic:\n\n$$\\text{Avg RPS} = \\frac{\\text{Daily Requests}}{86{,}400}$$\n\n$$\\text{Peak RPS} = \\text{Avg RPS} \\times 3$$\n\n$$\\text{Bandwidth (Mbps)} = \\text{Throughput (MB/s)} \\times 8$$\n\n$$L = \\lambda \\times W$$',
        stepByStep: [
          {
            stepTitle: 'Step 1: Daily Requests -> Average RPS',
            detail: 'A day has `24 × 60 × 60 = 86,400` seconds (often approximated as `$10^5$` in quick interviews). Divide daily requests by `86,400` to obtain sustained **Average RPS**.',
          },
          {
            stepTitle: 'Step 2: Average RPS -> Peak RPS',
            detail: 'Real traffic spikes around business hours, launches, and evening peaks. Multiply sustained RPS by a **Peak Factor** (typically `3x`, or `5x` for spiky workloads).',
          },
          {
            stepTitle: 'Step 3: Peak RPS -> Network Bandwidth (Bits vs. Bytes)',
            detail: 'Compute payload egress as `Peak RPS × Payload (KB)`, divide by `1,000` to reach `MB/s`, and multiply by `8` (`1 Byte = 8 Bits`) to get network **Mbps**.',
          },
          {
            stepTitle: 'Step 4: Parallel Fan-Out Tail Amplification',
            detail: 'If 1 user page triggers `$N$` downstream services in parallel, user latency equals the slowest leg: `$P(\\text{slow}) = 1 - (1 - p)^N$`. Even at `$p = 1\\%$` (`p99`) across `$N = 20$` calls, `$1 - 0.99^{20} \\approx 18.2\\%$` of requests hit slow tail latency!',
          },
        ],
        comparisonTable: {
          caption: 'Quick Mental Reference Conversions',
          columns: ['Quantity', 'Exact Value', 'Mental Shortcut'],
          rows: [
            ['Seconds in 1 day', '86,400 s', '~100,000 s (10^5)'],
            ['1 Megabyte (MB) in bits', '8 Megabits (Mb)', 'Multiply MB/s × 8 = Mbps'],
            ['1,000 req/s over 1 day', '86.4M requests/day', '~100M requests/day'],
          ],
        },
        codeExample: {
          language: 'text',
          title: 'Worked Capacity Math From Scratch',
          code: 'Given: 10,000,000 requests/day, 10 KB response, 3x peak\n1) Avg RPS   = 10,000,000 / 86,400 = 115.7 req/s\n2) Peak RPS  = 115.7 × 3           = 347.2 req/s\n3) Egress/s  = 347.2 × 10 KB       = 3,472 KB/s = 3.47 MB/s\n4) In Mbps   = 3.47 MB/s × 8 bits  = 27.8 Mbps (tiny compared to a 1,000 Mbps NIC!)',
        },
      },
      {
        id: 'when-to-use',
        heading: '5. Optimizing Latency vs. Throughput',
        kind: 'when-to-use',
        body: 'Optimize Latency for interactive flows (checkout, autocomplete) via caching, DB indexes, and nearby edge nodes. Optimize Throughput for background batch jobs (analytics, video encoding) via batching and compression.',
      },
      {
        id: 'when-not-to-use',
        heading: '6. When NOT to Run Servers at 95–100% Utilization',
        kind: 'when-not-to-use',
        body: 'Queueing theory (`M/M/1` model) shows wait times blow up non-linearly as server utilization `$u$` approaches `100%` (`$u \\to 1$`):\n\n$$\\text{Queue Wait} \\propto \\frac{1}{1 - u}$$\n\nAt `$u = 50\\%$`, the multiplier is `2x`; at `$u = 95\\%$`, wait jumps to **`20x`**! Keep sustained peak CPU around `50–70%` so traffic spikes do not trigger cascading timeouts.',
      },
      {
        id: 'trade-offs',
        heading: '7. Batching vs. Interactive Responsiveness',
        kind: 'trade-offs',
        body: 'Grouping 100 writes into one batch increases database throughput dramatically, yet forces the first item in the batch to wait until the batch fills—trading higher latency for higher throughput.',
        quickCheck: {
          id: 'qc-bits-bytes',
          question: 'An API pushes `10 MB/s` of JSON responses. How much network bandwidth is that in `Mbps`?',
          options: [
            '`10 Mbps` (MB and Mb are identical)',
            '`80 Mbps` (because 1 Byte = 8 Bits)',
            '`1.25 Mbps` (divide by 8)',
          ],
          answerIndex: 1,
          explanation:
            'Network links are rated in bits per second (`Mbps`), while file/payload sizes are in bytes (`MB`). Multiplying `10 MB/s × 8 = 80 Mbps`.',
        },
      },
      {
        id: 'operations',
        heading: '8. Operational Implications',
        kind: 'operations',
        body: 'Always track `p95` and `p99` per endpoint (do not mix fast `/health` checks with slow `/search` endpoints into one global chart), and alert when DB connection pool wait time rises.',
      },
      {
        id: 'mistakes',
        heading: '9. Common Engineering Mistakes',
        kind: 'mistakes',
        body: 'Watch out for these recurring performance traps:',
        bullets: [
          'Forgetting the ×8 conversion between `MB/s` and `Mbps`.',
          'Adding more worker threads when the database is already saturated (worsens queueing).',
          'Checking latency only on an empty local dev database with 10 rows.',
        ],
      },
      {
        id: 'interview-signals',
        heading: '10. How It Appears in System Design Interviews',
        kind: 'interview-signals',
        body: 'Write down your assumptions cleanly ("10M req/day ÷ 86,400 ≈ 116 avg RPS, 3x peak ≈ 350 RPS"), attach explicit units to every result, and state whether CPU, memory, DB I/O, or network bandwidth is the tightest constraint.',
      },
    ],
    diagrams: [
      {
        id: 'diag-fanout-tail',
        title: 'Tail Latency Amplification in Fan-Out Calls',
        caption: 'A single slow downstream shard delays the entire aggregated user response.',
        width: 760,
        height: 220,
        nodes: [
          { id: 'client', label: 'Client', sublabel: 'Waits for slowest', kind: 'client', x: 20, y: 85 },
          { id: 'agg', label: 'API Aggregator', sublabel: 'Parallel fan-out', kind: 'server', x: 240, y: 85 },
          { id: 's1', label: 'Shard A', sublabel: '12 ms (p50)', kind: 'database', x: 520, y: 15 },
          { id: 's2', label: 'Shard B', sublabel: '14 ms (p50)', kind: 'database', x: 520, y: 85 },
          { id: 's3', label: 'Shard C (GC Pause)', sublabel: '420 ms (p99!)', kind: 'database', x: 520, y: 155 },
        ],
        edges: [
          { from: 'client', to: 'agg', label: '425 ms total', bidirectional: true },
          { from: 'agg', to: 's1', label: '12 ms' },
          { from: 'agg', to: 's2', label: '14 ms' },
          { from: 'agg', to: 's3', label: '420 ms', dashed: true },
        ],
      },
    ],
    practicalExample: {
      title: 'Sizing a Read-Heavy Content Feed API',
      scenario:
        'A platform has 500,000 daily active users, each averaging 40 feed reads/day with an average JSON payload of 25 KB.',
      walkthrough: [
        'Daily Volume: `$500{,}000 \\times 40 = 20{,}000{,}000$` requests/day.',
        'Average & Peak RPS: `$20{,}000{,}000 / 86{,}400 \\approx 231\\text{ req/s}$`, so `3x` Peak is `$231 \\times 3 \\approx 694\\text{ req/s}$`.',
        'Peak Egress Bandwidth: `$694\\text{ req/s} \\times 25\\text{ KB} = 17.35\\text{ MB/s}$`, which equals `$17.35 \\times 8 \\approx 139\\text{ Mbps}$`.',
        'Little’s Law (`$L = \\lambda \\times W$`): At `50 ms` (`$0.05\\text{ s}$`) latency, `$L = 694 \\times 0.05 \\approx 35$` concurrent in-flight requests.',
      ],
      metrics: [
        { label: 'Average RPS', value: '~231 req/s' },
        { label: 'Peak RPS (3x)', value: '~694 req/s' },
        { label: 'Peak Egress', value: '~17.35 MB/s (~139 Mbps)' },
        { label: 'In-Flight Concurrency', value: '~35 requests' },
      ],
    },
    assumptionsNote:
      'Back-of-the-envelope calculations use decimal SI units (1 MB = 1,000 KB) and a uniform 3x peak factor; always state your assumptions aloud.',
    challengeIds: ['w1-c5-percentiles-knowledge', 'w1-c6-qps-bandwidth-estimation'],
  },
  {
    id: 'w1-scaling',
    worldId: 'world-1-foundations',
    moduleId: 'w1-m4-scaling',
    order: 7,
    title: 'Vertical vs. Horizontal Scaling & Stateless Services',
    summary:
      'Learn from zero how Load Balancers spread traffic across multiple servers, why buying a bigger machine hits limits, and why moving sessions out of server RAM is mandatory.',
    zeroKnowledgeSummary:
      'Vertical scaling buys a bigger computer; horizontal scaling adds more computers behind a Load Balancer—which only works cleanly when servers are "stateless" (keeping shared login sessions and uploads in Redis/DB/S3 instead of local RAM).',
    analogy: {
      title: 'Buying a Bigger Oven vs. Opening More Counter Lanes',
      story:
        'If a coffee shop gets busy, you can buy a giant 4-group espresso machine (Vertical Scaling)—easy at first, yet limited by shop size and catastrophic if that one machine breaks. Or you can hire 5 baristas working side by side (Horizontal Scaling) with a host directing the line (Load Balancer). For 5 baristas to work seamlessly, all customer loyalty cards must be stored in ONE shared computer register (Stateless / Externalized State)—if Barista #1 writes your points on a sticky note in her pocket, Barista #2 won’t recognize you!',
      mapping: [
        { everyday: 'One huge espresso machine', engineering: 'Vertical Scaling (more CPU/RAM on 1 server)' },
        { everyday: '5 identical baristas working in parallel', engineering: 'Horizontal Scaling (5 API replicas)' },
        { everyday: 'Host directing customers to free baristas', engineering: 'Load Balancer + Health Checks' },
        { everyday: 'Sticky note in one barista’s pocket', engineering: 'Stateful In-Memory Session (breaks scale-out!)' },
        { everyday: 'Shared central customer register', engineering: 'Externalized State in Redis / PostgreSQL' },
      ],
    },
    glossary: [
      {
        term: 'Vertical Scaling (Scale Up)',
        plainDefinition: 'Upgrading an existing server with more CPU cores, RAM, or faster SSDs.',
        example: 'Upgrading a database VM from 4 vCPU / 16 GB RAM to 32 vCPU / 128 GB RAM.',
      },
      {
        term: 'Horizontal Scaling (Scale Out)',
        plainDefinition: 'Running multiple identical server instances side by side to share traffic.',
        example: 'Running 4 Node.js API containers behind an AWS Application Load Balancer.',
      },
      {
        term: 'Load Balancer',
        plainDefinition: 'A traffic router that sits in front of multiple servers, checks which ones are healthy, and spreads requests across them.',
        example: 'Nginx, HAProxy, Envoy, or cloud ALB routing requests via Round Robin.',
      },
      {
        term: 'Stateless Service',
        plainDefinition: 'A backend server that stores zero permanent user/session data in its own RAM or local disk, so any instance can handle any request.',
        example: 'An API server reading session data from Redis instead of a local JavaScript `Map`.',
      },
      {
        term: 'Sticky Sessions',
        plainDefinition: 'Forcing a Load Balancer to send the same user back to the exact same server instance (usually a fragile band-aid).',
        example: 'Routing cookie `SERVERID=node2` only to Node 2, which loses state if Node 2 reboots.',
      },
    ],
    difficulty: 'mid',
    estimatedMinutes: 22,
    prerequisites: ['w1-latency-throughput'],
    skills: ['scalability', 'architecture', 'caching'],
    learningObjectives: [
      'Compare vertical vs. horizontal scaling across cost, hardware ceilings, and high availability.',
      'Explain how Load Balancers distribute requests and evict crashed nodes via health checks.',
      'Explain why in-memory sessions or local disk uploads fail when running >1 server, and how to externalize state.',
    ],
    contentVersion: 2,
    xpReward: 70,
    sections: [
      {
        id: 'overview',
        heading: '1. Scale Up vs. Scale Out From First Principles',
        kind: 'overview',
        body: 'When one server starts hitting 80%+ CPU or running out of memory, engineers have two fundamental directions to grow: make that single computer stronger (Vertical Scaling), or add more computers and split the traffic (Horizontal Scaling).',
      },
      {
        id: 'why-it-exists',
        heading: '2. Why Statelessness Is the Ticket to Horizontal Scaling',
        kind: 'why-it-exists',
        body: 'Suppose a user logs in and Server #1 saves `session_abc -> Alice` inside Server #1’s own memory. Five seconds later, the Load Balancer sends Alice’s next click (`GET /profile`) to Server #2. Server #2 checks its memory, finds nothing, and kicks Alice out with `401 Unauthorized`!',
        paragraphs: [
          'Making servers stateless fixes this cleanly: move every piece of shared state out of local server memory/disk into shared external stores.',
        ],
      },
      {
        id: 'problem-solved',
        heading: '3. Where Every Type of State Belongs',
        kind: 'problem-solved',
        body: 'Once state lives externally, any API server instance becomes completely disposable and interchangeable:',
        bullets: [
          'Login sessions & rate-limit counters -> Redis (shared in-memory store with TTL) or signed stateless JWTs.',
          'Core user accounts & orders -> Shared PostgreSQL / relational database.',
          'User-uploaded images & PDFs -> Object Storage (S3 / GCS), never local `./uploads/` folders.',
          'Scheduled cron jobs -> A dedicated job queue/worker rather than running `setInterval` inside all 10 web replicas.',
        ],
      },
      {
        id: 'mechanics',
        heading: '4. Step-by-Step: How Load Balancing & Stateless Scale-Out Work',
        kind: 'mechanics',
        body: 'Follow how traffic flows through a horizontally scaled backend:',
        stepByStep: [
          {
            stepTitle: '1. Clients Connect to One Public Endpoint',
            detail: 'Users only know `api.example.com`, which points to the Load Balancer—never individual backend IPs.',
          },
          {
            stepTitle: '2. Load Balancer Picks a Healthy Backend Server',
            detail: 'Using Round Robin (1 -> 2 -> 3 -> 1) or Least Connections, the LB forwards the request to a server passing periodic `/health` checks.',
          },
          {
            stepTitle: '3. Any Replica Fetches State Externally',
            detail: 'Whichever replica receives the request verifies the session in Redis and queries PostgreSQL, returning the exact same result.',
          },
        ],
        comparisonTable: {
          caption: 'Vertical Scaling vs. Horizontal Scaling',
          columns: ['Dimension', 'Vertical (Scale Up)', 'Horizontal (Scale Out)'],
          rows: [
            ['Code changes required', 'Zero (usually)', 'Must keep app tier stateless'],
            ['Upper limit', 'Bounded by largest available hardware', 'Virtually unlimited for stateless tiers'],
            ['Single Point of Failure', 'Yes — 1 box crashing = total outage', 'No — healthy nodes absorb traffic'],
            ['Best suited for', 'Early startups & single-primary DBs', 'Web/API tiers, workers, read replicas'],
          ],
        },
        quickCheck: {
          id: 'qc-stateless-bug',
          question: 'You scale an API from 1 pod to 3 pods using Round Robin, and suddenly ~66% of logged-in requests fail with 401. What is the most likely cause?',
          options: [
            'The Load Balancer is encrypting cookies wrong.',
            'Login sessions are still stored inside each pod’s local RAM instead of a shared store like Redis.',
            'PostgreSQL does not allow 3 servers to connect.',
          ],
          answerIndex: 1,
          explanation:
            'With 3 pods, 2 out of 3 (66.7%) follow-up requests land on pods that don’t have the login session in local RAM!',
        },
      },
      {
        id: 'when-to-use',
        heading: '5. When to Scale Vertically First vs. Horizontally',
        kind: 'when-to-use',
        body: 'For the API/web layer, run at least 2 stateless replicas across 2 Availability Zones immediately in production so deploys and crashes never take the app offline. For PostgreSQL, scale vertically first (plus read replicas and a connection pooler) before ever considering complex multi-writer sharding.',
      },
      {
        id: 'when-not-to-use',
        heading: '6. When NOT to Use Sticky Sessions or Premature Sharding',
        kind: 'when-not-to-use',
        body: 'Avoid sticky sessions for regular HTTP APIs—if one node crashes or deploys, every user pinned to it gets logged out, and heavy users overload single nodes. Equally, never shard a database across 16 shards if one vertical primary comfortably runs at 25% CPU.',
      },
      {
        id: 'trade-offs',
        heading: '7. The Hidden Database Connection Bottleneck',
        kind: 'trade-offs',
        body: 'Scaling out from 2 API servers to 40 API servers multiplies database connections by 20×! Because PostgreSQL allocates memory per connection, opening 2,000 direct connections can crash the database. Placing a connection pooler (like PgBouncer) in front of PostgreSQL solves this cleanly.',
        quickCheck: {
          id: 'qc-sticky-vs-redis',
          question: 'Why is externalizing sessions into Redis usually better than enabling sticky sessions on the Load Balancer?',
          options: [
            'Sticky sessions do not work over HTTPS.',
            'Redis allows true zero-downtime rolling restarts and avoids overloading one server with heavy users.',
            'Redis automatically scales PostgreSQL writes.',
          ],
          answerIndex: 1,
          explanation:
            'With Redis, any server can serve any user seamlessly—even when individual API containers restart or auto-scale.',
        },
      },
      {
        id: 'operations',
        heading: '8. Operational Implications',
        kind: 'operations',
        body: 'Configure graceful shutdown (`SIGTERM` -> stop accepting new requests -> finish in-flight requests -> exit) and readiness probes so the Load Balancer drains traffic cleanly before terminating an instance during deploys.',
      },
      {
        id: 'mistakes',
        heading: '9. Common Engineering Mistakes',
        kind: 'mistakes',
        body: 'Watch out for hidden local state that breaks when scaling past 1 server:',
        bullets: [
          'Saving user-uploaded images to local container disk (`./uploads/`), which disappears on redeploy and differs per replica.',
          'Running cron timers inside the API server process, causing duplicate emails/invoices across N replicas.',
          'Scaling API pods to 50 without configuring DB connection pool limits.',
        ],
      },
      {
        id: 'interview-signals',
        heading: '10. How It Appears in System Design Interviews',
        kind: 'interview-signals',
        body: 'Whenever you draw multiple API boxes behind a Load Balancer, immediately say: "The API tier is stateless—sessions live in Redis, files live in Object Storage, and a connection pooler protects the database."',
      },
    ],
    diagrams: [
      {
        id: 'diag-stateless-scale',
        title: 'Stateless Horizontal Scaling with External State',
        caption: 'Any API instance can serve any request because sessions, records, and blobs live externally.',
        width: 760,
        height: 240,
        nodes: [
          { id: 'client', label: 'Clients', kind: 'client', x: 20, y: 95 },
          { id: 'lb', label: 'Load Balancer', sublabel: 'Round Robin / Health', kind: 'load-balancer', x: 170, y: 95 },
          { id: 'app1', label: 'API Node 1', sublabel: 'Stateless', kind: 'server', x: 370, y: 25 },
          { id: 'app2', label: 'API Node 2', sublabel: 'Stateless', kind: 'server', x: 370, y: 165 },
          { id: 'redis', label: 'Redis', sublabel: 'Sessions / Rate Limit', kind: 'cache', x: 590, y: 25 },
          { id: 'pg', label: 'PostgreSQL', sublabel: 'Persistent State', kind: 'database', x: 590, y: 105 },
          { id: 's3', label: 'Object Storage', sublabel: 'Uploads / Blobs', kind: 'storage', x: 590, y: 185 },
        ],
        edges: [
          { from: 'client', to: 'lb', label: 'HTTPS' },
          { from: 'lb', to: 'app1' },
          { from: 'lb', to: 'app2' },
          { from: 'app1', to: 'redis' },
          { from: 'app2', to: 'redis' },
          { from: 'app1', to: 'pg' },
          { from: 'app2', to: 'pg' },
          { from: 'app2', to: 's3' },
        ],
      },
    ],
    practicalExample: {
      title: 'Why an App Broke Immediately After Adding a Second Replica',
      scenario:
        'A startup ran 1 Node.js instance with `express-session` MemoryStore. After scaling to 3 instances behind an ALB, 66% of authenticated API calls returned 401 Unauthorized.',
      walkthrough: [
        'User logs in on Node 1 -> session ID stored only in Node 1’s local RAM.',
        'Next request lands on Node 2 via Round Robin -> Node 2 has no record of the session ID and returns 401.',
        'Moving session storage to a shared Redis instance drops 401 errors to 0% immediately.',
      ],
      metrics: [
        { label: '1 Replica Auth Errors', value: '0%' },
        { label: '3 Replicas + Local RAM', value: '~66.7% 401 errors' },
        { label: '3 Replicas + Redis', value: '0% 401 errors' },
      ],
    },
    assumptionsNote:
      'Assumes uniform round-robin traffic across 3 replicas without sticky-session cookies.',
    challengeIds: ['w1-c7-stateless-session-failure', 'w1-c8-scaling-strategy-tradeoff'],
  },
  {
    id: 'w1-availability-reliability',
    worldId: 'world-1-foundations',
    moduleId: 'w1-m5-reliability',
    order: 8,
    title: 'Availability, Reliability & Eliminating Single Points of Failure',
    summary:
      'Master uptime nines and downtime budgets from scratch, calculate series vs. parallel redundancy, distinguish Availability Zones, and prepare for the World 1 Boss Challenge.',
    zeroKnowledgeSummary:
      'Availability is how often your system stays online (like 99.9% = ~8.7 hours/year downtime); Reliability is whether it works accurately without losing data—achieved by removing Single Points of Failure across independent Availability Zones.',
    analogy: {
      title: 'Two Engines on an Airplane vs. Two Identical Batteries Wired Through One Fuse',
      story:
        'An airplane with two independent engines can still land safely if one engine fails—that is true parallel redundancy. Putting 6 spare batteries inside a flashlight that all run through ONE single frayed switch still leaves you in the dark when that one switch breaks—that switch is a Single Point of Failure (SPOF).',
      mapping: [
        { everyday: 'Plane stays in the air (% of flight hours)', engineering: 'Availability (Uptime % / Nines)' },
        { everyday: 'Navigation instruments give accurate altitude', engineering: 'Reliability (Correctness & durability)' },
        { everyday: 'One frayed power switch shared by 6 batteries', engineering: 'Single Point of Failure (SPOF)' },
        { everyday: 'Separate data centers with independent power', engineering: 'Availability Zones (AZ-1, AZ-2)' },
      ],
    },
    glossary: [
      {
        term: 'Availability',
        plainDefinition: 'The percentage of time a system is up and accepting requests (`MTBF / (MTBF + MTTR)`).',
        example: '99.9% ("three nines") allows ~525.6 minutes (~8.76 hours) of downtime per year.',
      },
      {
        term: 'Reliability',
        plainDefinition: 'Probability that a system behaves correctly and preserves data over time without silent bugs or corruption.',
        example: 'An ATM that is always on (100% available) yet deducts money twice is completely unreliable.',
      },
      {
        term: 'SPOF (Single Point of Failure)',
        plainDefinition: 'Any single component whose failure brings down the entire system.',
        example: 'Running 4 API servers backed by 1 un-replicated database.',
      },
      {
        term: 'MTBF / MTTR',
        plainDefinition: 'Mean Time Between Failures (how long it runs before breaking) and Mean Time To Recovery (how fast you fix/failover).',
        example: 'Automated 15-second failover shrinks MTTR from 1 hour to 15 seconds.',
      },
      {
        term: 'Availability Zone (AZ)',
        plainDefinition: 'An isolated data center cluster inside a cloud region with separate power, cooling, and networking.',
        example: '`us-east-1a` and `us-east-1b` stay independent if one building loses power.',
      },
    ],
    difficulty: 'mid',
    estimatedMinutes: 25,
    prerequisites: ['w1-scaling'],
    skills: ['reliability', 'architecture'],
    learningObjectives: [
      'Explain the difference between availability and reliability with concrete examples.',
      'Convert SLA "nines" (99% to 99.99%) into annual downtime minutes.',
      'Compute series vs. parallel availability and eliminate SPOFs across Multi-AZ topologies.',
    ],
    contentVersion: 2,
    xpReward: 75,
    sections: [
      {
        id: 'overview',
        heading: '1. Availability vs. Reliability (They Are Not Identical!)',
        kind: 'overview',
        body: 'Beginners often use **availability** and **reliability** interchangeably, yet they measure two distinct promises: **Availability** asks *"Can the system answer right now?"*, whereas **Reliability** asks *"Does it execute correctly and keep user data safe over time?"*\n\n$$\\text{Availability} = \\frac{\\text{MTBF}}{\\text{MTBF} + \\text{MTTR}}$$',
      },
      {
        id: 'why-it-exists',
        heading: '2. Why Redundancy Math Governs Real Outages',
        kind: 'why-it-exists',
        body: 'Individual commodity servers, SSDs, and network switches fail constantly. You cannot reach 99.99% uptime by polishing one server—you reach it by combining independent redundant nodes with fast health checks.',
      },
      {
        id: 'problem-solved',
        heading: '3. Spotting Weakest-Link SPOFs Before Launch',
        kind: 'problem-solved',
        body: 'Reliability math forces you to trace every single tier (DNS -> LB -> API -> DB) across physical fault domains so 10 replicas in one room do not all vanish simultaneously when one switch reboots.',
      },
      {
        id: 'mechanics',
        heading: '4. Step-by-Step: Nines Budgets, Series & Parallel Math',
        kind: 'mechanics',
        body: 'Three **probability formulas** expose the real uptime behind any architecture diagram:\n\n$$A_{\\text{series}} = A_1 \\times A_2 \\qquad A_{\\text{parallel}} = 1 - (1 - A)^n$$',
        stepByStep: [
          {
            stepTitle: '1. Downtime Budget From Nines',
            detail: 'A non-leap year has `365 × 24 × 60 = 525,600` minutes. Multiply `$(1 - A) \\times 525{,}600$`. For three nines (`$A = 99.9\\%$`), annual budget is `$0.001 \\times 525{,}600 = 525.6\\text{ min/year}$` (`~8.76 hours`).',
          },
          {
            stepTitle: '2. Series Chain (Every Component Required)',
            detail: 'When Component A **and** Component B must both stay up, availabilities multiply (`$A_{\\text{total}} = A_1 \\times A_2$`). Every extra mandatory dependency reduces total uptime.',
          },
          {
            stepTitle: '3. Parallel Redundancy (Either Component Serves)',
            detail: 'When two independent `$99.0\\%$` servers can handle traffic cleanly, an outage only occurs if **both** fail simultaneously: `$1 - (1 - 0.99)^2 = 1 - 0.0001 = 99.99\\%$`!',
          },
        ],
        comparisonTable: {
          caption: 'Availability "Nines" Annual Downtime Reference',
          columns: ['Target Availability', 'Nickname', 'Max Downtime / Year', 'Max Downtime / Month'],
          rows: [
            ['99%', 'Two Nines', '3.65 days (5,256 min)', '~7.3 hours'],
            ['99.9%', 'Three Nines', '8.76 hours (525.6 min)', '~43.8 minutes'],
            ['99.99%', 'Four Nines', '52.56 minutes', '~4.38 minutes'],
            ['99.999%', 'Five Nines', '5.26 minutes', '~26 seconds'],
          ],
        },
        quickCheck: {
          id: 'qc-series-parallel',
          question: 'You run 4 redundant API servers (effective tier uptime ~99.999%) connected to 1 un-replicated database (`99.5%` uptime). What is the system’s combined uptime?',
          options: [
            '99.999%, because the 4 API servers protect the database.',
            '~99.5% or lower, because the single un-replicated database is a series bottleneck (SPOF).',
            '100%, because 4 + 1 = 5 nodes.',
          ],
          answerIndex: 1,
          explanation:
            'In series, total availability cannot exceed the weakest mandatory single component (`0.99999 × 0.995 ≈ 99.499%`).',
        },
      },
      {
        id: 'when-to-use',
        heading: '5. Active-Active vs. Active-Passive Failover',
        kind: 'when-to-use',
        body: 'Use Active-Active across multiple AZs for stateless API tiers (every healthy node serves live traffic immediately). Use Active-Passive (Primary + Standby replica) for relational databases where a single authoritative writer keeps transactions simple and safe.',
      },
      {
        id: 'when-not-to-use',
        heading: '6. When NOT to Chase 99.999% (Five Nines)',
        kind: 'when-not-to-use',
        body: 'Each extra nine dramatically increases cloud cost and multi-region complexity. Do not build expensive active-active multi-region clusters for an internal reporting dashboard when a single-region Multi-AZ setup (99.9%–99.95%) cleanly meets business needs.',
      },
      {
        id: 'trade-offs',
        heading: '7. MTBF vs. MTTR & Standby Lag Trade-offs',
        kind: 'trade-offs',
        body: 'Focusing solely on preventing failures (MTBF) is hard; automating fast detection and failover (shrinking MTTR from 40 minutes to 20 seconds) delivers massive uptime gains. Note the DB replication trade-off: synchronous standby guarantees zero data loss on failover at slightly higher write latency; asynchronous standby is faster on writes, risking a few milliseconds of recent writes during sudden crashes.',
        quickCheck: {
          id: 'qc-az-spof',
          question: 'Why does running 6 API replicas all inside `us-east-1a` still fail during a zone power outage?',
          options: [
            'Because `us-east-1a` only allows 5 replicas.',
            'Because all 6 replicas share the same physical zone fault domain (correlated failure).',
            'Because Load Balancers cannot talk to `us-east-1a`.',
          ],
          answerIndex: 1,
          explanation:
            'Redundancy only protects you when replicas are spread across independent fault domains (at least 2 Availability Zones).',
        },
      },
      {
        id: 'operations',
        heading: '8. Operational Implications',
        kind: 'operations',
        body: 'Always reserve capacity headroom across zones: if you run across 2 AZs and 1 AZ goes down, the surviving AZ instantly receives 100% of traffic (doubling its load). Practice failover drills before incidents happen!',
      },
      {
        id: 'mistakes',
        heading: '9. Common Engineering Mistakes',
        kind: 'mistakes',
        body: 'Avoid these common availability and backup traps:',
        bullets: [
          'Deploying multiple replicas inside a single Availability Zone.',
          'Forgetting automated backups—replication protects uptime, NOT accidental `DROP TABLE` bugs!',
          'Leaving a single self-managed proxy or NAT gateway as an unmonitored SPOF.',
        ],
      },
      {
        id: 'interview-signals',
        heading: '10. World 1 Synthesis (Preparing for the Boss Challenge)',
        kind: 'interview-signals',
        body: 'You now have all the pieces for World 1’s Boss Challenge (*Design a Backend API Serving 10,000 Users*): secure HTTPS/TLS edge + L7 Load Balancer -> 2+ stateless API replicas across 2 AZs -> Redis for sessions/hot cache -> Managed Multi-AZ PostgreSQL (Primary + Standby + Connection Pooler), right-sized without unnecessary microservices.',
      },
    ],
    diagrams: [
      {
        id: 'diag-multi-az-ha',
        title: 'Eliminating Single Points of Failure Across Two Availability Zones',
        caption: 'Redundant LB, multi-AZ stateless servers, and primary/standby database replication.',
        width: 760,
        height: 230,
        nodes: [
          { id: 'dns', label: 'DNS / Health Route', kind: 'dns', x: 20, y: 95 },
          { id: 'lb', label: 'Managed Redundant LB', sublabel: 'Multi-AZ', kind: 'load-balancer', x: 195, y: 95 },
          { id: 'az1', label: 'API Fleet (AZ-1)', sublabel: 'Stateless', kind: 'server', x: 400, y: 30 },
          { id: 'az2', label: 'API Fleet (AZ-2)', sublabel: 'Stateless', kind: 'server', x: 400, y: 160 },
          { id: 'dbp', label: 'DB Primary (AZ-1)', sublabel: 'Read/Write', kind: 'database', x: 600, y: 30 },
          { id: 'dbs', label: 'DB Standby (AZ-2)', sublabel: 'Sync/Async Replica', kind: 'database', x: 600, y: 160 },
        ],
        edges: [
          { from: 'dns', to: 'lb' },
          { from: 'lb', to: 'az1' },
          { from: 'lb', to: 'az2' },
          { from: 'az1', to: 'dbp' },
          { from: 'az2', to: 'dbp' },
          { from: 'dbp', to: 'dbs', label: 'Replicate', dashed: true },
        ],
      },
    ],
    practicalExample: {
      title: 'Finding the Hidden Bottleneck in a "Redundant" Stack',
      scenario:
        'A team deploys 4 app servers (99.9% each) behind 1 single self-managed Nginx VM (99.5%) talking to 1 un-replicated database (99.9%).',
      walkthrough: [
        'Parallel app tier availability: 1 - (0.001)^4 ≈ 99.9999999999%.',
        'Combined series chain = LB (0.995) × AppTier (1.0) × DB (0.999) = 0.994005 (99.40%).',
        'That single Nginx VM caps the system to ~52.5 hours of expected downtime/year despite 4 app servers!',
      ],
      metrics: [
        { label: 'App Tier (4 parallel)', value: '~99.9999%' },
        { label: 'Single LB + Single DB', value: '99.40% combined' },
        { label: 'Annual Downtime @ 99.4%', value: '~52.5 hours/year' },
      ],
    },
    assumptionsNote:
      'Series/parallel availability formulas assume statistically independent failures; bad deploys or region-wide outages are correlated failures.',
    challengeIds: [
      'w1-c9-nines-downtime',
      'w1-c10-spof-failure-investigation',
      'w1-boss-10k-api',
    ],
  },
];
