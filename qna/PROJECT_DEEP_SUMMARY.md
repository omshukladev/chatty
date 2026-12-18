# Chatty Project Deep Summary

## 1) What this project is

Chatty is a full-stack one-to-one real-time chat application with:

- JWT cookie-based authentication
- Message encryption at rest using AES-256-CBC
- Socket.IO real-time delivery and online presence
- Image uploads via Multer + Cloudinary
- Profile picture updates
- Rate limiting and security middleware hardening

Primary stack:

- Backend: Node.js, Express, MongoDB/Mongoose, Socket.IO, JWT, bcrypt, Cloudinary, Resend
- Frontend: React + Vite, Zustand, Axios, Socket.IO client, Tailwind + DaisyUI

Live demo is documented in readme.md.

## 2) High-level architecture

### Backend shape

- Entry: backend/index.js creates HTTP server and initializes socket layer.
- App setup: backend/app.js wires security middleware, logging, API routes, static serving for frontend in production, 404, and global error handler.
- DB: backend/db/db.js manages Mongo connection.
- Routes:
  - /api/auth in backend/routes/auth.route.js
  - /api/messages in backend/routes/message.route.js
  - /api/health in backend/routes/healthCheck.route.js
- Controllers:
  - auth flow in backend/controllers/auth.controller.js
  - messaging flow in backend/controllers/message.controller.js
- Models:
  - User in backend/models/user.model.js
  - Message in backend/models/message.model.js
- Utilities:
  - JWT helper backend/utils/token.js
  - encryption backend/utils/encryption.js
  - API response/error wrappers backend/utils/apiResponse.js and backend/utils/apiError.js
  - async wrapper backend/utils/asyncHandler.js
  - rate limiters backend/utils/rateLimiters.js

### Frontend shape

- Router shell and auth guard logic: frontend/src/App.jsx
- Pages:
  - Chat page frontend/src/pages/ChatPage.jsx
  - Auth pages frontend/src/pages/LoginPage.jsx and frontend/src/pages/SignUpPage.jsx
- Global state:
  - Auth/socket state in frontend/src/store/useAuthStore.js
  - Chat/conversation state in frontend/src/store/useChatStore.js
- API client: frontend/src/lib/axios.js
- Optional frontend decrypt helper: frontend/src/lib/encryption.js
- UI components split for sidebar, chat list, message list, input, placeholders, loaders.

## 3) Data model summary

### User model

In backend/models/user.model.js:

- email (unique, lowercase, validated)
- password (select false, bcrypt-hashed in pre-save hook)
- fullName
- profilePic (default /avatar.png)
- refreshToken (stored server-side)
- timestamps

Methods:

- isPasswordCorrect(password)
- generateAccessToken()
- generateRefreshToken()

### Message model

In backend/models/message.model.js:

- senderId (ObjectId ref User)
- receiverId (ObjectId ref User)
- text (encrypted string in DB)
- images (array of string URLs)
- timestamps

## 4) Auth and session flow

### Signup

- Route: POST /api/auth/signup
- Middleware chain: signupLimiter -> validator rules -> validate -> signup controller
- Controller validates required fields and format, creates user, issues access + refresh tokens, sets secure httpOnly cookies, sends welcome email (non-blocking if email fails).

### Login

- Route: POST /api/auth/login
- Validates input, fetches user with password, bcrypt compare, issues tokens, sets cookies, returns user.

### Logout

- Route: POST /api/auth/logout
- Requires verifyJWT, clears refreshToken in DB, clears auth cookies.

### Current user

- Route: GET /api/auth/me
- verifyJWT populates req.user and response returns that user in ApiResponse data.

## 5) Messaging flow

### Send message

- Route: POST /api/messages/send/:id
- Requires verifyJWT and optional image upload middleware
- Encrypts text before DB write
- Uploads image to Cloudinary when provided
- Stores message
- Decrypts text for API response payload
- Emits newMessage to receiver socket if online

### Fetch conversation

- Route: GET /api/messages/:id
- Query fetches both sender/receiver directions, sorted by createdAt ascending
- Decrypts each message text before returning

### Contacts/chats

- GET /api/messages/contacts returns all users except self
- GET /api/messages/chats returns users with whom current user has messages

## 6) Real-time socket design

In backend/socket/socket.js:

- Socket auth middleware validates JWT from cookie header
- userSocketMap maps userId -> socketId
- On connection/disconnect, broadcasts getOnlineUsers list

In frontend/src/store/useAuthStore.js:

- connectSocket() establishes socket with credentials
- listens for getOnlineUsers and updates store

In frontend/src/store/useChatStore.js:

- subscribeToMessages() listens to newMessage and updates selected conversation
- includes optimistic UI replacement logic for sent messages

## 7) Security and reliability mechanisms

- Helmet CSP + extra CSP header in backend/app.js
- mongoSanitize, xss-clean, hpp
- cookieParser + CORS with credentials
- Rate limiting:
  - app-level limiter on /api in backend/app.js
  - route-specific loginLimiter, signupLimiter, GlobalLimiter in backend/utils/rateLimiters.js
- JWT auth middleware for HTTP routes and socket middleware for realtime channel
- bcrypt password hashing
- Temp file cleanup after cloud upload in backend/utils/cloudinary.js
- Structured error/response wrappers and async error forwarding

## 8) Important mismatches and risks (high-value talking points)

1. Auth check response-shape mismatch

