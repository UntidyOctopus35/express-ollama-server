const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Simulated async data source
async function fetchUsers() {
  return [
    { id: 1, name: 'Alice', email: 'alice@example.com' },
    { id: 2, name: 'Bob',   email: 'bob@example.com' },
  ];
}

// Health check
app.get('/health', async (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Users endpoint
app.get('/users', async (req, res, next) => {
  try {
    const users = await fetchUsers();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'deepseek-coder:6.7b';

// Chat endpoint — proxies to Ollama
app.post('/chat', async (req, res, next) => {
  try {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== 'string') {
      const err = new Error('prompt is required and must be a string');
      err.status = 400;
      return next(err);
    }

    const ollamaRes = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: OLLAMA_MODEL, prompt, stream: false }),
    });

    if (!ollamaRes.ok) {
      const err = new Error(`Ollama error: ${ollamaRes.statusText}`);
      err.status = 502;
      return next(err);
    }

    const data = await ollamaRes.json();
    res.json({ model: OLLAMA_MODEL, response: data.response });
  } catch (err) {
    next(err);
  }
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status ?? 500).json({
    error: err.message ?? 'Internal Server Error',
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
