# API Endpoints

## Read Routes
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Serve `public/index.html` |
| GET | `/health` | Always 200 — Fly.io health check |
| GET | `/tests` | List available tests from question_bank.json |
| GET | `/questions?testId=&section=` | Get questions for a test module |
| GET | `/mode` | `{ local: bool }` — detect local vs public |
| GET | `/robots.txt` | SEO robots file |
| GET | `/sitemap.xml` | SEO sitemap |

## Write Routes
| Method | Path | Body | Description |
|--------|------|------|-------------|
| POST | `/submit` | `{ testId, section, answers }` | Score a completed module |
| POST | `/hint` | `{ testId, section, questionId }` | Get hint for a question |
| POST | `/chat` | `{ message, context, sid }` | AI tutor chat |

## POST /submit Body
```json
{
  "testId": "bbpt1",
  "section": "Math",
  "answers": {
    "bbpt1_Math_1": "C",
    "bbpt1_Math_2": "A"
  }
}
```

## POST /chat Body
```json
{
  "message": "Why is the answer C?",
  "context": {
    "questionText": "An airplane descends...",
    "choices": { "A": "Decreasing exponential", "B": "Decreasing linear", "C": "...", "D": "..." },
    "chosen": "A",
    "correct": "B"
  },
  "sid": "abc123"
}
```

## Rate Limits
| Route | Limit |
|-------|-------|
| `/chat` | 30/min per IP |
| `/submit` | 20/min per IP |
| `/hint` | 20/min per IP |
| Global | 120/min per IP |
| Strike limit | 5 hits → 24h ban |