- frontend/src/store/useAuthStore.js checkAuth expects res.data.data.user.
- backend/controllers/auth.controller.js getCurrentUser returns ApiResponse with data = user object directly.
- Impact: checkAuth may fail to restore auth from /auth/me unless persisted state is already present.

2. Frontend env variable naming bug

- frontend/src/lib/encryption.js reads import.meta.env.AES_SECRET_FRONTEND.
- In Vite, exposed vars should normally be prefixed with VITE\_.
- README suggests VITE_AES_SECRET_FRONTEND, code uses AES_SECRET_FRONTEND.
- Impact: undefined key in frontend decrypt helper.

3. Docs claim features not fully implemented

- readme.md mentions typing indicators, read receipts, token refresh mechanism, pagination.
- Current codebase does not implement these end-to-end routes/events.

4. Potential encryption consistency issue

- Backend derives key with scrypt from AES_SECRET.
- Frontend decrypt helper uses plain UTF-8 key parsing.
- If client-side decryption is used later, key derivation mismatch can break decrypt.

5. Duplicate/overlapping rate limiting

- backend/app.js applies limiter max 100 on /api.
- Many routes also apply GlobalLimiter max 10000.
- Effective behavior is dominated by stricter app-level limiter, making route-level global limiter somewhat redundant/confusing.

6. Data model/controller minor inconsistency

- Message schema defines images as array.
- sendMessage currently sets images to a single string URL (Mongoose will cast, but model intent and write shape are not perfectly aligned).

7. Component naming inconsistency

- frontend/src/components/ContactList.jsx exports function ChatsList.
- Works because default export import name is arbitrary, but hurts readability.

## 9) End-to-end lifecycle snapshots

### Lifecycle A: user logs in

1. Login form submits email/password.
2. Frontend calls /api/auth/login via axios with credentials.
3. Backend validates, verifies password, sets cookies.
4. Frontend saves authUser, connects socket.
5. Socket server authenticates handshake via cookie token.

### Lifecycle B: user sends text/image message

1. MessageInput builds FormData (text + optional image).
2. useChatStore adds optimistic message.
3. Backend encrypts text, uploads image if needed, persists message.
4. Backend emits newMessage to receiver if online.
5. Sender replaces optimistic message with server message.
6. Receiver subscribed listener appends message and optionally plays sound.

### Lifecycle C: open a conversation

1. User selects chat/contact.
2. Frontend fetches /api/messages/:id.
3. Backend loads both directions and decrypts text.
4. Frontend renders timeline and auto-scrolls bottom.

## 10) Interview-ready quick Q&A (25)

1. Why JWT in cookies instead of localStorage?

- HttpOnly cookies reduce token theft risk from XSS scripts.

2. Why keep refreshToken in DB?

- Allows explicit invalidation on logout/rotation and better session control.

3. How are passwords protected?

- bcrypt hashing in a Mongoose pre-save hook.

4. Where is authorization enforced?

- verifyJWT middleware on protected HTTP routes and socket auth middleware for realtime channel.

5. How are messages protected in DB?

- AES-256-CBC encryption before persistence.

6. How does realtime delivery avoid broadcasting to everyone?

- Uses userSocketMap and emits to receiver socket id only.

7. How are online users tracked?

- userSocketMap plus getOnlineUsers broadcasts on connect/disconnect.

8. What state management approach is used frontend-side?

- Zustand stores split by auth/socket and chat domain.

9. What is optimistic messaging here?

- Temporary local message insertion before server confirms.

10. How are files uploaded?

- Multer stores temp file -> Cloudinary upload -> local temp cleanup.

11. What is the purpose of asyncHandler?

- Centralized async error propagation to Express error middleware.

12. How are API responses normalized?

- ApiResponse and ApiError wrappers with status/message/data shape.

13. What query is used for conversation history?

- $or query matching both sender->receiver and receiver->sender pairs.

14. What are current scaling bottlenecks?

- No pagination, no explicit message indexes, in-memory socket map not multi-node safe.

15. How would you scale socket presence across multiple servers?

- Add Redis adapter/shared presence store.

16. How would you add message pagination?

- limit/skip cursor endpoints and incremental scroll loading.

17. How would you implement read receipts?

- Add status fields and socket events for delivered/read updates.

18. How would you implement typing indicators?

- Emit typing:start/typing:stop events scoped to active conversation.

19. What security middleware is in place?

- Helmet, xss-clean, mongo-sanitize, hpp, CORS constraints, rate-limit.

20. How are unauthorized calls handled client-side?

- Axios interceptor logs 401 and callers handle user feedback.

21. What is one high-impact bug to fix first?

- /auth/me response shape mismatch in checkAuth.

22. Why is there both app-level and route-level rate limiting?

- Defense layering, but current limits are inconsistent and should be rationalized.

23. Is encryption truly end-to-end currently?

- Not strictly; backend decrypts before sending to client.

24. What does update-profile endpoint accept?

- Multipart file profilePic handled by Multer and uploaded to Cloudinary.

25. What is one maintainability improvement?

- Align docs with implementation and remove stale claims (typing/read receipts/pagination/refresh route).

## 11) Practical answer strategy for interviews

When asked about this project, answer in this order:

1. Problem solved and user value.
2. Core architecture split (Express API + Socket.IO + React/Zustand).
3. Security design (cookies, JWT middleware, validation, sanitization, rate limits).
4. Message path (encrypt -> store -> emit -> decrypt for response).
5. One real challenge and one concrete improvement roadmap.

This order sounds senior, concise, and grounded in real code.
