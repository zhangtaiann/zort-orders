const handler = require('../api/debug.js').default;

function createMockReqRes(method = 'GET', query = {}, url = '/api/debug') {
    const req = { method, query, url };
    const res = {
        statusCode: null,
        headers: {},
        body: null,
        setHeader(key, value) { this.headers[key] = value; },
        status(code) { this.statusCode = code; return this; },
        json(data) { this.body = data; return this; },
        end() { this.ended = true; }
    };
    return { req, res };
}

describe('api/debug handler', () => {
    const originalEnv = process.env;

    beforeEach(() => {
        process.env = { ...originalEnv };
        jest.clearAllMocks();
    });

    afterAll(() => {
        process.env = originalEnv;
    });

    it('should handle OPTIONS preflight requests', async () => {
        const { req, res } = createMockReqRes('OPTIONS');
        await handler(req, res);
        expect(res.statusCode).toBe(200);
        expect(res.ended).toBe(true);
    });

    it('should set CORS headers', async () => {
        process.env.STORENAME = 'test';
        process.env.APIKEY = 'key';
        process.env.APISECRET = 'secret';
        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.headers['Access-Control-Allow-Origin']).toBe('*');
        expect(res.headers['Access-Control-Allow-Methods']).toBe('GET, POST, OPTIONS');
        expect(res.headers['Access-Control-Allow-Headers']).toBe('Content-Type');
    });

    it('should return env var status as SET when present', async () => {
        process.env.STORENAME = 'my-store';
        process.env.APIKEY = 'my-key';
        process.env.APISECRET = 'my-secret';

        const { req, res } = createMockReqRes();
        await handler(req, res);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.message).toBe('Debug endpoint working');
        expect(res.body.environment.STORENAME).toBe('SET');
        expect(res.body.environment.APIKEY).toBe('SET');
        expect(res.body.environment.APISECRET).toBe('SET');
    });

    it('should return env var status as MISSING when absent', async () => {
        delete process.env.STORENAME;
        delete process.env.APIKEY;
        delete process.env.APISECRET;

        const { req, res } = createMockReqRes();
        await handler(req, res);

        expect(res.statusCode).toBe(200);
        expect(res.body.environment.STORENAME).toBe('MISSING');
        expect(res.body.environment.APIKEY).toBe('MISSING');
        expect(res.body.environment.APISECRET).toBe('MISSING');
    });

    it('should include method, url, query, and timestamp', async () => {
        process.env.STORENAME = 'x';
        process.env.APIKEY = 'x';
        process.env.APISECRET = 'x';

        const { req, res } = createMockReqRes('GET', { foo: 'bar' }, '/api/debug?foo=bar');
        await handler(req, res);

        expect(res.body.method).toBe('GET');
        expect(res.body.url).toBe('/api/debug?foo=bar');
        expect(res.body.query).toEqual({ foo: 'bar' });
        expect(res.body.timestamp).toBeDefined();
    });

    it('should handle POST method', async () => {
        process.env.STORENAME = 'x';
        process.env.APIKEY = 'x';
        process.env.APISECRET = 'x';

        const { req, res } = createMockReqRes('POST', {}, '/api/debug');
        await handler(req, res);

        expect(res.statusCode).toBe(200);
        expect(res.body.method).toBe('POST');
    });
});
