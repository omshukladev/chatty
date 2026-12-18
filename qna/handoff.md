# Chatty — Team Handoff (Explained in Plain English)

**Who this is for:** teammates who did not write the code.
**Goal:** after reading this, you can explain what the project is, what each folder and package
does, why there is an API, where messages are stored, how to demo it, and what is still missing.

You do **not** need to learn programming to understand this document. Every technical word is
explained the first time it appears, and there is a glossary at the end.

---

## 0. How to use this document

Pick a reading path:

| If you have… | Read |
| --- | --- |
| A few minutes before a meeting | §21 Cheat sheet, then §19 Done / not done |
| A free evening | §1–§13 in order |
| To run the demo | §14 Run, §15 Deployment, §17 Troubleshooting, §18 Atlas demo |
| To answer questions in a viva | §12 Security, §23 Depth limits, §24 Viva, §25 Self-test |
| To write the paper | `context.md` first, then §3, §10, §11 here |

**Contents**

1. What are we building?
2. The four moving parts
3. The whole system on one page (diagram)
4. What is an API and why
5. Why Socket.IO
6. Backend folder structure
7. Frontend folder structure
8. How the chat screen is assembled
9. Every package, explained
10. What is stored in the database
11. How the main features work
12. Security, explained without jargon
13. The `.env` file
14. How to run the project
15. Deployment
16. Git basics
17. Troubleshooting
18. Demo: proving encryption works
19. What is finished, what is not
20. What each teammate can do
21. One-page cheat sheet
22. Glossary
23. Depth limits: what you are not expected to defend
24. Simple answers for viva
25. Self-test
26. Self-test answers
27. Where to look next

---

## 1. What are we building?

**Chatty** is a private messaging website — a small WhatsApp built for the web.

Two people create accounts, log in, see who is online, and send each other text messages and
pictures. When the other person is online, the message appears instantly without refreshing.
Messages are saved in the database in **scrambled (encrypted) form**, so anyone who opens the
database directly cannot read the conversation.

Analogy: Chatty is a **private courier service**.

- You write a letter and hand it to the courier.
- The courier locks it in a box before storing it in the warehouse.
- Nobody at the warehouse can read the letter.
- When your friend is home, the courier delivers it immediately.

That is the whole project.

---

## 2. The four moving parts

| Piece | What it is | Analogy |
| --- | --- | --- |
| **Frontend** | The website you see and click (`frontend/`) | The dining area of a restaurant |
| **Backend** | The hidden program that does the work (`backend/`) | The kitchen |
| **Database** | Where data is permanently stored (MongoDB) | The pantry / warehouse |
| **Outside services** | Other companies' services we rent | Suppliers who deliver ingredients |

- **Frontend** = React + Vite. Runs in the browser.
- **Backend** = Node.js + Express. Runs on a server.
- **Database** = MongoDB Atlas, database name **`chatty`**.
- **Cloudinary** = stores uploaded pictures.
- **Resend** = sends the welcome email after signup.

The user only ever sees the frontend. Everything else is invisible.

---

## 3. The whole system on one page

```
 ┌──────────────────────────────────────────────────────────────┐
 │                         YOUR BROWSER                         │
 │  React app (frontend/src)                                    │
 │  Zustand stores: useAuthStore (who am I), useChatStore       │
 │  Tailwind UI, sounds, toasts                                 │
 └───────────────┬──────────────────────────────┬───────────────┘
                 │                              │
      HTTPS requests (Axios)          Persistent connection (Socket.IO)
      "do this, here is my cookie"    "push new messages to me"
                 │                              │
                 ▼                              ▼
 ┌──────────────────────────────────────────────────────────────┐
 │                   BACKEND (Node.js + Express)                │
 │                                                              │
 │  app.js: Helmet + CSP · CORS · sanitizers · rate limit · logs│
 │                                                              │
 │   /api/auth/*           /api/messages/*         socket.js    │
 │        │                      │                     │        │
 │        ▼                      ▼                     ▼        │
 │  auth.controller      message.controller      userSocketMap  │
 │        │                      │                     │        │
 │        └──────────┬───────────┴─────────────────────┘        │
 │                   ▼                                          │
 │      Mongoose models: User, Message                          │
 └───────────────────┬──────────────────────────┬───────────────┘
                     │                          │
                     ▼                          ▼
          ┌────────────────────┐      ┌─────────────────────────┐
          │      MongoDB       │      │    Outside services     │
          │  Atlas · "chatty"  │      │  Cloudinary → images    │
          │  users, messages   │      │  Resend    → email      │
          └────────────────────┘      └─────────────────────────┘
```

### What happens to one message, in order

```
You press Send
   │
   ├─1─ browser adds a temporary grey message ("Sending")        ← feels instant
   │
   ├─2─ POST /api/messages/send/:id  + your login cookie
   │
   ├─3─ backend checks: logged in? allowed? not spamming?
   │
   ├─4─ backend encrypts the text → "ivHex:cipherHex"
   │
   ├─5─ if there is an image: upload to Cloudinary, delete temp file
   │
   ├─6─ save in MongoDB: sender, receiver, ciphertext, image URL
   │
   ├─7─ is the receiver online?
   │       yes → push "newMessage" to that person's socket
   │       no  → nothing extra; they will fetch it later
   │
   └─8─ backend replies with the saved message
           → the temporary message is replaced (never duplicated)
```

