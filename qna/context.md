# Chatty — Research Paper Context

This file is the working context for writing a research paper about **Chatty**, a full-stack
real-time one-to-one chat application. It records: the section structure, which of the
originally proposed sections are supported by the implementation, the verified technical
facts that the paper may cite, and the claims that must **not** be made.

---

## 1. Paper Metadata (fill before writing)

| Field | Value |
| --- | --- |
| Title | _TBD_ — suggested: "A Secure Real-Time Messaging Framework Using AES-256-CBC Encryption at Rest and Token-Authenticated Socket Channels" |
| Author(s) | Om Shukla |
| Domain | Applied computer science — secure web systems / real-time distributed applications |
| Paper type | System design + implementation + empirical evaluation |
| Artifact | Repository `chatty` (Node.js/Express backend, React/Vite frontend) |
| Venue | _TBD_ |

---

## 2. Topic Coverage Decision

The originally proposed outline contained sections borrowed from a signal-processing /
remote-sensing paper. Below is the mapping used in this paper.

| # | Original topic | Status | Action |
| --- | --- | --- | --- |
| 1 | Problem Statement | ✅ Keep | Write as-is |
| 2 | Background and Challenges | ✅ Keep | Write as-is |
| 3 | Objective | ✅ Keep | Write as-is |
| 4 | Methodology | ✅ Keep | Process/implementation steps only |
| 5 | Data Acquisition and Preprocessing | ⚠️ Reframe | No external dataset exists. Rewrite as **"Data Acquisition and Preprocessing (Message Ingestion Pipeline)"** |
| 6 | Our Proposed Framework | ✅ Keep | Architecture + component justification |
| 7 | Results (Spatial, Temporal and Frequency) | ❌ Replace | No spatial or spectral dimension exists. Replace with **"Results (Functional, Temporal and Security)"** |
| 8 | Conclusion | ✅ Keep | Write as-is |
| 9 | Future Scope and Enhancements | ✅ Keep | Strongest section — implementation gaps are documented |
| 10 | References | ✅ Keep | Write as-is |
| 11 | "Research Paper" | ❌ Drop | This is the deliverable, not a section of it |

**Why the Results dimensions changed:** the system processes text messages and image URLs.
There is no geographic/spatial data and no frequency-domain signal. Any "spatial" or
"frequency" result would be fabricated and indefensible in review. The three replacement
dimensions map onto phenomena that *can* be measured on this system:

- **Functional** — message correctness, optimistic-UI reconciliation, presence accuracy.
- **Temporal** — socket delivery latency, request latency, encryption/decryption overhead.
- **Security** — ciphertext-at-rest verification, authentication enforcement, rate-limit
  behaviour, header posture, and the known integrity limitation of CBC mode.

---

## 3. Verified System Facts (ground truth for the paper)

All facts below were read from the source files, not from the README or `Backend.md`.

### 3.1 Stack

- Backend: Node.js, Express 4.21, MongoDB 8 via Mongoose 8, Socket.IO 4.8, JWT, bcrypt,
  Multer, Cloudinary, Resend, Winston, Helmet, express-rate-limit, express-validator,
  `express-mongo-sanitize`, `xss-clean`, `hpp`.
- Frontend: React 19, Vite 7, Zustand 5, Axios, Socket.IO client, CryptoJS, React Router 7,
  Tailwind CSS 3.4.

### 3.2 Data model

- `User` (`backend/models/user.model.js`): `email` (unique, lowercase, regex-validated),
  `password` (`select: false`, bcrypt cost 10 via `pre("save")`), `fullName`, `profilePic`,
  `refreshToken`, timestamps.
- `Message` (`backend/models/message.model.js`): `senderId` / `receiverId` (ObjectId refs to
  `User`), `text` (max 2000 chars, stored encrypted), `images` (array of URL strings),
  timestamps.
- No indexes are declared on `Message` beyond the default `_id` index.

### 3.3 Encryption

