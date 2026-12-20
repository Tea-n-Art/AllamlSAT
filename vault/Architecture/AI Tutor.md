# AI Tutor

## Architecture
- **Primary**: Groq API — `llama-3.3-70b-versatile` (free tier, fast)
- **Fallback**: Ollama at `http://localhost:11434` — `llama3.2:3b`
- **Last resort**: Built-in rule-based SAT knowledge (no API needed)

## API Key
Same key as BetterNotesDBA (`C:\BetterNotesDBA\.env`):
```powershell
fly secrets set GROQ_API_KEY=gsk_... -a allaml-sat
```

## Context Injection
When a student is on a specific question, the tutor receives:
- Full question text
- Answer choices A–D
- The student's chosen answer
- The correct answer (if known)

This enables step-by-step explanations, passage citations for RW, and worked solutions for Math.

## Fallback Chain
```
callLLM(system, user)
  → callGroq()     if GROQ_API_KEY set
  → callOllama()   if Groq fails
  → satChatReply() rule-based fallback always available
```

## Rule-Based Knowledge Topics
The built-in fallback covers:
- SAT format and timing
- RW question types (Words in Context, Transitions, Rhetorical Synthesis, etc.)
- Math question types (Algebra, Advanced Math, Data Analysis, Geometry)
- Scoring and adaptive testing
- Test-taking strategies
- Calculator policy (Desmos)

## Rate Limits (Groq free tier)
- 30 requests/min on `/chat` (server-side rate limit)
- Groq free tier: generous for a tutoring use case
