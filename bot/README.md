# JAVES — Madusara ge ekama AI Assistant

JAVES kiyanne Madusara ge AI dekak ekathu wela hadapu ekama assistant kenek:

- **JAVES** (github.com/rawanasearch/JAVES) — JARVIS/EXPLORA: voice conversation,
  personas, orb/HUD, memory, device/robot ideas.
- **Tony** (github.com/rawanasearch/tony) — backend brain: multi-provider routing,
  sessions, searchable memory, document retrieval (BM25), tool-using agents, code runner.

## Live

- Bot: https://rawanasearch.github.io/RESearch/bot/
- Brain: Cloudflare Worker `madusara-ai-bot` (Workers AI, users lata API key ona na)
  - `POST /chat` — streaming, modes: fast / normal / smart / think, memory + context
  - `POST /search` — internet search (Wikipedia + web, ranked, sources)
  - `POST /weather` — Open-Meteo weather
  - `POST /image` — image generation (flux-1-schnell)
  - `POST /vision` — photo questions (Llama 4 Scout)
  - `POST /cf` — Cloudflare account proxy (user ge token eka forward witharai, save karanne na)

## Hakiyawan

- ChatGPT/Gemini wage streaming uththara, model modes, regenerate/edit/stop
- Internet search default ON, sources ekka
- Voice conversation, photo/camera, image hadanna, file kiyawanna
- Agent mode: chat eke command dunna gaman ethanata gihin wada karanawa
  (GitHub repos/issues/files, Cloudflare workers status, RESearch status, sites open)
- Mage Accounts: GitHub + Cloudflare token connect (token eka phone eke witharai),
  Google/WhatsApp/Telegram quick-open
- Knowledge base: documents dala, ewalin hoyala uththara (Tony BM25)
- Searchable memory: kalin chats + memory notes hoyanna
- Reminders, wada list, weather, daily briefing, code runner

Wenasak karana wada walata user gen confirm karanawa. Mukuth delete karanne na.
