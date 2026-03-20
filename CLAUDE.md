# CLAUDE.md

This file provides guidance for AI assistants working on the Balabol codebase.

## Project Overview

Balabol (Балабол) is a real-time chat and video calling web application built with React, TypeScript, and Firebase. It is a **frontend-only** SPA — there is no custom backend; all data operations go directly to Firebase services.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| UI Framework | React 18.3.1 |
| Language | TypeScript 5.5.4 (strict mode) |
| Routing | React Router DOM 6.26.0 |
| Backend/Database | Firebase 10.13.0 (Realtime Database + Auth) |
| Styling | Tailwind CSS 3.4.10 |
| Icons | Heroicons React |
| Video Calls | WebRTC (native) with Google STUN servers |
| Build Tool | Vite 5.4.2 |
| Package Manager | Bun |
| Linter/Formatter | Biome |
| Deployment | Vercel |

## Development Workflow

### Setup

```bash
bun install
bun run dev       # Start dev server (Vite hot reload)
```

### Build & Preview

```bash
bun run build     # TypeScript check + Vite production build → dist/
bun run preview   # Serve the production build locally
```

### Linting & Formatting

```bash
bun run lint      # Biome lint check
bun run format    # Biome auto-format (writes files)
```

Biome is configured with: 2-space indent, 100-char line width, single quotes, semicolons always.

### No Tests

There is no test suite. Manual testing is the current approach.

## Codebase Structure

```
src/
├── components/          # Reusable UI components
│   ├── HeaderProfile/   # User header with profile info
│   ├── AddFriendModal.tsx
│   ├── AddParticipantsModal.tsx
│   ├── ChatSidebar.tsx
│   ├── ChatWindow.tsx
│   ├── CreateChatModal.tsx
│   ├── FriendsList.tsx
│   ├── LoadingSpinner.tsx
│   ├── ParticipantsModal.tsx
│   └── VideoCall.tsx
├── config/
│   └── firebase.ts      # Firebase initialization (config hardcoded)
├── hooks/               # Custom React hooks (all data logic lives here)
│   ├── useAuth.ts       # Auth state, sign in/out, 30s heartbeat
│   ├── useChat.ts       # Messages for a single chat
│   ├── useChats.ts      # All chats for the current user
│   ├── useFriends.ts    # Friends list, add/remove
│   ├── useUserInfo.ts   # Single user profile lookup
│   ├── useUserProfiles.ts # Batch user profile loading
│   └── useUsers.ts      # Profile creation and updates
├── pages/
│   ├── ChatPage.tsx     # Main chat UI
│   ├── LoginPage.tsx    # Google sign-in
│   └── ProfilePage.tsx  # User profile settings
├── types/
│   └── index.ts         # Shared TypeScript interfaces
├── App.tsx              # Routing setup
├── main.tsx             # React entry point
└── index.css            # Global styles + Tailwind directives
```

Path alias: `@/*` resolves to `src/*` (configured in both `vite.config.ts` and `tsconfig.json`).

## Firebase Architecture

All data is stored in Firebase Realtime Database. Database structure:

```
/users/{userId}/
  email, displayName, photoURL, lastActiveAt, createdAt, updatedAt

/chats/{chatId}/
  type ('private' | 'group'), name, participants[], createdBy, createdAt, lastMessageTime
  messages/{messageId}/
    text, userId, userName, timestamp

/friends/{userId}/{friendId}/
  uid, addedAt

/calls/{chatId}/
  offer: { sdp, type, from }
  answer: { sdp, type, from }
  offerCandidates/{id}/ (RTCIceCandidate JSON)
  answerCandidates/{id}/ (RTCIceCandidate JSON)
```

Firebase operations used throughout: `ref`, `onValue`, `push`, `set`, `update`, `get`, `query`, `orderByChild`, `equalTo`.

## Key TypeScript Interfaces

Defined in `src/types/index.ts`:

```typescript
interface User { uid, displayName, email, photoURL }
interface Message { id, text, userId, userName?, timestamp }
interface Chat { id, name?, type, participants[], createdBy?, createdAt, lastMessageTime }
interface CallOffer { type, callId, from, to, data, timestamp }
```

## Coding Conventions

- **All business logic** belongs in custom hooks (`src/hooks/`), not in components.
- **Components** handle rendering only; they import hooks for data.
- **TypeScript strict mode** is on — no implicit `any`, unused variables are errors.
- **Path alias** `@/` must be used for src-relative imports (never relative `../../`).
- Tailwind utility classes are used directly in JSX; no CSS modules.
- UI text is primarily in **Russian**.

## Firebase Configuration

The Firebase config is currently hardcoded in `src/config/firebase.ts`. Environment variable support is commented in that file with these variable names:

```
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_DATABASE_URL
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
```

## Deployment

The app is deployed to Vercel. `vercel.json` rewrites all routes to `index.html` for SPA routing. Build output is the `dist/` directory.

## Authentication

Google OAuth via Firebase Authentication. On first sign-in, a user document is created in `/users/{uid}`. The `useAuth` hook sends a heartbeat to `lastActiveAt` every 30 seconds to track online status.

## Video Calls

Video calling uses native WebRTC with Firebase Realtime Database as the signaling server. Call state is stored under `/calls/{chatId}/`. Google STUN servers (`stun:stun1.l.google.com:19302`) are used for ICE negotiation. All video call logic is in `src/components/VideoCall.tsx`.