---

## 4. What is an API, and why do we need one?

**API** stands for *Application Programming Interface*. Ignore the scary name. An API is just
**a fixed list of requests the frontend is allowed to send to the backend**.

Analogy: in a restaurant you cannot walk into the kitchen. You tell the **waiter**, the waiter
takes the order to the kitchen, and brings back the food. The waiter is the API. The menu is the
list of allowed requests.

The frontend cannot touch the database directly. It asks through `/api/...` URLs:

| What the frontend asks | URL | What the backend does |
| --- | --- | --- |
| "Create my account" | `POST /api/auth/signup` | Checks the data, saves the user |
| "Log me in" | `POST /api/auth/login` | Checks the password, sets login cookies |
| "Who am I?" | `GET /api/auth/me` | Returns the logged-in user |
| "Log me out" | `POST /api/auth/logout` | Clears the cookies, forgets the refresh token |
| "Change my picture" | `PUT /api/auth/update-profile` | Uploads to Cloudinary, saves the URL |
| "Show all people" | `GET /api/messages/contacts` | Every user except me |
| "Show my chats" | `GET /api/messages/chats` | People I have talked to |
| "Show our messages" | `GET /api/messages/:id` | Conversation with one person |
| "Send this message" | `POST /api/messages/send/:id` | Saves and delivers it |
| "Is the server alive?" | `GET /api/healthcheck` | Health status |

Why not let the frontend read the database directly?

1. **Security** — the database password would be visible in the browser.
2. **Rules** — the backend can say "you are not logged in, go away".
3. **Consistency** — every client uses the same rules.

---

## 5. Why Socket.IO when we already have an API?

The API works like **posting a letter**: you ask, you wait, you get a reply. That is fine for
"give me my messages".

But in a chat, the other person's message must appear **while you are just sitting there**. With
only the API, your page would keep asking "anything new? anything new?" every second. Slow and
wasteful.

Socket.IO works like a **phone call that stays connected**. Once open, the server can push a
message to you the instant it happens.

Both are used together:

- **API (Axios)** → actions you start: login, loading history, sending.
- **Socket (Socket.IO)** → events the server pushes: new message, online/offline status.

---

## 6. Backend folder structure (`backend/`)

```
backend/
├── index.js                 Starts the server: DB connection, HTTP server, sockets
├── app.js                   Express setup: security, logging, CORS, routes, errors
├── constants.js             Shared constants (includes DB_NAME = "chatty")
├── db/
│   └── db.js                Connects to MongoDB
├── models/                  "Shape" of the data (like table definitions)
│   ├── user.model.js        What a user looks like
│   └── message.model.js     What a message looks like
├── controllers/             The actual logic ("do the work")
│   ├── auth.controller.js   signup, login, logout, me, update profile
│   ├── message.controller.js contacts, chats, history, send message
│   └── healthCheck.controller.js  "Is the server alive?"
├── routes/                  The menu: which URL calls which controller
│   ├── auth.route.js
│   ├── message.route.js
│   └── healthCheck.route.js
├── middlewares/             Guards that run before the controller
│   ├── auth.middleware.js        verifyJWT: "are you logged in?"
│   ├── socket.auth.middleware.js Same, for the socket connection
│   ├── multer.middleware.js      Handles file uploads
│   └── validator.middleware.js   Turns validation errors into clean messages
├── validators/
│   └── validator.js         Input rules (email format, password length)
├── socket/
│   └── socket.js            Socket.IO setup, online map, live delivery
├── utils/                   Reusable helpers
│   ├── encryption.js        Lock (encrypt) / unlock (decrypt) message text
│   ├── token.js             Creates login tokens
│   ├── cloudinary.js        Uploads images to Cloudinary
│   ├── rateLimiters.js      "Too many attempts" protection
│   ├── apiError.js          Standard error format
│   ├── apiResponse.js       Standard success format
│   ├── asyncHandler.js      Catches errors so the server does not crash
│   ├── logger.js            Writes app.log / error.log
│   └── loggerHelpers.js     Request logging helpers
├── emails/
│   ├── sendEmail.js         Connects to Resend
│   ├── emailHandlers.js     Sends the welcome email
│   └── emailTemplates.js    HTML design of the email
└── public/
    └── temp/                Temporary storage for uploads before Cloudinary
```

**The pattern to remember:** `route → middleware → controller → model/database`.

1. **Route** says "this URL is allowed".
2. **Middleware** checks "are you allowed?" (logged in, not spamming).
3. **Controller** does the work.
4. **Model** reads/writes the database.

If someone asks "where does sending a message happen?", the answer is:
`routes/message.route.js` → `controllers/message.controller.js` → `models/message.model.js`.

---

## 7. Frontend folder structure (`frontend/`)

