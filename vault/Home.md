# 📚 AllaML SAT Practice — Knowledge Base

> **Live site:** https://sat.allaml.ai
> **Codebase:** `C:\AllamlSAT`
> **Brand:** AllaML (allaml.ai)

---

## Quick Links

| Section | Notes |
|---------|-------|
| [[Architecture/Stack Overview]] | Tech stack, file map, runtime |
| [[Architecture/Question Bank Pipeline]] | PDF → OCR → JSON pipeline |
| [[Architecture/AI Tutor]] | Groq + Ollama integration |
| [[API/Endpoints]] | All routes, params, responses |
| [[SAT Content/Test Structure]] | Bluebook format, timing, scoring |
| [[SAT Content/Question Types]] | RW and Math domain breakdown |
| [[SAT Content/Answer Keys]] | How answers are matched to questions |
| [[Deployment/Fly.io]] | Docker, Fly.io setup, deploy script |
| [[Deployment/Cloudflare]] | DNS, worker route exclusion |
| [[Dev Log/Changelog]] | Feature history |
| [[Dev Log/Roadmap]] | Upcoming features |

---

## At a Glance

```
Browser → sat.allaml.ai → Cloudflare (DNS only) → Fly.io (Docker) → Node.js
```

- **Backend:** `server.js` — Express 5, single file
- **Frontend:** `public/index.html` — vanilla JS SPA, no build step
- **Question Bank:** `question_bank.json` — pre-built from OCR'd Bluebook PDFs
- **AI Tutor:** Groq API (free tier) → Ollama fallback
- **Hosting:** Fly.io, app `allaml-sat`, 256MB, ~$1.94/mo
- **GitHub:** https://github.com/Tea-n-Art/AllamlSAT
