# PhoText Studio
Local: `npm install && npm run dev` → http://localhost:3000

Deploy: push to GitHub (branch `main`), then Settings → Pages → Source: **GitHub Actions**. Every push redeploys.
Everything (OCR, editing, inpainting fallback, export) runs in the browser. Server extras live in `server-extras/`.