- File: `backend/utils/encryption.js`.
- Algorithm: **AES-256-CBC**.
- Key derivation: `crypto.scryptSync(process.env.AES_SECRET, "salt", 32)` — a single
  application-wide key, fixed salt, derived once at module load.
- Per-message random 16-byte IV; ciphertext stored as `ivHex:cipherHex`.
- Decryption happens **server-side** in `getMessagesByUserId` and `sendMessage`
  (`backend/controllers/message.controller.js`), and plaintext is returned to the client.
- Consequence: this is **encryption at rest**, not end-to-end encryption. CBC without a MAC
  provides confidentiality but **not integrity/authenticity** (no AEAD, no GCM, no HMAC
  tag). This is a legitimate, citable limitation.

### 3.4 Authentication and authorization

- `backend/middlewares/auth.middleware.js` (`verifyJWT`) protects all `/api/messages/*` and
  the authenticated `/api/auth/*` routes.
- Tokens: access + refresh JWTs generated as model methods; stored in httpOnly cookies
  (`sameSite: strict`, `secure` in production).
- Socket handshake: `backend/middlewares/socket.auth.middleware.js` parses the
  `accessToken` cookie from `socket.handshake.headers.cookie`, verifies it, loads the user,
  and attaches it to `socket.user`. Unauthenticated handshakes are rejected.
- A refresh endpoint is **not** implemented; refresh tokens are generated and persisted but
  never rotated or consumed.

### 3.5 Real-time layer

- File: `backend/socket/socket.js`.
- In-memory `userSocketMap` of `{ userId: socketId }`, one socket per user.
- On connect/disconnect: `io.emit("getOnlineUsers", Object.keys(userSocketMap))` broadcasts
  the full online set to every connected client.
- Delivery: `getReceiverSocketId(receiverId)` → `io.to(socketId).emit("newMessage", …)`;
  the receiver receives the decrypted message plus a sender summary.
- Single-process only: no Redis adapter, no horizontal-socket support.

### 3.6 HTTP surface

| Method | Path | Protection |
| --- | --- | --- |
| POST | `/api/auth/signup` | `signupLimiter`, validators |
| POST | `/api/auth/login` | `loginLimiter`, validators |
| POST | `/api/auth/logout` | `GlobalLimiter`, `verifyJWT` |
| GET | `/api/auth/me` | `GlobalLimiter`, `verifyJWT` |
| PUT | `/api/auth/update-profile` | `GlobalLimiter`, `verifyJWT`, Multer, validators |
| GET | `/api/messages/contacts` | `GlobalLimiter`, `verifyJWT` |
| GET | `/api/messages/chats` | `GlobalLimiter`, `verifyJWT` |
| GET | `/api/messages/:id` | `GlobalLimiter`, `verifyJWT` |
| POST | `/api/messages/send/:id` | `GlobalLimiter`, `verifyJWT`, Multer |

No pagination on any listing route. No message-delete endpoint exists in code.

### 3.7 Security middleware

`backend/app.js` applies, in order: Helmet (CSP allowing `res.cloudinary.com`), a second
manual CSP header, `mongoSanitize`, `xss-clean`, `hpp`, a global `express-rate-limit`
(100 requests / 15 min / IP on `/api`), request logging, `express.json({ limit: "5mb" })`,
`cookieParser`, CORS restricted to `CLIENT_URL` with credentials, then routes, then the
production static-serving block, 404 handler, and the global error handler.

### 3.8 Observed implementation gaps (use for Challenges and Future Scope)

1. CBC mode lacks authentication → ciphertext malleability, no tamper detection.
2. Single fixed key derivation salt shared by all messages.
3. Server-side decryption means the server sees plaintext → not true E2E.
4. Socket presence is an in-memory object → not multi-node safe; full online-set broadcast
   is O(n) per connect/disconnect.
5. No pagination; conversation history loads in full with an unbounded `$or` query.
6. No indexes on `senderId` / `receiverId` / `createdAt`.
7. `images: imageUrl` writes a string into an array field (Mongoose casts it, but the write
   shape does not match the declared model).
