const request = require('supertest');
const app = require('./server');

describe('GET /health', () => {
  it('returns 200 with status ok', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(typeof res.body.timestamp).toBe('string');
  });
});

describe('GET /users', () => {
  it('returns 200 with a users array', async () => {
    const res = await request(app).get('/users');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.users)).toBe(true);
  });

  it('each user has id, name, and email', async () => {
    const res = await request(app).get('/users');

    for (const user of res.body.users) {
      expect(user).toHaveProperty('id');
      expect(user).toHaveProperty('name');
      expect(user).toHaveProperty('email');
    }
  });
});

describe('POST /chat', () => {
  const mockFetch = (body, { ok = true, status = 200 } = {}) => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok,
      status,
      statusText: ok ? 'OK' : 'Bad Gateway',
      json: async () => body,
    });
  };

  afterEach(() => jest.restoreAllMocks());

  it('returns the model response for a valid prompt', async () => {
    mockFetch({ response: 'Hello from qwen!' });

    const res = await request(app)
      .post('/chat')
      .send({ prompt: 'Say hello' });

    expect(res.status).toBe(200);
    expect(res.body.response).toBe('Hello from qwen!');
    expect(res.body.model).toBe('qwen2.5-coder:7b');
  });

  it('returns 400 when prompt is missing', async () => {
    const res = await request(app).post('/chat').send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/prompt/);
  });

  it('returns 502 when Ollama is unavailable', async () => {
    mockFetch({}, { ok: false });

    const res = await request(app)
      .post('/chat')
      .send({ prompt: 'hello' });

    expect(res.status).toBe(502);
  });
});

describe('unknown routes', () => {
  it('returns 404 for an unregistered path', async () => {
    const res = await request(app).get('/does-not-exist');

    expect(res.status).toBe(404);
  });
});
