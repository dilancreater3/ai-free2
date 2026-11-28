module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    ok: true, app: 'AI Free', scriptProvider: 'Google Gemini',
    configured: Boolean(process.env.GEMINI_API_KEY),
    preferredModel: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
    fallbackModels: ['gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite']
  });
};