8. Rate-limiter values and their inline comments disagree (e.g. `loginLimiter` comment says
   "10 attempts", `max` is 100); the app-level limiter (100/15 min) is stricter than the
   route-level `GlobalLimiter` (10000/15 min), making the latter largely redundant.
9. `Backend.md` claims soft delete, Arcjet protection, and a `chatId` field; the code has
   none of these. Do not repeat those claims.
10. README claims typing indicators, read receipts, pagination, and token refresh; the code
    does not implement them.
11. Frontend `frontend/src/lib/encryption.js` reads `AES_SECRET_FRONTEND` rather than a
    `VITE_`-prefixed variable and uses a different key-derivation scheme than the backend.
12. `getCurrentUser` returns the user object directly, while `useAuthStore.checkAuth`
    expects `res.data.data.user` — an auth-restore mismatch.

---

## 4. Section-by-Section Writing Plan

### 4.1 Problem Statement

Scope: secure one-to-one messaging over untrusted networks and untrusted storage.

Cover:
- Messages are sensitive; storing them in plaintext makes database compromise equivalent to
  conversation disclosure.
- Real-time delivery requires a persistent, authenticated channel distinct from stateless
  HTTP request/response.
- Security controls must not destroy usability: instant message appearance, offline
  delivery, image sharing, presence.
- Many student/indie chat systems implement either real-time delivery **or** security
  hardening, rarely both coherently.

Do **not** claim that existing systems are insecure in general — frame it as a design gap in
lightweight deployments.

### 4.2 Background and Challenges

Cover, each tied to a concrete mechanism:
- **Authentication across two transports** — cookies work for HTTP; sockets need their own
  handshake verification, otherwise the realtime channel becomes an auth bypass.
- **Confidentiality without heavy cryptography** — symmetric encryption with per-message IVs
  versus key management complexity.
- **Presence tracking** — mapping users to connections, handling disconnects, avoiding stale
  online state.
- **Delivery confirmation** — distinguishing optimistic UI insertion from persisted delivery.
- **Attack surface** — NoSQL injection, XSS, parameter pollution, brute-force login,
  upload abuse.
- **Evolution/traceability** — documentation diverging from implementation as the system grows.

### 4.3 Objective

State as measurable goals, e.g.:
1. Persist no message plaintext in the database.
2. Deliver messages to online recipients without polling.
3. Authenticate every HTTP and socket request against the same identity source.
4. Enforce layered input sanitisation and rate limiting on all API surfaces.
5. Preserve perceived responsiveness through optimistic UI with server reconciliation.

### 4.4 Methodology

Implementation process, in the order it actually happened:
1. Schema-first modelling (`User`, `Message`) with refs and timestamps.
2. Auth layer: bcrypt pre-save hook → JWT generation (access + refresh) → httpOnly cookie
   issuance → `verifyJWT` middleware.
3. Cryptographic layer: `encryptText` / `decryptText` around persistence boundaries.
4. Message pipeline: Multer upload → Cloudinary (conditional) → encrypt → `Message.create`
   → decrypt response copy → conditional socket emit.
5. Realtime layer: handshake auth → `userSocketMap` → targeted `emit` → presence broadcast.
6. Frontend: Zustand stores for auth and chat, optimistic insertion, reconciliation on
   server response.
7. Hardening pass: Helmet CSP, sanitizers, HPP, rate limiters, validators.
8. Observability: Winston file/console transports, Morgan request logging.

Include the actual query used for conversation retrieval (bidirectional `$or`, ascending
`createdAt`) and the exact ciphertext format `ivHex:cipherHex`.

### 4.5 Data Acquisition and Preprocessing (Message Ingestion Pipeline)

This section must be honest: **no external corpus is used**. Describe instead:

- **Acquisition**: user-generated text and optional images submitted over
  `POST /api/messages/send/:id` as `multipart/form-data`.
