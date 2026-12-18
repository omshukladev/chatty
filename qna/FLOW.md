# Chatty Q&A

## 1. Message Flow

### Step 1: User selects a chat

- In frontend/src/components/ChatsList.jsx or frontend/src/components/ContactList.jsx, clicking a user sets selectedUser in Zustand.
- frontend/src/components/ChatContainer.jsx reacts to selectedUser and calls getMessagesByUserId() from frontend/src/store/useChatStore.js.

### Step 2: Frontend fetches existing messages

- Frontend sends GET /api/messages/:id through frontend/src/lib/axios.js.
- Route is defined in backend/routes/message.route.js.
- Controller backend/controllers/message.controller.js queries messages in both directions:
  - sender = me, receiver = selected user
  - sender = selected user, receiver = me
- Message text is decrypted on backend using backend/utils/encryption.js before response.

### Step 3: User sends a new message

- frontend/src/components/MessageInput.jsx builds FormData with:
  - text (optional)
  - images file (optional)
- sendMessage() in frontend/src/store/useChatStore.js:
  - adds optimistic temp message to UI immediately
  - calls POST /api/messages/send/:id

### Step 4: Backend handles send

- Route in backend/routes/message.route.js applies verifyJWT and upload.single("images").
- Controller backend/controllers/message.controller.js:
  - gets sender from req.user
  - uploads image to Cloudinary if provided
  - encrypts text before DB save
  - stores message in MongoDB
  - decrypts response message for frontend
  - emits newMessage socket event to receiver if online

### Step 5: Real-time delivery

- backend/socket/socket.js stores userId -> socketId in userSocketMap.
- If receiver is online, backend emits newMessage only to that socket.
- Receiver client listener in frontend/src/store/useChatStore.js appends the message.
- Sender client replaces optimistic message with final saved message.

## 2. Login / Signup Flow

## Signup

### Frontend

- frontend/src/pages/SignUpPage.jsx submits fullName, email, password.
- Calls signup() in frontend/src/store/useAuthStore.js.

### Backend

- Route: POST /api/auth/signup in backend/routes/auth.route.js.
- Middleware chain:
  - signupLimiter
  - validators
  - validate middleware
- Controller in backend/controllers/auth.controller.js:
  - validates fields and email
  - checks duplicate user
  - creates user
  - password hash happens in pre-save hook in backend/models/user.model.js
  - generates access and refresh tokens
  - sets httpOnly cookies
  - sends welcome email
  - returns sanitized user data

### Frontend after success

- Stores auth user in Zustand.
- Calls connectSocket() to establish realtime channel.

## Login

### Frontend

- frontend/src/pages/LoginPage.jsx submits email/password.
- Calls login() in frontend/src/store/useAuthStore.js.

### Backend

- Route: POST /api/auth/login in backend/routes/auth.route.js.
- Controller:
  - finds user by email (with password selected)
  - verifies password with bcrypt.compare
  - generates tokens
  - sets cookies
  - returns user data

## Logout

- Route: POST /api/auth/logout.
- Clears refresh token in DB and clears auth cookies.

## 3. How JWT Works Here

### Token generation

- In backend/models/user.model.js:
  - Access token payload: \_id, email, fullName
  - Refresh token payload: \_id
- backend/utils/token.js generates both and stores refresh token in DB.

### Token storage

- backend/controllers/auth.controller.js sets both tokens as cookies with:
  - httpOnly: true
  - sameSite: "strict"
  - secure in production
- Browser sends them automatically because axios uses withCredentials: true in frontend/src/lib/axios.js.

### API route protection

- backend/middlewares/auth.middleware.js:
  - reads accessToken from cookies (or Bearer header)
  - verifies JWT with ACCESS_TOKEN_SECRET
  - fetches user and attaches to req.user
- Protected routes use req.user as authenticated identity.

### Socket protection

- backend/middlewares/socket.auth.middleware.js validates JWT during socket handshake.
- Authenticated user is attached to socket.user before connection is accepted.

### Current JWT note

- Refresh tokens are generated and stored.
- Dedicated refresh endpoint flow is not fully implemented in current active API usage.

## 4. How Encryption Works Here

### What is encrypted

- Only message text is encrypted before storing in MongoDB.
- Image URLs are not encrypted.

### Where encryption logic lives

- backend/utils/encryption.js has encryptText() and decryptText().
- Algorithm used: AES-256-CBC.
- Key is derived from process.env.AES_SECRET using scrypt.

### Encrypt flow (when sending a message)

1. User sends text from frontend/src/components/MessageInput.jsx.
2. Backend route backend/routes/message.route.js calls sendMessage in backend/controllers/message.controller.js.
3. Controller calls encryptText(text) before saving.
4. encryptText():

- creates random 16-byte IV
- encrypts plaintext with AES-256-CBC
- returns final format as ivHex:cipherHex

5. DB stores encrypted string, not plaintext.

### Decrypt flow (when reading messages)

1. Frontend calls GET /api/messages/:id.
2. Backend controller getMessagesByUserId fetches encrypted messages.
3. For each message, controller calls decryptText(msg.text).
4. decryptText() splits ivHex:cipherHex, decrypts using same key + IV.
5. Backend returns plaintext text to frontend for display.

### Important architecture point

- In your current implementation, backend decrypts before response, so frontend usually receives plaintext.
- That means this is encryption-at-rest on server/database, not full client-only end-to-end encryption.

### Frontend encryption file note

- frontend/src/lib/encryption.js exists, but current main message flow already gets decrypted text from backend.
- Also, frontend key handling currently does not match backend key derivation exactly (backend uses scrypt-derived key), so this should be aligned if client-side decryption is required later.
