Optional server features (translate + AI inpaint). They need a server, so they do NOT work on GitHub Pages.
To use them on Vercel/Node hosting: move `inpaint/` and `translate/` into `app/api/`, remove `output: 'export'` from next.config.js,
set NEXT_PUBLIC_ENABLE_API=1 and the keys from .env.example.
