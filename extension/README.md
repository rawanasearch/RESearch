# ✨ JAVES — Chrome extension (Ask JAVES side panel)

Gemini in Chrome wage: Chrome toolbar eke **Ask JAVES** obuwama dakunu paththe
side panel ekak open wenawa, page eka ehemama thiyenawa. Dan balana tab eka
(title, link, select karapu text eka) JAVES ekka share wela, e page eka gana
prashna ahanna puluwan. **API key ona na** — JAVES bot eka
https://rawanasearch.github.io/RESearch/bot/ eken load wenawa.

## Install karanne kohomada (computer eke Chrome)

### Lesima widiya — zip eka download karanna

1. Me link eka open karanna: https://rawanasearch.github.io/RESearch/extension/download.html
2. **javes-extension.zip download karanna** obanna, zip eka unzip karanna.
3. Chrome eke `chrome://extensions` open karanna.
4. Uda dakune **Developer mode** on karanna.
5. **Load unpacked** obala, unzip karapu `javes-extension` folder eka thoranna.
6. Toolbar eke puzzle icon eken **JAVES** pin karaganna. Dan ona page ekakadi
   ✨ icon eka obuwama side panel eka open wenawa. (Shortcut: `Ctrl+Shift+J`)

### Repo ekenma load karanna

Repo eka download/clone karala, `chrome://extensions` → Developer mode →
**Load unpacked** → me `extension/` folder eka thoranna.

> Note: Chrome Web Store eke nathi nisa "Developer mode" warning ekak enna
> puluwan — eka normal. Phone eke Chrome walata extension danna ba; phone eke
> RESearch athule ✨ Ask JAVES side panel eka use karanna.

## Use karanne kohomada

- **Toolbar icon** obuwama panel eka open wela, dan balana page eka
  "🔍 Sharing: …" chip eken pennanawa. "Me page eka summarize karanna" wage ahanna.
- Page eke text ekak **select karala right-click → Ask JAVES about "…"** obuwama
  e text eka share wenawa.
- Panel eke **↻** obuwama dan balana tab eka aye share karanawa. Aluth tab ekak
  nam Chrome security nisa mulin toolbar icon eka obanna ona wenna puluwan.
- Bot athule **+** menu eka, **@ connectors** (type `@`), **Auto** mode selector
  ekai mic ekai thiyenawa — Gemini screenshot eke wage.

## Privacy / permissions

Permissions 5i, serama ona wena nisa witharai:

| Permission | Ayida |
|---|---|
| `sidePanel` | Dakunu paththe panel eka open karanna |
| `activeTab` | Oba icon eka obapu tab ekata witharak temporary access |
| `scripting` | E tab eke select karapu text + page text poddak kiyawanna |
| `contextMenus` | Right-click "Ask JAVES" menu eka |
| `storage` | Share karapu context eka panel ekata denna (session storage) |

- Kisima page ekak background eke kiyawanne na; share wenne oba icon eka /
  right-click menu eka obapu welawata witharai.
- Context eka yanne JAVES bot ekata (rawanasearch.github.io) witharai,
  prashnayata uththara denna. Token/password kisima deyak extension eke na.
- `chrome://` pages saha Chrome Web Store eke page text kiyawanna ba
  (Chrome block karanawa) — ethakota title/link witharak share wenawa.

## Files

- `manifest.json` — Manifest V3 (Chrome 114+)
- `background.js` — toolbar click / right-click → side panel + tab context
- `sidepanel.html` / `sidepanel.css` / `sidepanel.js` — panel eka + Sharing chip
- `download.html` — zip eka hadala download karana page eka (Pages eke host wela)
