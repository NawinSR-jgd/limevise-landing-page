# LimeVise Landing Page v15 (Steel & Bronze)

Static landing page: plain HTML, CSS and JavaScript. No build step and no server code.

```
index.html          page markup
css/base.css        base styles, hover effects, animations
css/layout.css      layout and component styles
js/waitlist.js      "Join the Waitlist" modal; posts the lead straight to the leads API
config.example.json template for config.json (the real config.json is git-ignored)
```

## Run locally
Serve the folder with any static server (VS Code Live Server, `npx serve`, ...). Opening `index.html`
directly from disk (`file://`) cannot load `config.json`, so the waitlist form would fail.

## Waitlist API setup
1. Copy `config.example.json` to `config.json`.
2. Fill in `endpoint` and `apiKey` (and `source` / `campaign` if needed).

`config.json` is a public file once deployed (the browser reads it), so use an API key that is limited to
creating leads. For production, use the production endpoint and key, not the UAT ones.