```
frontend/
├── index.html               The single HTML page the browser loads
├── vite.config.js           Build settings
├── tailwind.config.js       Design system: colours, fonts, spacing
├── public/
│   ├── avatar.png           Default profile picture
│   ├── login.png, signup.png  Illustrations for auth pages
│   └── sounds/              Keyboard clicks, mouse click, notification sound
└── src/
    ├── main.jsx             Entry point: mounts React into the page
    ├── App.jsx              Routes: "/" chat, "/login", "/signup"
    ├── index.css            Global styles and Tailwind setup
    ├── pages/               Full screens
    │   ├── ChatPage.jsx     Main screen (sidebar + conversation)
    │   ├── LoginPage.jsx
    │   └── SignUpPage.jsx
    ├── components/          Smaller reusable UI pieces
    │   ├── AuthLayout.jsx              Shared layout for login/signup
    │   ├── ActiveTabSwitch.jsx         Chats / Contacts tab switch
    │   ├── ChatsList.jsx               List of conversations
    │   ├── ContactList.jsx             List of all users
    │   ├── ChatContainer.jsx           The conversation area
    │   ├── ChatHeader.jsx              Top bar of the conversation
    │   ├── MessageInput.jsx            Text box + image upload + send
    │   ├── ProfileHeader.jsx           User info + avatar
    │   ├── NewMessageToast.jsx         Pop-up when a message arrives
    │   ├── PageLoader.jsx              Loading screen
    │   ├── MessagesLoadingSkeleton.jsx Placeholder while messages load
    │   ├── UsersLoadingSkeleton.jsx    Placeholder while users load
    │   ├── NoChatHistoryPlaceholder.jsx Empty state
    │   ├── NoChatsFound.jsx            Empty state
    │   └── NoConversationPlaceholder.jsx Empty state
    ├── store/               Shared app memory (Zustand)
    │   ├── useAuthStore.js  Who is logged in, socket, online users
    │   └── useChatStore.js  Messages, chats, unread counts, sounds
    ├── lib/
    │   ├── axios.js         The API client (talks to backend)
    │   ├── notify.jsx       Shows the "new message" pop-up
    │   └── encryption.js    Unused helper (see §19)
    └── hooks/
        └── useKeyboardSound.js  Plays typing sounds
```

**What is a "store"?** The app's shared memory. Without it, every component would pass data up
and down manually. `useAuthStore` remembers who is logged in. `useChatStore` remembers messages,
the selected person, unread counts, and sound preferences.

---

## 8. How the chat screen is assembled

The main screen is built from small pieces. This is the part people usually cannot answer, so
memorise this tree:

```
ChatPage.jsx
│
├── header (masthead)
│   ├── "Chatty." logo
│   ├── "N online" counter
│   ├── sound on/off button
│   └── logout button
│
├── left rail  <aside>
│   ├── ProfileHeader      → your avatar, name
│   ├── ActiveTabSwitch    → Chats | Contacts
│   ├── ChatsList          → shown when tab = "chats"
│   ├── ContactList        → shown when tab = "contacts"
│   └── footer             → "Encrypted at rest · AES-256-CBC"
│
└── conversation  <section>
    ├── if a person is selected → ChatContainer
    │     ├── ChatHeader
    │     ├── message list
    │     │     ├── MessagesLoadingSkeleton   (while loading)
    │     │     ├── NoChatHistoryPlaceholder (empty conversation)
    │     │     └── message bubbles          (with "Sending", "Not sent · Retry", time)
    │     └── MessageInput
    │
    └── if nobody is selected → NoConversationPlaceholder
```

Outside `ChatPage`:

- `App.jsx` decides which page you see and redirects guests to `/login`.
- `PageLoader` shows while the app checks whether you are logged in.
- `Toaster` shows small success/error messages anywhere in the app.
- `NewMessageToast` appears through `lib/notify.jsx` when a message arrives in another chat.

**One-sentence answer if asked:** "ChatPage is a two-column layout: a left rail with your
profile, a Chats/Contacts tab switch and the list, and a right side that renders ChatContainer
after you pick a person."

---

## 9. Every package, explained

These are installed libraries. We did not write them; we use them.

### Backend — needed to run the app

| Package | What it does | Why we use it |
| --- | --- | --- |
| `express` | Web framework for Node.js | Creates the server and all `/api` routes |
| `mongoose` | Talks to MongoDB in a structured way | Defines User and Message, runs queries |
| `socket.io` | Real-time, two-way connection | Pushes new messages and online status |
| `jsonwebtoken` | Creates and checks login tokens | Proof of "this person is logged in" |
| `bcrypt` | One-way password scrambling | Passwords are never stored readable |
| `cookie-parser` | Reads cookies sent by the browser | Gets the login token |
| `cors` | Controls which website may call the API | Blocks random websites from using our API |
| `dotenv` | Loads secrets from `.env` | Keeps keys out of the code |
| `helmet` | Adds security headers | Tells the browser which sources are allowed |
| `express-rate-limit` | Limits repeated requests | Stops brute-force and spam |
| `express-validator` | Checks input format | Rejects bad emails and short passwords |
| `express-mongo-sanitize` | Removes dangerous DB operators | Stops NoSQL injection |
| `xss-clean` | Cleans HTML/script from input | Stops script injection |
| `hpp` | Blocks duplicate query parameters | Stops parameter pollution |
| `multer` | Receives uploaded files | Saves images temporarily before upload |
| `cloudinary` | Cloud image storage | Stores profile pictures and chat images |
| `resend` | Email delivery service | Sends the welcome email |
| `winston` | Writes log files | Debugging and audit trail |
| `morgan` | Logs HTTP requests | Shows requests in the console |