- **Validation**: `express-validator` rules on auth payloads; controller-level rejection of
  empty messages ("must contain either text or an image"); `text` capped at 2000 chars by
  the schema; JSON/urlencoded bodies capped at 5 MB.
- **Sanitisation**: `express-mongo-sanitize` (operator stripping), `xss-clean` (markup
  neutralisation), `hpp` (duplicate parameter collapse).
- **Transformation**: text → AES-256-CBC ciphertext with fresh 16-byte IV; images → temp
  disk via Multer → Cloudinary secure URL → temp file cleanup.
- **Storage**: ciphertext + URL in MongoDB; decryption deferred to read time.
- **Preprocessing on read**: bidirectional query, ascending sort, per-message decryption,
  response envelope (`ApiResponse`).

If an evaluation dataset is needed later, state it explicitly as synthetic traffic generated
by scripted clients.

### 4.6 Our Proposed Framework

Distinguish from Methodology: Methodology = *how it was built*; Framework = *the resulting
architecture and why each layer exists*.

Layers to describe (with a diagram):
1. **Client layer** — React 19 + Zustand (`useAuthStore`, `useChatStore`), optimistic
   rendering, socket listeners.
2. **Edge/API layer** — Express with Helmet/CSP, CORS with credentials, sanitizers,
   global + route rate limiters, body limits.
3. **Identity layer** — bcrypt credentials, access/refresh JWTs, httpOnly cookies,
   `verifyJWT` for HTTP, cookie-token handshake verification for sockets.
4. **Domain layer** — auth and message controllers, validation, response/error wrappers.
5. **Cryptographic layer** — scrypt-derived 256-bit key, per-message IV, `iv:ciphertext`
   envelope, encrypt-on-write / decrypt-on-read.
6. **Persistence layer** — MongoDB collections with ObjectId references and timestamps.
7. **Realtime layer** — Socket.IO server, authenticated handshake, `userSocketMap`, targeted
   emission, presence broadcast.
8. **External services** — Cloudinary (media), Resend (transactional email), Winston
   (audit/log).

Justify each layer by the threat or requirement it addresses. Explicitly position the design
as **encryption at rest with an authenticated realtime channel**, not E2E.

### 4.7 Results (Functional, Temporal and Security)

Only report what is measured. Suggested protocol:

**Functional**
- Send text, send image, send text+image; verify optimistic message is replaced by the
  server record exactly once (no duplicates).
- Receiver online → message appended via socket event; receiver offline → message persisted
  and retrieved on next `GET /api/messages/:id`.
- Presence: connect two clients, verify online-set broadcast on connect and disconnect.
- Auth enforcement: unauthenticated HTTP request → 401; unauthenticated socket handshake →
  rejected.
- Bidirectional history ordering correctness.

**Temporal**
- Measure, with timestamps around the request and around the socket event:
  - `POST /api/messages/send/:id` round-trip latency.
  - Server-receipt → receiver-socket-event latency.
  - `GET /api/messages/:id` latency vs. message count (1, 10, 100, 1000) to expose the
    missing pagination.
  - Encryption/decryption overhead: time `encryptText`/`decryptText` over N iterations and
    report mean/median/p95.
- Report environment (local machine, Node version, MongoDB local/Atlas) — these are
  single-node measurements and must be labelled as such.

**Security**
- Inspect the database directly and confirm `text` is ciphertext matching `^[0-9a-f]{32}:`
  while images remain plaintext URLs.
- Demonstrate CBC absence of integrity: flip a ciphertext byte and show decryption either
  yields garbage or throws, with no verification failure signal.
- Rate limiting: exceed limits and record 429 responses; note the effective limit is the
  app-level 100/15 min.
- Header inspection: confirm CSP, `X-Content-Type-Options`, HSTS (if HTTPS), and that
  Cloudinary is the only permitted external origin for `img-src`/`connect-src`.
