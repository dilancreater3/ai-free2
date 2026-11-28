# AI Free Gemini fallback update

1. Extract this ZIP.
2. In GitHub `dilancreater3/ai-free2`, replace `index.html`, `package.json`, `vercel.json`, and both files inside `api/`.
3. Keep `api/health.js` and `api/project.js` inside the `api` folder.
4. Keep Vercel Environment Variables:
   - GEMINI_API_KEY = your secret key (never commit it to GitHub)
   - GEMINI_MODEL = gemini-3.8-flash
5. Commit to main and wait for Vercel Production deployment to become Ready.
6. Test `/api/health`, then generate a script.

The backend tries the configured model first, retries temporary 500/503/504 responses once, then falls back to Gemini 3.8 Flash, 3.7 Flash, 3.6 Flash, and 3.5 Flash-Lite. HTTP 429 quota errors and authentication/request errors are reported separately. The API key remains server-side.