### Backend — installed but not used

| Package | Note |
| --- | --- |
| `mongoose-aggregate-paginate-v2` | Pagination helper. Nothing imports it. Safe to remove unless pagination is added. |

### Frontend — needed to run the app

| Package | What it does | Why we use it |
| --- | --- | --- |
| `react` + `react-dom` | Builds the interface from components | The whole UI is components |
| `react-router` | Changes pages without reloading | `/`, `/login`, `/signup` |
| `socket.io-client` | Browser side of Socket.IO | Receives live messages |
| `axios` | Sends API requests | Calls the backend, keeps cookies attached |
| `zustand` | Simple shared state | Login state and chat state |
| `react-hot-toast` | Small notifications | Success/error messages, new-message pop-up |
| `lucide-react` | Icon set | Send, image, logout, volume icons |
| `crypto-js` | JavaScript cryptography | Only used by the unused `lib/encryption.js` |

### Frontend — build and styling tools

| Package | What it does |
| --- | --- |
| `vite` | Dev server and production build tool |
| `tailwindcss` + `postcss` + `autoprefixer` | Utility CSS framework and its build steps |
| `eslint` + plugins | Flags code mistakes and style issues |
| `@vitejs/plugin-react` | Lets Vite understand React files |

> The README mentions DaisyUI. It is **not** installed and **not** used. The design is plain
> Tailwind with a custom "paper and ink" palette in `tailwind.config.js`.

---

## 10. What is stored in the database?

MongoDB stores **collections** (think: tables) of **documents** (think: rows written as JSON).
The database is called **`chatty`**.

### Collection 1: `users`

| Field | Meaning | Notes |
| --- | --- | --- |
| `email` | Login email | Must be unique |
| `password` | Scrambled password | bcrypt hash, never readable |
| `fullName` | Display name | Shown in chat |
| `profilePic` | Picture URL | Default `avatar.png` |
| `refreshToken` | Long-lived login token | Cleared on logout |
| `createdAt`, `updatedAt` | Timestamps | Automatic |

### Collection 2: `messages`

| Field | Meaning | Notes |
| --- | --- | --- |
| `senderId` | Who sent it | Reference to a user |
| `receiverId` | Who receives it | Reference to a user |
| `text` | Message text | Stored **encrypted**, max 2000 characters |
| `images` | Picture URL(s) | Plain URL, **not** encrypted |
| `createdAt`, `updatedAt` | Timestamps | Used to sort the conversation |

To load a conversation between A and B, the backend asks for messages where
"A→B **or** B→A", sorted by time. That is why both sides see the same history.

---

## 11. How the main features work

### 11.1 Signup

1. Fill name, email, password on `SignUpPage.jsx`.
2. Frontend sends `POST /api/auth/signup`.
3. **Rate limiter** checks you are not spamming.
4. **Validator** checks email format and password length.
5. `auth.controller.js` checks the email is not already used.
6. The **User model** hashes the password with bcrypt (`pre("save")` hook) and saves.
7. Two tokens are created and placed in **httpOnly cookies**.
8. A welcome email is sent through Resend (if it fails, signup still succeeds).
9. Frontend saves the user in `useAuthStore` and opens the socket connection.

### 11.2 Login and "staying logged in"

1. Frontend sends `POST /api/auth/login`.
2. Backend finds the user and compares the password with bcrypt.
3. On success, access + refresh tokens go into httpOnly cookies.
4. Because cookies are **httpOnly**, JavaScript cannot read them — this protects against token
   theft through injected scripts.
5. On every page load, `App.jsx` calls `checkAuth()` → `GET /api/auth/me`.
6. If the cookie is valid, you stay logged in. The user object is also cached in localStorage
   (key `auth-storage`) so the screen appears instantly — the cookie, not localStorage, is what
   the server trusts.
7. Logout clears both cookies and empties `refreshToken` in the database.

### 11.3 Sending a message

1. Type in `MessageInput.jsx` and press send.
2. `useChatStore.sendMessage()` immediately adds a **temporary** message marked "Sending" so it
   feels instant ("optimistic UI").
3. Frontend sends `POST /api/messages/send/:id` with text and/or an image.
4. Backend encrypts the text (`ivHex:cipherHex`, AES-256-CBC).
5. If there is an image: Multer saves it temporarily → Cloudinary upload → temp file deleted.
6. Backend saves the message in MongoDB (encrypted text + image URL).
7. Backend makes a decrypted copy and:
   - returns it to the sender, and
   - if the receiver is online, emits it to that person's socket.
8. The sender replaces the temporary message with the real saved one.
9. If sending fails, the bubble shows "Not sent · Retry" and the Retry button re-sends it.

### 11.4 Receiving a message live