- Auth: expired/absent cookie → rejected on both HTTP and socket.

Present results as tables; there is no spatial or frequency data to present.

### 4.8 Conclusion

- Restate what was built and what each layer guarantees.
- State the measured outcomes (delivery works, plaintext absent at rest, auth enforced).
- State the boundary honestly: server-side decryption, CBC without authentication, and
  single-node presence mean the system is secure-at-rest and authenticated, but not
  end-to-end and not horizontally scalable.

### 4.9 Future Scope and Enhancements

Prioritised, each tied to a gap in §3.8:
1. Replace CBC with AES-256-GCM (authenticated encryption) or add an HMAC over the
   ciphertext; rotate IV handling accordingly.
2. Move to true E2E: per-device key pairs, client-side encryption, server stores ciphertext
   only; align frontend key derivation with backend (or eliminate server decryption).
3. Redis adapter for Socket.IO + shared presence store for horizontal scaling.
4. Cursor-based pagination and incremental history loading; compound indexes on
   `(senderId, receiverId, createdAt)`.
5. Read receipts and typing indicators (currently claimed in docs, absent in code) with
   persisted delivery states.
6. Refresh-token rotation endpoint and revocation list.
7. Fix `images` write shape (array) and add upload constraints (MIME allow-list, size caps).
8. Reconcile rate-limiter values with their stated intent; make limits configurable.
9. Group chat via a `Chat`/`Conversation` collection and membership model.
10. Automated test suite (integration + socket tests) and CI; the repo currently has no
    tests (`npm test` is a placeholder).
11. Fix the `/auth/me` response-shape mismatch and the frontend env-variable naming bug.
12. Align `README.md` / `Backend.md` with implementation or implement the claimed features;
    add API/architecture diagrams.

### 4.10 References

Cite primary sources only:
- NIST FIPS 197 (AES); NIST SP 800-38A (CBC mode); NIST SP 800-132 (PBKDF/scrypt context).
- RFC 7519 (JWT); RFC 6749 (OAuth 2.0, for token-flow comparison).
- OWASP Top 10 (2021) — injection, broken access control, cryptographic failures.
- OWASP Application Security Verification Standard (ASVS) — session and crypto chapters.
- Socket.IO documentation — rooms, adapters, authentication middleware.
- MongoDB / Mongoose documentation — schema references, `select`, sanitisation.
- bcrypt paper (Provos & Mazières, 1999).
- Express, Helmet, express-rate-limit documentation.
- Cloudinary and Resend API documentation.
- Prior work on secure messaging protocols (e.g. Signal protocol / X3DH) for the E2E
  comparison in Future Scope.

---

## 5. Claims That Must Not Appear

| Forbidden claim | Why |
| --- | --- |
| "End-to-end encryption" | Server decrypts before responding; ciphertext exists only at rest |
| "Authenticated encryption" | CBC mode with no MAC/tag |
| "Spatial / frequency analysis" | No such data or processing exists |
| "Soft delete of messages" | No delete endpoint or `isDeleted` field in code |
| "Arcjet protection" | Not a dependency; `express-rate-limit` is used instead |
| "Typing indicators / read receipts implemented" | Documented in README, absent in code |
| "Pagination" | No pagination logic anywhere |
| "Token refresh mechanism" | Refresh tokens generated and stored, never consumed |
| "Multi-node / scalable realtime" | In-memory `userSocketMap`, no adapter |
| "Dataset of N messages" | No dataset exists unless one is generated and documented |

---

## 6. Open Items (need author input)

1. Paper title, author affiliation, target venue/format (IEEE / ACM / university template).
2. Whether empirical numbers will be collected (recommended) or the Results section will be
   qualitative only.
3. Whether the paper should present the *current* system honestly (recommended) or a
   *proposed* improved design (GCM + E2E) as the main contribution.
4. Page/length budget — determines whether Methodology and Framework are merged.
5. Whether images/figures (architecture diagram, flow diagram, latency chart) will be
   produced.
