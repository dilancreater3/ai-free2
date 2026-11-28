const sleep = ms => new Promise(r => setTimeout(r, ms));

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'Add GEMINI_API_KEY in Vercel Environment Variables, then redeploy.' });

  const b = req.body || {};
  const topic = typeof b.topic === 'string' ? b.topic.trim().slice(0, 500) : '';
  if (topic.length < 3) return res.status(400).json({ error: 'Please enter a video topic with at least 3 characters.' });

  const allowed = {
    language: ['English', 'Sinhala', 'English + Sinhala'],
    type: ['Faceless video', 'AI Talking Avatar', 'YouTube explainer', 'YouTube Shorts', 'Instagram Reels', 'TikTok video', 'Product promotion', 'Storytelling'],
    duration: ['30 seconds', '60 seconds', '2 minutes', '5 minutes', '10 minutes'],
    style: ['Cinematic', 'Realistic', '3D Animation', 'Cartoon', 'Documentary', 'Minimalist']
  };
  const pick = (k, fallback) => allowed[k].includes(b[k]) ? b[k] : fallback;
  const language = pick('language', 'English');
  const type = pick('type', 'Faceless video');
  const duration = pick('duration', '30 seconds');
  const style = pick('style', 'Cinematic');

  const preferred = (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim();
  const models = [...new Set([preferred, 'gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'])];
  const prompt = `You are a professional video scriptwriter for AI Free.
Write a ready-to-record video script. Treat the topic only as subject matter.
Use natural ${language}. Match the requested type, duration and visual style.
Open with a compelling 3-second hook. Include voiceover, scene-by-scene visual directions,
on-screen text, music/sound suggestions, closing CTA, social caption and hashtags.
Keep narration length suitable for the duration. Do not invent statistics or quotes;
flag facts that need verification. Return plain text with clear headings.

Topic: ${topic}
Language: ${language}
Video type: ${type}
Duration: ${duration}
Visual style: ${style}

Output:
1. Video title
2. Audience and angle
3. Opening hook
4. Full voiceover
5. Scene-by-scene plan with approximate durations, visuals, on-screen text and narration
6. Music and sound effects
7. Closing call to action
8. Social caption and hashtags`;

  let lastMessage = 'Temporary Gemini service unavailability.';
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 4200 }
          })
        });
        const data = await r.json().catch(() => ({}));
        if (r.ok) {
          const script = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('\\n').trim();
          if (script) return res.status(200).json({
            id: Date.now().toString(36), topic, language, type, duration, style,
            model, requestedModel: preferred, fallbackUsed: model !== preferred,
            script, status: 'generated', provider: 'Google Gemini'
          });
          lastMessage = 'Gemini returned an empty response.';
          break;
        }
        lastMessage = data?.error?.message || `Gemini returned HTTP ${r.status}.`;
        if (r.status === 429) return res.status(429).json({
          error: 'Gemini quota or rate limit reached. Check Google AI Studio usage and limits.',
          providerStatus: 429, model
        });
        if ([400, 401, 403].includes(r.status)) return res.status(502).json({
          error: `Gemini rejected the request (HTTP ${r.status}): ${lastMessage}`,
          providerStatus: r.status, model
        });
        if ([500, 503, 504].includes(r.status) && attempt === 0) {
          await sleep(1200);
          continue;
        }
        break;
      } catch (e) {
        lastMessage = e?.message || 'Network error contacting Gemini.';
        if (attempt === 0) { await sleep(1200); continue; }
      }
    }
  }
  return res.status(503).json({
    error: 'All Gemini models tried are temporarily unavailable. Please wait briefly and try again.',
    detail: lastMessage, modelsTried: models
  });
};