1. The receiver's socket was authenticated at connect time.
2. The server knows "user X is on socket Y" via an in-memory map.
3. Server emits `newMessage` to that socket only — not to everyone.
4. The receiver's `useChatStore` handler:
   - appends the message if that chat is open,
   - otherwise increments an **unread counter** and shows a pop-up,
   - plays a sound if sounds are enabled.

### 11.5 Online / offline status

- Socket connects → user id added to the map.
- Socket disconnects → user id removed.
- After every change the server broadcasts the full online list to all clients.
- The frontend uses it for the "N online" counter and green dots.

### 11.6 Reconnect and catch-up

When the tab regains focus or the socket reconnects, `ChatPage.jsx` silently re-fetches chat
partners and the open conversation. This prevents missed messages after a network drop.

### 11.7 Profile picture

`PUT /api/auth/update-profile` → Multer receives the file → Cloudinary upload → URL saved.
The frontend converts a chosen image to a File before sending.

---

## 12. Security, explained without jargon

| Protection | Plain meaning | Where |
| --- | --- | --- |
| **Password hashing (bcrypt)** | Passwords become a one-way scramble. Even we cannot read them. | `user.model.js` |
| **JWT login tokens** | A signed ID card. The server can verify it issued it. | `utils/token.js` |
| **httpOnly cookies** | The browser sends the ID card automatically; page scripts cannot read it. | `auth.controller.js` |
| **Socket authentication** | The socket must prove identity before it is accepted. | `socket.auth.middleware.js` |
| **Encryption at rest (AES-256-CBC)** | Message text is scrambled before saving. | `utils/encryption.js` |
| **Rate limiting** | Too many requests → temporary block (HTTP 429). | `app.js`, `utils/rateLimiters.js` |
| **Input validation** | Bad emails, short passwords, empty messages rejected. | `validators/`, controllers |
| **Sanitisation** | Dangerous DB operators and HTML/scripts stripped. | `app.js` |
| **Security headers (Helmet + CSP)** | The browser is told which external sources are allowed. | `app.js` |
| **CORS** | Only our frontend may call the API with credentials. | `app.js` |

### Hashing vs encryption

- **Hashing** (passwords): one-way. We never need to read it back; we only compare.
- **Encryption** (messages): two-way. We must read it back, so a key exists.

### The honesty point

This is **encryption at rest**, not true **end-to-end encryption**. The server decrypts the
message before sending it to your browser. So:

- ✅ Someone who steals the database cannot read messages.
- ❌ The server itself can read messages while they pass through.
- ❌ CBC mode does not detect tampering.

Say this plainly. It is in `context.md` and it makes the project credible.

---

## 13. The `.env` file — secret settings

The `.env` file holds passwords and API keys. It must **never** be committed or shared on
WhatsApp. It is already listed in `.gitignore`.

| Variable | Used for |
| --- | --- |
| `PORT` | Backend port (4000) |
| `NODE_ENV` | `development` or `production` |
| `CLIENT_URL` | Frontend address, allowed by CORS and used in emails |
| `MONGODB_URI` | Database connection string |
| `ACCESS_TOKEN_SECRET` / `ACCESS_TOKEN_EXPIRY` | Short-lived login token |
| `REFRESH_TOKEN_SECRET` / `REFRESH_TOKEN_EXPIRY` | Long-lived login token |
| `AES_SECRET` | Key used to encrypt messages |
| `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_FROM_NAME` | Welcome email |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image uploads |

Frontend has its own `.env`. Vite only exposes variables that start with `VITE_`.

If `AES_SECRET` is missing, the backend crashes at startup — this is the most common "it worked
yesterday" cause.

---

## 14. How to run the project

**You need:** Node.js, the MongoDB URI, and the `.env` file from the project owner.

```bash
# 1. Install backend packages (from project root)
npm install

# 2. Install frontend packages
cd frontend && npm install && cd ..

# 3. Start the backend (terminal 1)
npm run dev          # http://localhost:4000

# 4. Start the frontend (terminal 2)
cd frontend
npm run dev          # http://localhost:5173
```

Build for production:

```bash
npm run build        # installs + builds the frontend into frontend/dist
npm start            # NODE_ENV=production, serves API + built frontend
```

There is **no test command** yet: `npm test` is a placeholder that exits with an error.

---

## 15. Deployment — how it gets on the internet

The README links a live demo on **Render**. The repo contains no Render config file, so the
settings below come from `package.json` and `app.js`; if the dashboard differs, trust the
dashboard.

### One web service is enough

In production, `app.js` serves the built frontend itself:

```
if (NODE_ENV === "production") → serve frontend/dist + catch-all to index.html
```

So the API, the socket server, and the website share one origin. That is why the frontend uses
`/api` and `/` (not `http://localhost:4000`) when not in development.

### Settings to use

| Setting | Value |
| --- | --- |
| Root directory | repository root |
| Build command | `npm run build` |
| Start command | `npm start` |
| Health check | `/api/healthcheck` |

`npm run build` installs root dependencies, installs frontend dependencies, and runs
`vite build` → output in `frontend/dist`.

### Environment variables

Add every backend variable from §13 in the hosting dashboard. Two extra points:

- `NODE_ENV=production` — required for static serving, secure cookies, and CORS behaviour.
- `VITE_*` variables are baked in **at build time**, not read at runtime. If a `VITE_` value
  changes, the site must be rebuilt.

