import type { SdChallengeDefinition } from '@dp/shared';

export const WORLD1_CHALLENGES: readonly SdChallengeDefinition[] = [
  // Lesson 1: What Is System Design?
  {
    id: 'w1-c0a-sd-building-blocks',
    worldId: 'world-1-foundations',
    lessonId: 'w1-what-is-system-design',
    type: 'knowledge',
    title: 'Core System Building Blocks',
    difficulty: 'junior',
    skills: ['architecture'],
    learningObjectives: [
      'Distinguish frontend clients, backend servers, caches, and durable databases.',
      'Recognize why a single server is a Single Point of Failure.',
    ],
    instructions:
      'Select ALL statements that are true for someone starting to design a web or mobile backend system.',
    hints: [
      'Think about what happens to data stored only in server RAM if the machine reboots.',
      'Consider what a cache like Redis trades off compared to PostgreSQL.',
    ],
    xpReward: 40,
    passingScore: 100,
    isBoss: false,
    contentVersion: 1,
    multiSelect: true,
    options: [
      {
        id: 'opt-db-durable',
        label: 'A database persists data on disk so records survive server restarts, unlike temporary server RAM.',
        explanation: 'Correct. Durable disk storage keeps user accounts and orders intact across crashes and deploys.',
      },
      {
        id: 'opt-client-rules',
        label: 'Clients (browsers/mobile apps) handle rendering and UX, while backend servers enforce security and data rules.',
        explanation: 'Correct. Only the backend server can be trusted to enforce authorization and billing invariants.',
      },
      {
        id: 'opt-spof-laptop',
        label: 'Running both API and database on one single VM means zero Single Points of Failure.',
        explanation: 'Incorrect. If that single VM crashes or reboots, the entire application goes offline.',
      },
    ],
    correctOptionIds: ['opt-db-durable', 'opt-client-rules'],
    summaryExplanation:
      'Clients render UI, backend servers enforce authoritative rules, and databases persist durable truth; relying on one single host creates a Single Point of Failure.',
  },
  {
    id: 'w1-c0b-overengineering-scenario',
    worldId: 'world-1-foundations',
    lessonId: 'w1-what-is-system-design',
    type: 'scenario',
    title: 'Right-Sizing a New Student Notes App',
    difficulty: 'junior',
    skills: ['architecture', 'scalability'],
    learningObjectives: [
      'Avoid premature distributed complexity when traffic is modest.',
      'Match infrastructure choices to real scale and team size.',
    ],
    instructions:
      'A 2-person team is launching a study-notes app expected to serve 2,000 daily students (~5–15 peak req/s). Choose the best starting architecture and explain why.',
    hints: [
      'At ~15 peak req/s, prioritize reliability and simplicity over 10+ microservices.',
      'Think about how to avoid losing student notes if one disk fails.',
    ],
    xpReward: 50,
    passingScore: 70,
    isBoss: false,
    contentVersion: 1,
    scenarioContext:
      '2-developer team, 2,000 daily active students, ~15 peak req/s, notes must never be lost.',
    constraints: [
      'Small team must ship features quickly.',
      'Must survive a single server/disk failure without losing notes.',
    ],
    options: [
      {
        id: 'opt-k8s-kafka',
        label: 'Deploy Kubernetes, 10 microservices, Kafka, and a 12-shard NoSQL database from day one.',
        explanation: 'Over-engineered: creates huge operational drag for 2 engineers at 15 req/s.',
      },
      {
        id: 'opt-simple-ha',
        label: 'Build a clean modular backend (2 stateless instances behind a Load Balancer) + managed PostgreSQL with automated backups/standby.',
        explanation:
          'Correct! Simple to develop and debug while eliminating single-server and single-disk failure risks.',
      },
      {
        id: 'opt-ram-only',
        label: 'Store all student notes in a single server’s RAM array for maximum speed.',
        explanation: 'Dangerous: any reboot or crash wipes 100% of student notes.',
      },
    ],
    correctOptionIds: ['opt-simple-ha'],
    reasoningPrompt:
      'Explain why avoiding microservices/Kafka here is smart and how this setup still protects against crashes.',
    rubricKeywords: ['simple', 'stateless', 'postgres', 'backup', 'standby', 'overkill', '15'],
    summaryExplanation:
      'Great System Design scales complexity with real demand: a stateless modular backend + managed PostgreSQL handles thousands of users cleanly without distributed bloat.',
  },

  // Lesson 2: Client-Server Architecture
  {
    id: 'w1-c1-dns-lifecycle',
    worldId: 'world-1-foundations',
    lessonId: 'w1-client-server',
    type: 'knowledge',
    title: 'Request Lifecycle & DNS Caching',
    difficulty: 'junior',
    skills: ['networking'],
    learningObjectives: [
      'Identify the ordering of DNS, TCP, TLS, and HTTP during a cold client request.',
      'Understand the operational trade-off of DNS TTL values.',
    ],
    instructions:
      'Select ALL statements that are technically accurate about a cold HTTPS request from a browser to an API server.',
    hints: [
      'Think about what the browser must know before it can send a TCP SYN packet.',
      'Consider what happens if a DNS record has a 24-hour TTL during an unexpected server IP migration.',
    ],
    xpReward: 40,
    passingScore: 100,
    isBoss: false,
    contentVersion: 1,
    multiSelect: true,
    options: [
      {
        id: 'opt-dns-first',
        label: 'DNS resolution happens before the client can open a TCP socket to the server IP.',
        explanation: 'Correct. The OS/browser needs an IP address before initiating TCP SYN.',
      },
      {
        id: 'opt-keepalive',
        label: 'Reusing an HTTP keep-alive connection avoids repeating TCP and TLS handshakes per call.',
        explanation: 'Correct. Connection reuse eliminates extra round-trips on subsequent requests.',
      },
      {
        id: 'opt-long-ttl',
        label: 'Setting a 24-hour DNS TTL speeds up emergency failover to a new IP address.',
        explanation:
          'Incorrect. Long TTLs cause recursive resolvers and clients to cache the old dead IP longer, slowing failover.',
      },
      {
        id: 'opt-client-auth',
        label: 'If the browser validates user permissions in JavaScript, the server can skip authorization checks.',
        explanation:
          'Incorrect. Attackers can bypass client code using curl or modified clients; authorization must always execute server-side.',
      },
    ],
    correctOptionIds: ['opt-dns-first', 'opt-keepalive'],
    summaryExplanation:
      'Cold HTTPS calls resolve DNS first, then establish TCP + TLS before sending HTTP; keep-alive avoids repeating handshakes, while short-to-moderate DNS TTLs aid failover.',
  },
  {
    id: 'w1-c2-client-trust-scenario',
    worldId: 'world-1-foundations',
    lessonId: 'w1-client-server',
    type: 'scenario',
    title: 'Checkout Price Tampering Boundary',
    difficulty: 'junior',
    skills: ['architecture', 'interview-communication'],
    learningObjectives: [
      'Enforce server-side authority across the client-server boundary.',
      'Explain why input validation and pricing lookup belong on the server.',
    ],
    instructions:
      'Your junior teammate built `POST /api/orders` accepting `{ userId, items: [{ sku, unitPriceCents, quantity }] }` directly from the mobile app so the backend does not need a product query. Choose the right architectural fix and justify why.',
    hints: [
      'What stops someone from sending `unitPriceCents: 1` with curl?',
      'Where should `userId` come from in an authenticated request?',
    ],
    xpReward: 55,
    passingScore: 70,
    isBoss: false,
    contentVersion: 1,
    scenarioContext:
      'Mobile checkout endpoint currently trusts client-supplied `userId` and `unitPriceCents` to compute total order charge.',
    constraints: [
      'Must prevent price spoofing and cross-user impersonation.',
      'Must remain clean for mobile and web clients.',
    ],
    options: [
      {
        id: 'opt-obfuscate',
        label: 'Encrypt the JSON body in the mobile app with an embedded symmetric key.',
        explanation:
          'Weak security: keys embedded in client binaries can be extracted via reverse engineering.',
      },
      {
        id: 'opt-server-truth',
        label: 'Accept only `{ sku, quantity }`, derive `userId` from the verified auth token, and look up authoritative prices in the backend database.',
        explanation:
          'Correct. The server owns identity, authorization, and authoritative catalog pricing.',
      },
      {
        id: 'opt-referer',
        label: 'Verify the `User-Agent` and `Referer` headers match the official mobile app.',
        explanation:
          'Incorrect. HTTP headers are trivially spoofed by any HTTP client.',
      },
    ],
    correctOptionIds: ['opt-server-truth'],
    reasoningPrompt:
      'Briefly explain why client-side checks or embedded secrets cannot replace server-side authority.',
    rubricKeywords: ['server', 'token', 'database', 'spoof', 'untrusted', 'authoritative'],
    summaryExplanation:
      'Clients are untrusted execution environments. Always derive identity from verified session/JWT credentials and authoritative prices from backend storage.',
  },

  // Lesson 3: DNS Fundamentals
  {
    id: 'w1-c3a-dns-resolution-steps',
    worldId: 'world-1-foundations',
    lessonId: 'w1-dns-fundamentals',
    type: 'knowledge',
    title: 'DNS Hierarchy, Records & Caching',
    difficulty: 'junior',
    skills: ['networking'],
    learningObjectives: [
      'Identify the roles of Recursive, Root, TLD, and Authoritative DNS servers.',
      'Match DNS record types (`A`, `AAAA`, `CNAME`) to real routing tasks.',
    ],
    instructions: 'Select ALL accurate statements about how DNS resolves domain names.',
    hints: [
      'Remember which server you configure in Route53 or Cloudflare.',
      'Check what `CNAME` points to vs. `A` records.',
    ],
    xpReward: 45,
    passingScore: 100,
    isBoss: false,
    contentVersion: 1,
    multiSelect: true,
    options: [
      {
        id: 'opt-auth-records',
        label: 'Your domain’s Authoritative Nameserver holds the actual `A` / `CNAME` records you configured.',
        explanation: 'Correct. Root and TLD servers delegate down to your Authoritative Nameserver.',
      },
      {
        id: 'opt-cname-alias',
        label: 'A `CNAME` record aliases one hostname (like `www.app.com`) to another hostname (like a CDN domain).',
        explanation: 'Correct. `A` maps to IPv4, `AAAA` maps to IPv6, and `CNAME` aliases hostnames.',
      },
      {
        id: 'opt-root-all-ips',
        label: 'Root nameservers store the IP address of every website on earth.',
        explanation: 'Incorrect. Root servers only know where TLD servers (`.com`, `.org`, etc.) live.',
      },
    ],
    correctOptionIds: ['opt-auth-records', 'opt-cname-alias'],
    summaryExplanation:
      'Recursive resolvers walk Root -> TLD -> Authoritative nameservers on cache misses; `A`/`AAAA` point to IPs while `CNAME` aliases hostnames.',
  },
  {
    id: 'w1-c3b-dns-cutover-failure',
    worldId: 'world-1-foundations',
    lessonId: 'w1-dns-fundamentals',
    type: 'failure-investigation',
    title: 'Post-Migration Traffic Still Hitting Decommissioned Server',
    difficulty: 'junior',
    skills: ['networking', 'reliability'],
    learningObjectives: [
      'Diagnose stale DNS caching caused by high TTL values.',
      'Apply TTL lowering ahead of planned infrastructure cutovers.',
    ],
    instructions:
      'You switched `api.shop.com` to a new Load Balancer IP and turned off the old server 5 minutes later. Half of your users immediately get connection errors! Inspect the telemetry and pick the root cause and fix.',
    hints: [
      'Look at the DNS `TTL` setting before the switch.',
      'How long do resolvers keep an old IP if `TTL = 86400`?',
    ],
    xpReward: 55,
    passingScore: 100,
    isBoss: false,
    contentVersion: 1,
    incidentSummary:
      '50% of users fail to connect to `api.shop.com` right after migrating DNS to a new Load Balancer IP and shutting down the old VM.',
    telemetry: [
      { metric: 'New LB Health', value: '100% healthy (receiving 50% traffic)', status: 'normal' },
      { metric: 'DNS A Record TTL', value: '86,400 seconds (24 hours)', status: 'critical' },
      { metric: 'Old VM Status', value: 'Terminated 5 minutes ago', status: 'warning' },
    ],
    symptoms: [
      'Fresh test devices connect cleanly to the new Load Balancer.',
      'Existing users still attempt TCP connections to the terminated old IP.',
    ],
    rootCauseOptions: [
      {
        id: 'rc-high-ttl',
        label: 'The 24-hour DNS TTL (`86400s`) caused recursive resolvers and client OS caches to keep serving the terminated old IP.',
        explanation:
          'Correct! Resolvers cache the answer for up to 24 hours, so shutting down the old server after 5 minutes broke cached users.',
      },
      {
        id: 'rc-udp-port',
        label: 'The new Load Balancer blocked UDP port 53.',
        explanation: 'Incorrect: Load Balancers serve HTTPS on 443; DNS queries go to your DNS provider.',
      },
    ],
    correctRootCauseId: 'rc-high-ttl',
    mitigationOptions: [
      {
        id: 'mit-lower-ttl-early',
        label: 'Lower DNS TTL to ~60 seconds at least 24h before cutover, and keep the old server forwarding/running until old TTL caches drain.',
        explanation:
          'Correct! Pre-lowering TTL shrinks the stale cache window from 24 hours to ~1 minute.',
      },
      {
        id: 'mit-increase-ttl',
        label: 'Increase DNS TTL to 7 days so caches stay warm.',
        explanation: 'Incorrect: longer TTLs make stale IP retention even worse.',
      },
    ],
    correctMitigationId: 'mit-lower-ttl-early',
    summaryExplanation:
      'DNS propagation speed is governed by the OLD record’s TTL. Lower TTLs to 60s ahead of migrations and drain old endpoints gracefully.',
  },

  // Lesson 4: TCP, UDP & TLS
  {
    id: 'w1-c4a-tcp-udp-tls-knowledge',
    worldId: 'world-1-foundations',
    lessonId: 'w1-tcp-udp-tls',
    type: 'knowledge',
    title: 'TCP vs. UDP & TLS Encryption Guarantees',
    difficulty: 'junior',
    skills: ['networking', 'reliability'],
    learningObjectives: [
      'Differentiate TCP ordered delivery from UDP datagrams.',
      'Understand what TLS 1.3 protects and why edge TLS termination reduces cold latency.',
    ],
    instructions: 'Select ALL accurate statements about TCP, UDP, and TLS.',
    hints: [
      'Compare how TCP handles a dropped packet vs. UDP.',
      'Think about why terminating TLS at a regional edge PoP helps users far from your origin.',
    ],
    xpReward: 45,
    passingScore: 100,
    isBoss: false,
    contentVersion: 1,
    multiSelect: true,
    options: [
      {
        id: 'opt-tcp-reliable',
        label: 'TCP uses a 3-way handshake, sequence numbers, and acknowledgments to guarantee in-order byte delivery.',
        explanation: 'Correct. Applications like REST APIs and SQL rely on TCP’s reliability.',
      },
      {
        id: 'opt-edge-tls',
        label: 'Terminating TLS at a regional CDN/Load Balancer close to users cuts cold handshake latency.',
        explanation: 'Correct. Handshake RTTs run over the short hop to the regional edge rather than cross-ocean.',
      },
      {
        id: 'opt-udp-retries',
        label: 'UDP automatically pauses and resends dropped packets in exact order before delivering newer ones.',
        explanation: 'Incorrect. That describes TCP, not UDP.',
      },
    ],
    correctOptionIds: ['opt-tcp-reliable', 'opt-edge-tls'],
    summaryExplanation:
      'TCP guarantees reliable ordered streams, UDP avoids handshake/retransmit stalls for real-time media, and edge TLS termination shrinks cold handshake RTT.',
  },
  {
    id: 'w1-c4b-realtime-transport-scenario',
    worldId: 'world-1-foundations',
    lessonId: 'w1-tcp-udp-tls',
    type: 'scenario',
    title: 'Transport Choice for a Telehealth Video + Prescription App',
    difficulty: 'junior',
    skills: ['networking', 'architecture'],
    learningObjectives: [
      'Combine UDP and TCP+TLS intentionally within the same product.',
      'Explain why live media and financial/medical records need different transport semantics.',
    ],
    instructions:
      'A telehealth platform supports live doctor-patient video calls AND saving signed medical prescriptions to a database. Choose the right transport architecture and justify why.',
    hints: [
      'Live video hates stalling on a 300ms-old dropped frame.',
      'Prescriptions cannot lose a single character or travel unencrypted.',
    ],
    xpReward: 55,
    passingScore: 70,
    isBoss: false,
    contentVersion: 1,
    scenarioContext:
      'Two distinct flows in one app: (1) 30fps live audio/video call, (2) saving official prescriptions.',
    constraints: [
      'Video must stay real-time without multi-second freezes on minor packet loss.',
      'Prescriptions must arrive 100% intact, ordered, and encrypted.',
    ],
    options: [
      {
        id: 'opt-all-udp',
        label: 'Send both video frames and prescription JSON over unencrypted raw UDP.',
        explanation: 'Unsafe: prescriptions could drop silently and medical data would leak.',
      },
      {
        id: 'opt-split-udp-tcp',
        label: 'Use encrypted UDP/WebRTC for live audio/video calls, and HTTPS (TCP + TLS) for saving prescriptions.',
        explanation:
          'Correct! Real-time media stays smooth over UDP/WebRTC while prescriptions get reliable, encrypted delivery over TCP+TLS.',
      },
      {
        id: 'opt-all-tcp',
        label: 'Force 30fps video calls through standard HTTP/1.1 TCP polling.',
        explanation: 'Poor UX: TCP head-of-line blocking stalls video behind retransmitted stale frames.',
      },
    ],
    correctOptionIds: ['opt-split-udp-tcp'],
    reasoningPrompt:
      'Explain why live video benefits from UDP while prescription writes require TCP + TLS.',
    rubricKeywords: ['udp', 'tcp', 'tls', 'packet', 'real-time', 'reliable', 'order', 'encrypt'],
    summaryExplanation:
      'Real systems match transport to each workload: UDP/WebRTC keeps live media responsive, while HTTPS (TCP+TLS) guarantees intact, encrypted transactional writes.',
  },

  // Lesson 5: HTTP, HTTPS & Transport
  {
    id: 'w1-c3-protocol-selection',
    worldId: 'world-1-foundations',
    lessonId: 'w1-http-fundamentals',
    type: 'knowledge',
    title: 'TCP, UDP, HTTP/2 & HTTP/3 Semantics',
    difficulty: 'junior',
    skills: ['networking'],
    learningObjectives: [
      'Match transport guarantees (TCP vs. UDP/QUIC) to workload requirements.',
      'Identify HTTP head-of-line blocking vs. TCP head-of-line blocking.',
    ],
    instructions: 'Select ALL accurate statements about transport and HTTP protocol behavior.',
    hints: [
      'Compare how HTTP/2 and HTTP/3 react when a single packet is dropped.',
      'Remember which HTTP methods are expected to be safe and idempotent.',
    ],
    xpReward: 45,
    passingScore: 100,
    isBoss: false,
    contentVersion: 1,
    multiSelect: true,
    options: [
      {
        id: 'opt-h3-quic',
        label: 'HTTP/3 runs over QUIC (UDP) so packet loss on one stream does not block independent streams.',
        explanation: 'Correct. Independent stream recovery in QUIC eliminates TCP-level head-of-line blocking.',
      },
      {
        id: 'opt-l4-grpc',
        label: 'Long-lived multiplexed HTTP/2 connections require L7-aware load balancing to spread individual RPCs evenly across backend pods.',
        explanation:
          'Correct. An L4 TCP load balancer pins the entire HTTP/2 connection to one backend pod.',
      },
      {
        id: 'opt-get-mutate',
        label: 'Using HTTP GET to delete records is safe as long as TLS is enabled.',
        explanation:
          'Incorrect. TLS encrypts transit; it does not fix broken HTTP semantics (caches, crawlers, and retries assume GET is safe).',
      },
      {
        id: 'opt-udp-guarantee',
        label: 'Raw UDP automatically guarantees in-order delivery without packet loss.',
        explanation:
          'Incorrect. Raw UDP is connectionless and unreliable; ordering/retransmission must be implemented above it if needed.',
      },
    ],
    correctOptionIds: ['opt-h3-quic', 'opt-l4-grpc'],
    summaryExplanation:
      'HTTP/3 avoids cross-stream TCP head-of-line stalls via QUIC, and multiplexed HTTP/2/gRPC connections need L7 (or client-side) load balancing.',
  },
  {
    id: 'w1-c4-rest-vs-grpc-tradeoff',
    worldId: 'world-1-foundations',
    lessonId: 'w1-http-fundamentals',
    type: 'tradeoff',
    title: 'Public Partner API vs. Internal Service Mesh',
    difficulty: 'mid',
    skills: ['networking', 'architecture', 'interview-communication'],
    learningObjectives: [
      'Weigh REST/JSON ergonomics against gRPC/Protobuf efficiency.',
      'Justify protocol boundaries between edge gateways and internal services.',
    ],
    instructions:
      'You are designing an API platform used by both external third-party web developers and 12 high-QPS internal microservices. Pick the best architectural approach and defend the trade-offs.',
    hints: [
      'Think about third-party browser/curl compatibility vs. internal binary serialization.',
      'Mention schema evolution, payload size, or L7 load balancing in your justification.',
    ],
    xpReward: 70,
    passingScore: 70,
    isBoss: false,
    contentVersion: 1,
    scenarioContext:
      'External partners integrate via browsers, webhooks, and diverse languages; internal billing/inventory services exchange 15,000 internal RPCs/sec.',
    approaches: [
      {
        id: 'app-grpc-everywhere',
        name: 'Pure gRPC Everywhere (Public + Internal)',
        summary: 'Require all external partners and browsers to speak raw gRPC.',
        pros: ['Uniform Protobuf schemas across all teams', 'Compact binary wire format'],
        cons: ['Browser incompatibility without gRPC-Web proxy', 'Harder third-party onboarding and curl debugging'],
      },
      {
        id: 'app-hybrid-edge',
        name: 'HTTPS REST/JSON at Edge + Internal gRPC',
        summary: 'Expose REST/JSON behind an API Gateway for external consumers; use HTTP/2 gRPC for internal service-to-service calls.',
        pros: ['Frictionless partner/browser adoption & HTTP caching', 'High throughput and strict contracts internally'],
        cons: ['Gateway must translate/map between REST DTOs and Protobuf messages'],
      },
      {
        id: 'app-soap-xml',
        name: 'XML-RPC / SOAP Everywhere',
        summary: 'Use XML envelopes for external and internal communication.',
        pros: ['Strict XSD schemas'],
        cons: ['High serialization CPU and payload bloat'],
      },
    ],
    recommendedApproachIds: ['app-hybrid-edge'],
    reasoningPrompt:
      'Explain why your chosen boundary fits both external ergonomics and internal throughput, and call out at least one operational trade-off.',
    rubricCriteria: [
      {
        id: 'crit-external',
        label: 'External compatibility & developer ergonomics',
        keywords: ['browser', 'partner', 'rest', 'json', 'debug', 'http', 'cache'],
        explanation: 'Addresses why REST/JSON lowers friction for public clients and browsers.',
      },
      {
        id: 'crit-internal',
        label: 'Internal throughput & binary contracts',
        keywords: ['grpc', 'protobuf', 'binary', 'throughput', 'schema', 'streaming', 'latency'],
        explanation: 'Explains gRPC/Protobuf benefits for high-QPS internal hops.',
      },
      {
        id: 'crit-ops',
        label: 'Gateway or L7 load balancing trade-off',
        keywords: ['gateway', 'translate', 'load balanc', 'l7', 'complexity', 'proxy'],
        explanation: 'Acknowledges translation overhead at the gateway or L7 balancing needs for HTTP/2.',
      },
    ],
    summaryExplanation:
      'Pairing HTTPS REST/JSON at the public edge with internal gRPC gives external simplicity without sacrificing internal serialization speed and typed contracts.',
  },

  // Lesson 3: Latency, Throughput & Bandwidth
  {
    id: 'w1-c5-percentiles-knowledge',
    worldId: 'world-1-foundations',
    lessonId: 'w1-latency-throughput',
    type: 'knowledge',
    title: 'Tail Latency & Saturation Dynamics',
    difficulty: 'mid',
    skills: ['scalability', 'reliability'],
    learningObjectives: [
      'Understand tail latency amplification across parallel fan-out calls.',
      'Recognize why running servers near 100% utilization destroys latency.',
    ],
    instructions:
      'An API endpoint makes 10 parallel backend calls to render a dashboard. Each backend call has p99 = 50ms. What happens to user-facing latency and system headroom?',
    hints: [
      'The user waits for the slowest of the 10 parallel calls.',
      'Recall queueing behavior as utilization approaches 100%.',
    ],
    xpReward: 50,
    passingScore: 100,
    isBoss: false,
    contentVersion: 1,
    multiSelect: false,
    options: [
      {
        id: 'opt-p99-stays-1',
        label: 'The aggregated dashboard still has only a 1% chance of exceeding 50ms.',
        explanation: 'Incorrect. Probability all 10 finish <= 50ms is 0.99^10 ≈ 90.4%, so ~9.6% exceed 50ms.',
      },
      {
        id: 'opt-tail-amplifies',
        label: 'Roughly 9.6% of user requests will exceed 50ms because the response waits for the slowest fan-out call.',
        explanation:
          'Correct! 1 - 0.99^10 ≈ 9.56%. Fan-out amplifies tail latency rapidly.',
      },
      {
        id: 'opt-100-util',
        label: 'Running CPUs at 99% utilization minimizes p99 latency by keeping cores busy.',
        explanation:
          'Incorrect. Near 100% utilization, request queues grow unboundedly and tail latency spikes.',
      },
    ],
    correctOptionIds: ['opt-tail-amplifies'],
    summaryExplanation:
      'Parallel fan-out amplifies tail latency (`1 - 0.99^N`), and queueing theory dictates maintaining headroom below saturation.',
  },
  {
    id: 'w1-c6-qps-bandwidth-estimation',
    worldId: 'world-1-foundations',
    lessonId: 'w1-latency-throughput',
    type: 'capacity-estimation',
    title: 'API Traffic & Bandwidth Sizing',
    difficulty: 'mid',
    skills: ['scalability', 'networking'],
    learningObjectives: [
      'Convert daily request volume into average and peak RPS.',
      'Compute peak egress bandwidth in MB/s and Mbps.',
    ],
    instructions:
      'Estimate average RPS, peak RPS, and peak egress bandwidth for a mobile feed service using the assumptions below. Values within ±15% are accepted.',
    hints: [
      '1 day = 86,400 seconds (or ~100,000 for rough math).',
      'Check the unit requested on each line carefully (`req/s` vs `MB/s` vs `Mbps`).',
    ],
    xpReward: 75,
    passingScore: 67,
    isBoss: false,
    contentVersion: 1,
    scenarioContext:
      'A growing backend serves 250,000 Daily Active Users (DAU), each issuing an average of 40 API requests per day.',
    assumptions: [
      'Total daily requests = 250,000 * 40 = 10,000,000 requests/day.',
      'Seconds per day = 86,400.',
      'Peak traffic multiplier = 3x average RPS.',
      'Average HTTP response payload = 10 KB (use 1 MB = 1,000 KB; 1 byte = 8 bits).',
    ],
    questions: [
      {
        id: 'q-avg-rps',
        label: 'Average Requests Per Second',
        unit: 'req/s',
        expectedValue: 115.7,
        tolerancePercent: 15,
        hint: 'Divide 10,000,000 by 86,400 (or ~100,000).',
        formulaExplanation: '10,000,000 / 86,400 = 115.74 req/s (rough 100k approximation = 100 req/s, within tolerance).',
      },
      {
        id: 'q-peak-rps',
        label: 'Peak Requests Per Second (3x)',
        unit: 'req/s',
        expectedValue: 347.2,
        tolerancePercent: 15,
        hint: 'Multiply average RPS by 3.',
        formulaExplanation: '115.74 * 3 = 347.2 req/s.',
      },
      {
        id: 'q-egress-mbps',
        label: 'Peak Egress Bandwidth in Mbps',
        unit: 'Mbps',
        expectedValue: 27.8,
        tolerancePercent: 15,
        hint: 'Peak RPS * 10 KB = KB/s -> MB/s -> multiply by 8 for Mbps.',
        formulaExplanation: '347.2 * 10 KB = 3,472 KB/s = 3.47 MB/s * 8 = 27.8 Mbps.',
      },
    ],
    summaryExplanation:
      'Quantitative capacity sizing translates DAU into concrete RPS (~116 avg / ~347 peak) and bandwidth (~27.8 Mbps), confirming a single 1 Gbps NIC is far from saturated.',
  },

  // Lesson 4: Horizontal & Vertical Scaling
  {
    id: 'w1-c7-stateless-session-failure',
    worldId: 'world-1-foundations',
    lessonId: 'w1-scaling',
    type: 'failure-investigation',
    title: 'Post-Scale-Out 401 Auth Storm',
    difficulty: 'mid',
    skills: ['scalability', 'reliability', 'caching'],
    learningObjectives: [
      'Diagnose stateful in-memory session failures after horizontal scaling.',
      'Choose a stateless/externalized fix instead of fragile sticky-session workarounds.',
    ],
    instructions:
      'Review the incident telemetry captured 10 minutes after scaling an Express API from 1 instance to 4 instances behind a Round-Robin Load Balancer.',
    hints: [
      'Notice the ratio of 401 failures: roughly 3 out of 4 requests (75%) fail!',
      'Why does `POST /login` succeed while the immediate next `GET /profile` fails 75% of the time?',
    ],
    xpReward: 70,
    passingScore: 100,
    isBoss: false,
    contentVersion: 1,
    incidentSummary:
      'Immediately after increasing API replicas from 1 to 4, logged-in users experience 74% `401 Unauthorized` errors on subsequent page loads, while login requests (`200 OK`) succeed.',
    telemetry: [
      { metric: 'API Replicas Running', value: '4 healthy pods', status: 'normal' },
      { metric: 'POST /api/login Success', value: '99.8%', status: 'normal' },
      { metric: 'GET /api/profile 401 Rate', value: '74.2%', status: 'critical' },
      { metric: 'PostgreSQL CPU / Connections', value: '18% / 12 conns', status: 'normal' },
      { metric: 'Pod Heap Usage', value: '210 MB (MemoryStore active)', status: 'warning' },
    ],
    symptoms: [
      'Users log in cleanly, then fail authentication on 3 out of 4 subsequent clicks.',
      'Reverting back to 1 replica makes the 401 rate drop instantly to 0%.',
      'Rolling restart of pods wipes all active user logins.',
    ],
    rootCauseOptions: [
      {
        id: 'rc-db-exhaustion',
        label: 'PostgreSQL connection pool exhaustion caused authentication queries to drop.',
        explanation: 'Incorrect: DB CPU is 18% with only 12 connections.',
      },
      {
        id: 'rc-inmemory-sessions',
        label: 'User sessions are stored in per-process RAM, so 3 out of 4 round-robin requests hit pods that lack the session.',
        explanation:
          'Correct! With 4 pods and Round Robin, 3/4 (75%) of follow-up requests miss the pod that issued the session.',
      },
      {
        id: 'rc-dns-ttl',
        label: 'DNS TTL expired mid-session causing TLS certificate mismatch.',
        explanation: 'Incorrect: TLS handshakes succeeded; the app itself returned HTTP 401.',
      },
    ],
    correctRootCauseId: 'rc-inmemory-sessions',
    mitigationOptions: [
      {
        id: 'mit-redis-sessions',
        label: 'Move session state to a shared Redis store (or signed stateless JWTs) so every pod can verify any request.',
        explanation:
          'Correct! Externalizing session state makes the API tier genuinely stateless, survives restarts, and avoids hot spots.',
      },
      {
        id: 'mit-revert-vertical',
        label: 'Permanently lock the service to 1 replica so sessions always hit the same memory.',
        explanation: 'Incorrect: reintroduces a single point of failure and caps scale.',
      },
      {
        id: 'mit-increase-db-pool',
        label: 'Double the PostgreSQL max_connections parameter.',
        explanation: 'Incorrect: database connections are not the bottleneck.',
      },
    ],
    correctMitigationId: 'mit-redis-sessions',
    summaryExplanation:
      'In-memory state breaks horizontal scaling by turning every other replica into a session miss (~(N-1)/N failure rate). Externalizing sessions to Redis restores true statelessness.',
  },
  {
    id: 'w1-c8-scaling-strategy-tradeoff',
    worldId: 'world-1-foundations',
    lessonId: 'w1-scaling',
    type: 'tradeoff',
    title: 'Scaling an Early-Stage SaaS Backend',
    difficulty: 'mid',
    skills: ['scalability', 'database-design', 'architecture'],
    learningObjectives: [
      'Avoid premature distributed database sharding.',
      'Combine stateless horizontal API scaling with pragmatic vertical DB + pooler scaling.',
    ],
    instructions:
      'A B2B SaaS backend has 15,000 daily users (~80 peak RPS). Its single API VM is hitting 85% CPU during morning reports, while PostgreSQL CPU is 25%. Choose the right scaling strategy and justify the trade-offs.',
    hints: [
      'Compare operational complexity of multi-region DB sharding vs. stateless app replicas.',
      'Think about what happens to PostgreSQL connections as you add API replicas.',
    ],
    xpReward: 70,
    passingScore: 70,
    isBoss: false,
    contentVersion: 1,
    scenarioContext:
      'Small 4-person engineering team. API server CPU spikes to 85%; PostgreSQL sits at 25% CPU with plenty of RAM headroom.',
    approaches: [
      {
        id: 'app-shard-everything',
        name: 'Microservices + 16-Shard Distributed Database',
        summary: 'Split the monolith into 8 microservices and shard PostgreSQL into 16 shards.',
        pros: ['Theoretical massive write scalability'],
        cons: ['Severe operational overhead for 4 engineers', 'Cross-shard joins & distributed transactions break simplicity'],
      },
      {
        id: 'app-stateless-api-plus-pooler',
        name: 'Horizontally Scaled Stateless API + Managed Single-Primary DB (+ Pooler)',
        summary: 'Run 2–3 stateless API instances behind a load balancer, keep PostgreSQL as a single primary (with standby) + connection pooler.',
        pros: ['Eliminates API CPU bottleneck and single-VM SPOF', 'Preserves ACID joins and low ops burden'],
        cons: ['Eventually needs read replicas or caching if DB read QPS grows 10x+'],
      },
      {
        id: 'app-sticky-single-az',
        name: 'Enable Sticky Sessions Only & Keep 1 API VM',
        summary: 'Leave 1 large VM and optimize nothing else.',
        pros: ['Zero config changes'],
        cons: ['Single point of failure during deploys or crashes'],
      },
    ],
    recommendedApproachIds: ['app-stateless-api-plus-pooler'],
    reasoningPrompt:
      'Explain why horizontal scaling fits the stateless API tier while keeping the database unsharded makes sense at 80 peak RPS.',
    rubricCriteria: [
      {
        id: 'crit-api-horizontal',
        label: 'Stateless horizontal API scaling',
        keywords: ['stateless', 'load balancer', 'horizontal', 'replica', 'spof', 'cpu'],
        explanation: 'Addresses scaling out the CPU-bound API tier behind a load balancer.',
      },
      {
        id: 'crit-db-pragmatic',
        label: 'Avoiding premature DB sharding',
        keywords: ['shard', 'acid', 'join', 'simple', '25%', 'pool', 'replica'],
        explanation: 'Explains why PostgreSQL at 25% CPU does not need sharding yet (connection pooling suffices).',
      },
    ],
    summaryExplanation:
      'Scale the bottleneck you actually have: scale out stateless API replicas behind an LB while keeping PostgreSQL unsharded (with connection pooling) until data size or write QPS demands partitioning.',
  },

  // Lesson 5: Availability, Reliability & Boss Challenge
  {
    id: 'w1-c9-nines-downtime',
    worldId: 'world-1-foundations',
    lessonId: 'w1-availability-reliability',
    type: 'capacity-estimation',
    title: 'Availability Nines & Redundancy Math',
    difficulty: 'mid',
    skills: ['reliability', 'scalability'],
    learningObjectives: [
      'Translate SLA nines into annual downtime minutes.',
      'Calculate parallel redundancy availability from individual node reliability.',
    ],
    instructions:
      'Calculate the annual downtime budgets and combined parallel availability using the numbers below.',
    hints: [
      '1 non-leap year = 365 * 24 * 60 = 525,600 minutes.',
      'For two identical parallel nodes: A_total = 1 - (1 - A)^2.',
    ],
    xpReward: 70,
    passingScore: 67,
    isBoss: false,
    contentVersion: 1,
    scenarioContext:
      'You are negotiating internal SLOs for a customer-facing payments API.',
    assumptions: [
      '1 year = 525,600 minutes.',
      'Independent component failures.',
    ],
    questions: [
      {
        id: 'q-999-min',
        label: 'Allowed Annual Downtime for 99.9% (Three Nines)',
        unit: 'min/year',
        expectedValue: 525.6,
        tolerancePercent: 10,
        hint: '0.001 * 525,600',
        formulaExplanation: '(1 - 0.999) * 525,600 = 525.6 minutes/year (~8.76 hours).',
      },
      {
        id: 'q-9999-min',
        label: 'Allowed Annual Downtime for 99.99% (Four Nines)',
        unit: 'min/year',
        expectedValue: 52.56,
        tolerancePercent: 10,
        hint: '0.0001 * 525,600',
        formulaExplanation: '(1 - 0.9999) * 525,600 = 52.56 minutes/year.',
      },
      {
        id: 'q-parallel-avail',
        label: 'Combined Availability of Two 99.0% Servers in Active-Active Parallel',
        unit: '%',
        expectedValue: 99.99,
        tolerancePercent: 1,
        hint: '1 - (0.01 * 0.01), expressed as a percentage.',
        formulaExplanation: '1 - (0.01)^2 = 0.9999 = 99.99%.',
      },
    ],
    summaryExplanation:
      'Every additional nine slashes annual downtime by 10x (525.6m -> 52.6m), and parallel redundancy turns two 99% nodes into 99.99% availability—assuming no shared SPOF.',
  },
  {
    id: 'w1-c10-spof-failure-investigation',
    worldId: 'world-1-foundations',
    lessonId: 'w1-availability-reliability',
    type: 'failure-investigation',
    title: 'Multi-Replica Outage During Single Zone Reboot',
    difficulty: 'senior',
    skills: ['reliability', 'architecture'],
    learningObjectives: [
      'Spot correlated failure domains (same AZ / single un-replicated DB).',
      'Distinguish redundancy in count from redundancy across fault domains.',
    ],
    instructions:
      'Despite running 6 API replicas, your entire platform went offline for 28 minutes during cloud maintenance in Availability Zone `us-east-1a`. Inspect the telemetry and diagnose the root cause and fix.',
    hints: [
      'Look closely at where all 6 pods and the database were scheduled.',
      'Replicating pods inside one zone does not protect against zone-level failures.',
    ],
    xpReward: 85,
    passingScore: 100,
    isBoss: false,
    contentVersion: 1,
    incidentSummary:
      'Total API outage for 28 minutes during `us-east-1a` network maintenance despite running 6 API instances.',
    telemetry: [
      { metric: 'API Pods Placement', value: '6/6 in us-east-1a', status: 'critical' },
      { metric: 'Database Topology', value: 'Single Primary in us-east-1a (no standby)', status: 'critical' },
      { metric: 'Load Balancer Health Check', value: '0/6 healthy targets', status: 'critical' },
      { metric: 'us-east-1b Capacity', value: 'Healthy / Unused', status: 'normal' },
    ],
    symptoms: [
      'All 6 API pods became unreachable simultaneously.',
      'Even if pods had survived in `1b`, the primary database in `1a` was unreachable.',
    ],
    rootCauseOptions: [
      {
        id: 'rc-single-az',
        label: 'All API pods and the un-replicated database lived inside one Availability Zone (`us-east-1a`), creating a correlated SPOF.',
        explanation:
          'Correct. Six pods in the same zone share the exact same power/network fault domain.',
      },
      {
        id: 'rc-too-many-pods',
        label: 'Six API pods exceeded the load balancer limit.',
        explanation: 'Incorrect: load balancers easily handle hundreds of targets.',
      },
      {
        id: 'rc-tls-expiry',
        label: 'TLS certificates automatically expire during zone maintenance.',
        explanation: 'Incorrect: certificate expiry is unrelated to AZ placement.',
      },
    ],
    correctRootCauseId: 'rc-single-az',
    mitigationOptions: [
      {
        id: 'mit-multi-az',
        label: 'Spread stateless API replicas across multiple AZs behind a multi-AZ LB, and deploy a synchronous/semi-sync DB standby in a second AZ with automated failover.',
        explanation:
          'Correct. Separating compute and database across fault domains eliminates single-zone outages.',
      },
      {
        id: 'mit-more-pods-1a',
        label: 'Increase API replicas from 6 to 12 in `us-east-1a`.',
        explanation: 'Incorrect: all 12 pods would still fail together when `1a` degrades.',
      },
      {
        id: 'mit-disable-healthcheck',
        label: 'Disable load balancer health checks so targets stay marked healthy.',
        explanation: 'Incorrect: routing traffic to dead targets worsens client timeouts.',
      },
    ],
    correctMitigationId: 'mit-multi-az',
    summaryExplanation:
      'True high availability requires independence across fault domains: multi-AZ compute replicas, multi-AZ load balancing, and cross-AZ database standby failover.',
  },

  // World 1 Boss Challenge
  {
    id: 'w1-boss-10k-api',
    worldId: 'world-1-foundations',
    lessonId: 'w1-availability-reliability',
    type: 'tradeoff',
    title: 'BOSS: Design a Backend API Serving 10,000 Users',
    difficulty: 'mid',
    skills: ['architecture', 'networking', 'scalability', 'reliability', 'interview-communication'],
    learningObjectives: [
      'Synthesize client-server boundaries, HTTPS transport, stateless horizontal scaling, capacity math, and SPOF elimination.',
      'Deliver a right-sized architecture without premature distributed over-engineering.',
    ],
    instructions:
      'World 1 Boss Challenge: Design a production-ready backend API serving 10,000 daily active users (80% reads, 20% writes, ~50 peak RPS, 99.9% availability target, small 3-engineer team). Select the right architecture and write a complete architectural justification covering transport, stateless scaling, capacity headroom, and SPOF removal.',
    hints: [
      'At ~50 peak RPS, avoid premature microservices/Kafka sprawl while still removing single points of failure.',
      'Be explicit about HTTPS/TLS, stateless API instances behind a load balancer, externalized state/sessions, and multi-AZ database standby.',
    ],
    xpReward: 150,
    passingScore: 75,
    isBoss: true,
    contentVersion: 1,
    scenarioContext:
      '10,000 DAU (~50 peak RPS), 99.9% availability SLO (~8.76 hours/yr max downtime), sensitive user account & order data, 3-person backend team.',
    approaches: [
      {
        id: 'boss-single-vm',
        name: 'Single EC2 VM Running App + Local SQLite/Postgres',
        summary: 'Put Nginx, Node API, and database on one machine to minimize cost.',
        pros: ['Cheapest and fastest initial deploy'],
        cons: ['Single point of failure during deploys or hardware faults', 'Cannot scale compute independently'],
      },
      {
        id: 'boss-modular-ha',
        name: 'Multi-AZ Modular Monolith (LB -> 2+ Stateless API Nodes -> Managed Primary/Standby PostgreSQL + Redis)',
        summary:
          'Terminate HTTPS at a managed Load Balancer, run 2+ stateless API replicas across 2 AZs, store sessions/hot cache in Redis, and use managed Multi-AZ PostgreSQL with connection pooling.',
        pros: [
          'Zero single points of failure for 99.9%+ availability',
          'Easily handles 50 peak RPS with 10x headroom and simple deploys',
          'Fits a 3-engineer team without distributed tracing/saga overhead',
        ],
        cons: ['Requires externalizing session/file state (Redis/S3)', 'Needs DB read replicas later if reads grow 50x'],
      },
      {
        id: 'boss-k8s-15-services',
        name: 'Multi-Region Kubernetes + 15 Microservices + Kafka + Sharded NoSQL',
        summary: 'Full hyperscale distributed stack from day one.',
        pros: ['Independent deployability per team at 100+ engineers'],
        cons: ['Massive ops burden, network fan-out tail latency, and overkill for 50 RPS'],
      },
    ],
    recommendedApproachIds: ['boss-modular-ha'],
    reasoningPrompt:
      'Defend your architecture across: (1) Edge & HTTPS transport, (2) Capacity & latency headroom at 10k users, (3) Stateless horizontal scaling, and (4) Availability/SPOF elimination.',
    rubricCriteria: [
      {
        id: 'boss-edge',
        label: 'Edge HTTPS / TLS & Load Balancer',
        keywords: ['https', 'tls', 'load balancer', 'dns', 'rest'],
        explanation: 'Secures client-server transport and distributes traffic via an L7 load balancer.',
      },
      {
        id: 'boss-stateless',
        label: 'Stateless API replicas & externalized state',
        keywords: ['stateless', 'redis', 'session', 'horizontal', 'replica', 'jwt'],
        explanation: 'Ensures any API node can handle any request without in-memory session loss.',
      },
      {
        id: 'boss-ha',
        label: 'Multi-AZ database & SPOF elimination',
        keywords: ['az', 'availability', 'standby', 'failover', 'spof', '99.9', 'postgres', 'pool'],
        explanation: 'Removes single-zone and single-node points of failure across compute and data.',
      },
      {
        id: 'boss-pragmatic',
        label: 'Right-sized capacity & complexity trade-off',
        keywords: ['rps', 'headroom', 'monolith', 'simple', 'microservice', 'overkill'],
        explanation: 'Explains why a modular monolith handles 50 peak RPS cleanly without microservice sprawl.',
      },
    ],
    summaryExplanation:
      'Great architecture matches complexity to constraints: for 10,000 DAU (~50 peak RPS) and 99.9% availability, a multi-AZ Load Balancer -> 2+ stateless modular monolith nodes -> Redis + Multi-AZ PostgreSQL eliminates SPOFs without premature distributed bloat.',
  },
] as const;
