// Simple Express server that serves the static frontend from ./public
// and exposes /api/chat to proxy to OpenAI Chat Completions.
// Requires environment variable OPENAI_API_KEY to use backend ChatGPT; otherwise returns 503.

const express = require('express');
const path = require('path');
const fetch = global.fetch || require('node-fetch');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// health/ping for frontend feature-detect
app.get('/api/ping', (req, res) => res.json({ ok: true, time: Date.now() }));

// proxy endpoint
app.post('/api/chat', async (req, res) => {
  const { message } = req.body || {};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Missing message in request body' });
  }

  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return res.status(503).json({ error: 'OPENAI_API_KEY not set on server. Cannot provide real AI responses.' });
  }

  try {
    const payload = {
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You are a helpful assistant.' },
        { role: 'user', content: message }
      ],
      max_tokens: 600,
      temperature: 0.7
    };

    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!r.ok) {
      const txt = await r.text();
      return res.status(500).json({ error: 'OpenAI error', detail: txt });
    }

    const j = await r.json();
    const reply = j?.choices?.[0]?.message?.content || 'No reply';
    res.json({ reply });
  } catch (err) {
    console.error('Error in /api/chat', err);
    res.status(500).json({ error: 'Server error', detail: err.message });
  }
});

// fallback to index.html for SPA routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, () => {
  console.log(`Server started on http://localhost:${port}`);
});