### MongoDB Atlas access

Atlas only accepts connections from allow-listed IPs. Render's outbound IPs change, so either
add the current one or allow `0.0.0.0/0` (convenient, less secure). If the deploy logs say
`MONGODB connection FAILED`, this is almost always the cause.

### Cookies in production

Cookies are set with `secure: true` in production, so the site **must** be served over HTTPS.
Accessing the deployed app via plain HTTP will make login appear to succeed and then immediately
log you out.

---

## 16. Git basics (for everyone)

You do not need to write code to use Git safely.

```bash
git status                 # what changed?
git pull                   # get the latest from the team
git checkout -b your-name-docs   # make your own branch
git add <file>             # choose what to include
git commit -m "Update handoff docs"
git push                   # share your branch
```

Rules:

1. **Never commit `.env`.** It is ignored; do not force-add it.
2. **Never commit `node_modules/`** (already ignored).
3. Do not commit `app.log` / `error.log` (already ignored).
4. If `frontend/dist` shows up in `git status`, ask before committing — build output usually
   should not be in the repo.
5. If you accidentally commit a secret, tell the owner immediately: the key must be rotated.
6. Pull before you start, commit small, write clear messages.

---

## 17. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `EADDRINUSE :::4000` | Backend already running | Stop the other terminal, or change `PORT` |
| Frontend on 5174 instead of 5173 | Port 5173 busy | Close the other Vite, or update `CLIENT_URL` |
| `MONGODB connection FAILED` | Wrong URI, no internet, IP not allow-listed | Check `.env` and Atlas Network Access |
| Backend crashes on start with scrypt/AES error | `AES_SECRET` missing | Add it to `.env` |
| Login works, then immediately logged out | Cookie not stored: HTTP instead of HTTPS, or different site | Use HTTPS in production; keep frontend and API on one origin |
| CORS error in console | `CLIENT_URL` does not match the browser URL | Fix `CLIENT_URL`, restart backend |
| No online users / no live messages | Socket not connected (cookie or URL issue) | Check Network tab, `CLIENT_URL`, login state |
| Images broken | CSP blocks the source, or Cloudinary upload failed | Check CSP in `app.js`, check Cloudinary keys |
| `429 Too many requests` | Rate limit hit (100 requests / 15 min) | Wait, or restart the dev backend (limits are in memory) |
| "Profile update failed" when changing only the name | Backend requires an image file | Known issue, see §19 |
| Blank page after `npm start` | `frontend/dist` missing or `NODE_ENV` not production | Run `npm run build` first |
| Message sends but receiver sees nothing | Receiver offline, or their socket never authenticated | Check both browsers are logged in |

---

## 18. Demo: proving encryption works

This is the strongest moment in any presentation. Do it with two test accounts only — never show
real user data.

### Before the demo

