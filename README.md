# The CSIT Vault study assistant

The Blogger widget lives in `index.html`. It needs no build step, external script, font request or separate frontend service.

## Install on Blogger

Back up the current theme first. Install **one copy** of the widget.

- If your production XML includes the updated chatbot, restore that XML in Blogger's Theme menu. Skip the gadget.
- To update the widget alone, replace the existing block from `<!-- BLOGGER WIDGET START` through `<!-- BLOGGER WIDGET END -->` with the matching block from `index.html`. Include the style, template and script. For a new installation, paste the same block into an HTML/JavaScript gadget.

The published widget calls [the blog's Render service](https://the-csit-vault-chatbot-iale.onrender.com/health) at `POST /api/chatbot/ask`. Change `apiBase` in the widget if the service moves. Deploy the [server](https://github.com/nishan023/CSIT-VAULT-Chatbot-Server/tree/v1.1.0) with its Gemini API key in the hosting environment. Never paste a key into Blogger or client code.

## Using the widget

- The panel follows Plus UI's typography, icons, active palette, dark mode and mobile navigation. The widget uses the theme's existing CSS variables with standalone fallbacks.
- Resource lookups (such as "Where is Cryptography?") display matching public posts and pages from The CSIT Vault in safe DOM-rendered cards with a "Go" button linking directly to each trusted `https://www.dhakalnishan.com.np/...` page.
- Site search covers public Blogger posts and pages (not external PDFs or Google Drive file contents). When no close match exists or site search is temporarily unavailable, the widget says so clearly alongside the general AI study answer.
- Opening and resetting the chat leave the software keyboard closed. Tap the input to write or select a suggested question to send it immediately.
- Enter sends a question. Shift+Enter adds a line. Escape or the close button collapses the panel and preserves your draft.
- Opening the chat makes no API request. Real question failures offer editing or a manual retry when appropriate.
- Answers appear as text. Code blocks preserve literal code. The copy button copies the answer.
- The page keeps the conversation in memory and sends at most five completed exchanges with each new question. New conversation cancels a pending browser request and clears the chat. Reloading also clears the history.

## Local development

Place the frontend folder named `ChatBot-Frontend` next to the server folder. Start the backend and open [the local widget](http://localhost:5500/?api=local). The local API override works only on loopback hosts. Opening `index.html` directly uses the public API.

## Browser tests

Run with Node.js 20 or newer and Playwright installed. These checks use simulated network responses and no Gemini quota.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node --test test/widget.test.cjs
```

Set `CHROME_CHANNEL=chrome` to use installed Chrome instead of Playwright's Chromium. The suite checks touch and desktop layouts, focus, theme inheritance, follow-ups, draft retention, error handling, safe rendering and cancellation.
