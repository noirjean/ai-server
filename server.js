const express = require('express');
const OpenAI = require('openai');

console.log('SERVER STARTET...');

const app = express();
app.use(express.json());

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post('/review-story', async (req, res) => {
  try {
    const text = String(req.body?.text ?? '').trim();

    if (!text) {
      return res.status(400).json({ error: 'Text fehlt' });
    }

    const response = await client.responses.create({
      model: 'gpt-4o-mini',
      input: [
        {
          type: 'message',
          role: 'system',
          content: [
            {
              type: 'input_text',
              text:
                'Du prüfst Story-Texte für eine App, die positive, stärkenorientierte Beobachtungen dokumentiert. ' +
                'Wenn ein Text negativ, defizitorientiert, abwertend oder unpassend wirkt, gib einen kurzen Hinweis ' +
                'und formuliere ihn positiv, konkret und beobachtend um. ' +
                'Antworte nur als JSON mit den Feldern: status, tone, reason, suggestedRewrite. ' +
                'status ist ok oder needs_review. ' +
                'tone ist positive, neutral oder negative.',
            },
          ],
        },
        {
          type: 'message',
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: `Prüfe diesen Story-Text:\n\n${text}`,
            },
          ],
        },
      ],
    });

const raw = response.output_text;


const cleaned = raw
  .replace(/^```json\s*/i, '')
  .replace(/^```\s*/i, '')
  .replace(/\s*```$/i, '')
  .trim();

const firstBrace = cleaned.indexOf('{');
const lastBrace = cleaned.lastIndexOf('}');

if (firstBrace === -1 || lastBrace === -1) {
  return res.status(500).json({
    error: 'AI-Antwort enthielt kein JSON-Objekt',
    raw,
    cleaned,
  });
}

const jsonOnly = cleaned.slice(firstBrace, lastBrace + 1);

let parsed;

try {
  parsed = JSON.parse(jsonOnly);
} catch {
  return res.status(500).json({
    error: 'AI-Antwort war kein gültiges JSON',
    raw,
    cleaned,
    jsonOnly,
  });
}

return res.json(parsed);

  } catch (error) {
    return res.status(500).json({
      error: error?.message ?? 'AI-Prüfung fehlgeschlagen',
    });
  }
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`AI review server läuft auf Port ${PORT}`);
});