1. Both accounts logged in, in two different browsers (or one normal + one private window).
2. Both windows visible side by side.
3. MongoDB Atlas open in a third tab, already logged in (owner's account).
4. Sound enabled on one browser so the notification is audible.

### The Atlas steps

1. Go to **cloud.mongodb.com** → your project → **Database** → **Browse Collections**.
2. Open database **`chatty`**.
3. Open collection **`messages`**. Sort so the newest document is visible.
4. Point at the `text` field. It looks like:

   ```
   a3f19c0b7d2e4f6a8b1c3d5e7f901234:9f8e7d6c5b4a39281706f5e4d3c2b1a0
   ```

   Say: "The first 32 characters are the random IV, the rest is the ciphertext. Neither is
   readable."
5. Send the same word twice, then refresh Atlas. Point out that the ciphertext is **different
   both times** — that is the random IV doing its job.
6. Open collection **`users`**. Point at `password`:

   ```
   $2b$10$N9qo8uLOickgx2ZMRZoMye...
   ```

   Say: "That is a bcrypt hash. We cannot reverse it; we can only compare."
7. Point at `images` in the message document. It is a normal Cloudinary URL.
   Say: "Images are not encrypted. Only text is. That is a known limitation."

### If something goes wrong

- **Atlas shows no data**: wrong cluster, or the app is pointing at a different URI. Check
  `MONGODB_URI`.
- **Text is readable**: the message was saved before encryption was added, or encryption is not
  running. Verify `encryptText` is imported in `message.controller.js`.
- **You cannot log in to Atlas**: use the owner's account; never ask for the password on a
  projector.

---

## 19. What is finished, what is not

Be honest. It makes the project look stronger, not weaker.

| Feature | Status |
| --- | --- |
| Signup, login, logout, session restore | ✅ Working |
| One-to-one text messaging | ✅ Working |
| Image messages | ✅ Working |
| Real-time delivery + online status | ✅ Working |
| Message encryption at rest | ✅ Working |
| Profile picture update | ✅ Working |
| Welcome email | ✅ Working |
| Optimistic UI with failed-message retry | ✅ Working |
| Unread counters + new-message pop-up | ✅ Working |
| Reconnect catch-up (focus / socket reconnect) | ✅ Working |
| Message delete / soft delete | ❌ Not implemented (docs claim it) |
| Pagination of history | ❌ Not implemented |
| Typing indicator | ❌ Not implemented (README claims it) |
| Read receipts | ❌ Not implemented (README claims it) |
| Token refresh endpoint | ❌ Not implemented |
| Group chats | ❌ Not implemented |
| Multi-server scaling (Redis) | ❌ Not implemented |
| Automated tests | ❌ None |

### Known issues worth mentioning if asked

1. `frontend/src/lib/encryption.js` is never imported, and its key handling differs from the
   backend. Delete it or fix it before claiming client-side decryption.
2. The backend's update-profile endpoint requires an image file, so changing only the display
   name fails with a 400.
3. Signup rejects passwords of 4 characters or fewer, but the error text says "at least 8".
4. Rate-limiter comments do not match their values (login: comment says 10, value is 100;
   signup: comment says 10, value is 100 per hour).
5. `images` is declared as an array but the controller writes a single string. The frontend
   handles both shapes.
6. `ContactList.jsx` exports a function named `ChatsList` (works, but confusing).
7. CSP allows `'unsafe-inline'` and `'unsafe-eval'` for scripts, which weakens XSS protection.
8. No database indexes on message queries; full history is loaded each time.
9. No tests and no CI.

---

## 20. What each teammate can do

This is a group project; contribution does not have to mean writing code. Assign one owner per
row and agree a deadline in your own group chat.

| Area | Owner | Deliverable | Done when |
| --- | --- | --- | --- |
| Documentation | | `readme.md` matches reality; this file stays current | A new reader can run the app without asking questions |
| Manual testing | | Test checklist with pass/fail + screenshots | Every flow in §11 is tested, including failure cases |
| UI/UX review | | Phone + laptop review notes | Spacing, contrast, empty states, loading, errors all checked |
| Demo video | | Screen recording of the Atlas proof + live chat | Plays start to finish with no dead air |
| Presentation | | Slides built from §1–§12 | Someone who did not build it can present from the slides |
| Research paper | | Paper using `context.md` | Every claim appears in the verified-facts list |
| Evidence | | Latency numbers + ciphertext screenshots | Results section has real figures, not adjectives |
| Repo hygiene | | No secrets, no build output, clear commits | `git status` is clean and `.env` is untracked |
| Deployment | | Working live link + env vars documented | A stranger can open the link and sign up |

### Suggested demo script

1. Sign up as User A in one browser, User B in another.
2. Show the green online dots and the "N online" counter.
3. Send a text message — it appears instantly on the other side.
4. Send an image.
5. Turn sounds on and send another message — the receiver hears it and sees the pop-up.
6. Close one browser, send a message, reopen — history persists and unread count appears.
7. Open Atlas and show ciphertext (see §18).

---

## 21. One-page cheat sheet

### 30-second pitch

"Chatty is a secure real-time chat application. Users sign up with hashed passwords, receive
signed login tokens in httpOnly cookies, and exchange text and images over a persistent socket
connection. Messages are encrypted with AES-256 before they are stored, so the database never
contains readable text. The API is hardened with validation, sanitisation, rate limiting, and
security headers."

### Five claims you can defend

1. Real-time delivery uses Socket.IO with an authenticated handshake, not polling.
2. Message text is encrypted at rest; the database stores `iv:ciphertext`.
3. Passwords are bcrypt-hashed, never stored or logged.
4. Every HTTP route and the socket connection require a valid JWT.
5. The API is defended in layers: validation, sanitisation, CORS, rate limits, CSP.

### Three limitations you should volunteer

1. Not end-to-end: the server decrypts before responding.
2. CBC gives confidentiality but not integrity (no tamper detection).
3. Single-server presence tracking, no pagination or indexes, no automated tests.

### Four numbers worth remembering

| Number | Meaning |
| --- | --- |
| 100 requests / 15 min | Global API rate limit |
| 2000 characters | Maximum message length |
| 16 bytes | Random IV per message |
| 256 bits | AES key length |

### If you do not know the answer

Say: "That is a low-level implementation detail I would need to check, but the design decision
was X, and it lives in file Y." That is a professional answer. Guessing is not.

---

## 22. Glossary

| Word | Meaning |
| --- | --- |
| **API** | The fixed list of requests the frontend can send |
| **Endpoint** | One specific API URL, e.g. `/api/auth/login` |
| **Backend** | Server-side program; invisible to users |
| **Frontend** | The browser app users see |
| **Database** | Permanent storage for data |
| **Collection / Document** | MongoDB's version of a table / row |
| **Schema** | The rules for what a document may contain |
| **Model** | Code that represents a schema and runs queries |
| **Controller** | Function that performs an action |
| **Middleware** | A guard that runs before the controller |
| **Route** | Maps a URL + method to a controller |
| **JWT** | A signed token proving who you are |
| **Cookie** | Small data the browser stores and sends automatically |
| **httpOnly** | Cookie flag that hides it from page scripts |
| **Hash** | One-way scramble (passwords) |
| **Encryption** | Two-way scramble with a key (messages) |
| **IV** | Random value so identical messages encrypt differently |
| **Socket** | A connection that stays open for instant two-way messages |
| **CORS** | Browser rule about which sites may call the API |
| **Rate limit** | Maximum requests allowed in a time window |
| **Environment variable** | Configuration kept outside the code |
| **Deployment** | Putting the app on the internet |
| **Optimistic UI** | Showing a message before the server confirms it |
| **Zustand** | Small library for shared frontend state |
| **Vite** | Build tool and dev server for the frontend |
| **Tailwind** | CSS framework using utility class names |

---

## 23. Depth limits: what you are not expected to defend

You are expected to explain **design decisions and flows**. You are not expected to defend
low-level details.

**Not expected:**

- Why scrypt uses that specific salt or work factor.
- CBC padding internals, or the mathematics of AES.
- Socket.IO's wire protocol or reconnection algorithm.
- Zustand's internals.
- MongoDB query-planner behaviour.
- Why bcrypt cost is exactly 10.
- Every line of the CSP policy.

**Expected:**

- Why passwords are hashed and messages are encrypted.
- Why the app needs both an API and a socket.
- Why cookies are httpOnly.
- What "encryption at rest" means and why it is not E2E.
- Where each flow lives (`route → middleware → controller → model`).
- The limitations in §19 and the improvements in `context.md` §4.9.

Safe sentence for anything deeper: "That is an implementation detail; the decision was X and it
is in file Y."

---

## 24. Simple answers for viva

**Q: What does the project do?**
A secure real-time chat app. Two users exchange text and images instantly, and messages are
stored encrypted.

**Q: Why both REST API and Socket.IO?**
The API handles actions the user starts (login, history, sending). Socket.IO handles events the
server pushes (new message, online status).

**Q: How are passwords protected?**
bcrypt hashing. The original password is never stored, only a one-way hash.

**Q: How do you know a user is logged in?**
A signed JWT is stored in an httpOnly cookie. The backend verifies it on every protected request;
the socket handshake verifies it too.

**Q: How are messages protected?**
AES-256-CBC encryption before saving. The database stores only `iv:ciphertext`.

**Q: Is it end-to-end encrypted?**
No. It is encryption at rest; the server decrypts before sending to the browser. E2E is listed as
future work.

**Q: Why MongoDB?**
Users and messages are document-shaped and the schema is still evolving. MongoDB fits that and
supports reference-based relationships.

**Q: How does real-time delivery avoid sending to everyone?**
The server maps user id → socket id and emits only to the receiver's socket.

**Q: What if the receiver is offline?**
The message is saved. It appears when they open the conversation; an unread count is shown.

**Q: How do you prevent abuse?**
Rate limiting, validation, sanitisation against NoSQL injection and XSS, HPP protection, Helmet
headers, and CORS restricted to our frontend.

**Q: What happens if the network drops?**
The socket reconnects automatically, and the app re-fetches chats and the open conversation when
the tab regains focus.

**Q: What are the limitations?**
CBC has no tamper detection, the server can read plaintext, presence is single-server, no
pagination or indexes, no automated tests.

**Q: What would you improve first?**
Move to AES-256-GCM, then add pagination with indexes, then Redis for multi-server sockets.

---

## 25. Self-test

Answer these without looking. Then check §26.

1. What are the four moving parts of the system?
2. What is the difference between an API and a socket in this project?
3. What does the `messages` collection store in the `text` field?
4. Why can the server read your messages even though they are encrypted?
5. What does bcrypt do, and why is it different from encryption?
6. Where does the backend check whether you are logged in — for HTTP and for sockets?
7. What happens between pressing Send and the message appearing on the other screen?
8. What are the three limitations you should volunteer?
9. Which file decides whether a user sees `/login` or the chat screen?
10. How do you prove in the demo that messages are encrypted?

---

## 26. Self-test answers

1. Frontend, backend, database, outside services (Cloudinary, Resend).
2. The API is request/response for actions the user starts; the socket is a persistent connection
   used for server-pushed events.
3. Ciphertext in the form `ivHex:cipherHex` produced by AES-256-CBC.
4. Because decryption happens on the server before the message is returned to the browser. That is
   why it is encryption at rest, not end-to-end.
5. bcrypt is a one-way hash for passwords: we compare, we never reverse. Encryption is two-way
   because messages must be read again.
6. HTTP: `verifyJWT` middleware. Sockets: `socketAuthMiddleware` during the handshake.
7. Optimistic bubble → API call → auth/rate-limit checks → encrypt → optional Cloudinary upload →
   save in MongoDB → emit to receiver if online → response replaces the temporary bubble.
8. Not E2E, CBC lacks integrity, single-server presence with no pagination/indexes/tests.
9. `frontend/src/App.jsx`.
10. Open MongoDB Atlas → `chatty` → `messages`, show `text` is `ivHex:cipherHex`, and show that the
    same word encrypts differently each time.

---

## 27. Where to look next

| You want to… | Open |
| --- | --- |
| Understand the whole system technically | `qna/PROJECT_DEEP_SUMMARY.md` |
| Follow one request end to end | `qna/FLOW.md` |
| Write the research paper | `context.md` |
| See the full backend plan | `Backend.md` |
| See user-facing feature claims | `readme.md` (some claims are outdated) |
