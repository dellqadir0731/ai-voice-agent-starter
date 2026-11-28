# AI Voice Agent — Starter

A reference architecture for a **real-time AI phone agent** that answers or places
calls, holds a natural conversation, qualifies the caller, and books a meeting.

This is a clean, public showcase of the patterns I use in production (not the full
product). The live system runs multi-tenant across 10+ languages.

## How it works

```
Caller  ──  Twilio Media Streams  ──►  Agent (this service)
                                        │
          Deepgram  ◄── audio in ───────┤  speech-to-text (semantic end-of-turn)
          Claude    ◄── transcript ─────┤  reasoning + tool calls (book, qualify)
          Cartesia  ◄── reply text ─────┘  text-to-speech (streamed back)
```

- **One low-latency WebSocket per call** carries audio both ways.
- **Barge-in**: the caller can interrupt; the agent stops speaking within a few
  hundred milliseconds (`src/turnTaking.ts`).
- **Playbooks**: a new industry is configuration, not new code.
- **Compliance in code**: consent windows, quiet hours, opt-out.

## Files

- `src/turnTaking.ts` — the turn-taking / barge-in gate that keeps the agent from
  talking over the caller and from hearing its own voice.

## Stack

Node · TypeScript · Twilio · Deepgram · Claude · Cartesia

> Built by BlackLayers Corp. Live demo: https://voice.switchtill.com
