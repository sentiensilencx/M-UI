**Mandela** is a conceptual AI model under development by Sanata Research, aiming to feel as refined and thoughtful as Claude while holding an edge I'm still pondering what will be.

**Currently a BYOK front-end wrapper**, the custom Mandela model is... under development. Totally.

| Provider | Base URL | Default Model |
| :--- | :--- | :--- |
| **OpenAI** | `https://api.openai.com/v1` | `gpt-4o-mini` |
| **DeepSeek** | `https://api.deepseek.com` | `deepseek-chat` |
| **OpenRouter** | `https://openrouter.ai/api/v1` | `qwen/qwen3.5-flash-02-23` |
| **Custom** | *-* | *-* |

#### Requisites

Front-end for Mandela: developed by Mistral and Hazel.

Released under the *Apache 2.0 License*. You are free to modify, distribute, and use this software privately or commercially. The author takes no liability for any damages or data lost.

---

<p align="center">Sanata Research</p>


#### Front-end structure (Phase 1)

| File | Role |
| :--- | :--- |
| `js/app.js` | UI orchestration, chat, projects, artifacts |
| `js/storage.js` | localStorage load/save for settings, chats, projects, artifacts |
| `js/api.js` | OpenAI-compatible URL helpers, model list, error messages, file → content |
| `js/a11y.js` | Focus trap and dialog ARIA for Settings and confirm |

Settings and confirm dialogs use a focus trap and Escape to close. Attached images are sent as vision content when the provider supports it (text files keep the previous behaviour). No image generation.

To finish wiring `app.js` and the image `accept` attribute on the file input, apply the companion patch from the Phase 1 PR description (or ask for the follow-up commit).
