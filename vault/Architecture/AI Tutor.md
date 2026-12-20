# AI Tutor

## Architecture
- **Primary**: Groq API — `openai/gpt-oss-120b` (this account's available model)
- **Fallback**: Ollama at `http://localhost:11434` — `llama3.2:3b`
- **Last resort**: Built-in rule-based SAT knowledge (always available, no API needed)

## CRITICAL: Groq Model
**Use `openai/gpt-oss-120b`** — NOT `llama-3.3-70b-versatile`.
`llama-3.3-70b-versatile` is not available on this Groq account and causes:
`Groq error: Cannot read properties of undefined (reading '0')`

Available models on this account:
- `openai/gpt-oss-120b` — primary text model
- `openai/gpt-oss-20b` — lighter text model
- `qwen/qwen3.8-27b` — vision only (used during OCR build)

## API Key
Same key as BetterNotesDBA (`C:\BetterNotesDBA\.env`):
```powershell
fly secrets set GROQ_API_KEY=gsk_... -a allaml-sat
```

## Context Injection
When a student clicks Explain or sends a chat message during a test, the server receives:
- Full passage text (RW questions)
- Question stem
- All answer choices A–D
- The student's chosen answer
- The correct answer (if known from answer key)
- Test number, section (Math/RW), question number

This enables step-by-step explanations, passage citations for RW, and worked solutions for Math.

## Domain-Specific Instructions
**RW**: Quote exact passage text, explain why correct answer is supported, explain why each wrong answer fails (too extreme, not in passage, opposite meaning), handle Words in Context / Transitions / Rhetorical Synthesis specifically.

**Math**: Define variables, show every step, state the formula, check by substituting back, flag common mistakes.

**Null answer**: When correct answer is unknown, AI reasons through the question using the passage and choices.

## Fallback Chain
```
callLLM(system, user)
  → callGroq()     if GROQ_API_KEY set
  → callOllama()   if Groq fails
  → satChatReply() rule-based fallback always available
```

## Explain Button Behavior
1. Student clicks **🤖 Explain** on any question
2. `explainMode = true` — choices immediately show ✓ (correct) and ✗ (wrong)
3. Chat panel opens, pre-filled message sent to AI
4. AI responds with full step-by-step explanation
5. `explainMode` resets when student navigates to next/prev question

## Rate Limits (Groq free tier)
- 30 requests/min on `/chat` (server-side rate limit)
- Groq free tier is generous for a tutoring use case
