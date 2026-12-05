# 🔐 Security Policy

## 📣 Reporting a vulnerability

Please **don't open a public issue** for a security problem. Use GitHub's private reporting instead: **Security → Report a vulnerability** on this repository.

Include what you found, how to reproduce it, and what it could affect. You'll get a reply within a few days. This is a personal portfolio project, so there is no bug bounty.

## 🎯 Scope

| In scope | Out of scope |
|---|---|
| ⚡ The API and admin login | 🌐 OpenF1, Gemini, Render, Vercel, Aiven or Supabase themselves |
| 🤖 The AI assistant endpoint (`/api/ai/*`) | 💤 Free-tier limits: cold starts, quota exhaustion, rate limits |
| 🌏 The Gemini relay (`frontend/api/gemini.ts`) | 🧪 Denial of service by volume |
| 🖥️ The dashboard | |

## 🛡️ What's already in place

| Area | Protection |
|---|---|
| 🔑 Admin password | Stored only as an **Argon2id** hash (OWASP minimum parameters); never in the repo |
| 🎫 Sessions | HS256 JWT, 1-hour expiry; only HS256 accepted; `exp`, `iat`, `sub` required |
| 🚦 Brute force | Login limited to 5 attempts a minute per IP |
| 🔒 Admin routes | Off (503) until both the password hash and the JWT secret are set |
| 🤖 AI abuse | 5 questions an hour per IP, 500-character limit, per-model daily caps |
| 🕵️ Privacy | Question logs store an **HMAC** of the client IP, never the IP itself |
| 🌏 Gemini relay | Requires a shared secret (compared in constant time); only reaches Google's API paths; forwards only needed headers, so it isn't an open proxy |
| 🗝️ Secrets | Only in the hosts' environment settings and a git-ignored `.env.cloud`; `.env*` is ignored except `.env.example` |
| 🧱 Local services | Postgres and Kafka bind to `127.0.0.1` only |
| 🐳 Container | Runs as a non-root user |
| ✅ Input | Every API boundary and Kafka event validated with Pydantic; invalid events go to a dead-letter topic |

## 🔄 Supported versions

Only the latest commit on `main`, which is what's deployed, gets fixes.
