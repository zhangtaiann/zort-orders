const handler = require('../api/products.js').default;

global.fetch = jest.fn();

function createMockReqRes(method = 'GET', query = {}) {
    const req = { method, query };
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

describe('api/products handler', () => {
    const originalEnv = process.env;

    beforeEach(() => {
        process.env = {
            ...originalEnv,
            STORENAME: 'test-store',
            APIKEY: 'test-key',
            APISECRET: 'test-secret'
        };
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

    it('should reject non-GET methods', async () => {
        const { req, res } = createMockReqRes('DELETE');
        await handler(req, res);
        expect(res.statusCode).toBe(405);
        expect(res.body.message).toBe('Method not allowed');
    });

    it('should return 500 when env vars are missing', async () => {
        delete process.env.APIKEY;
        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.statusCode).toBe(500);
        expect(res.body.success).toBe(false);
    });

    it('should return products list on success', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                res: { resCode: '200' },
                list: [
                    { id: 1, name: 'Product A', sku: 'PA' },
                    { id: 2, name: 'Product B', sku: 'PB' }
                ],
                count: 2
            })
        });

        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.products).toHaveLength(2);
        expect(res.body.count).toBe(2);
        expect(res.body.timestamp).toBeDefined();
    });

    it('should pass keyword and limit to API URL', async () => {
        let capturedUrl;
        global.fetch.mockImplementation(async (url) => {
            capturedUrl = url;
            return {
                ok: true,
                status: 200,
                json: async () => ({
                    res: { resCode: '200' },
                    list: [],
                    count: 0
                })
            };
        });

        const { req, res } = createMockReqRes('GET', { keyword: 'test item', limit: '5' });
        await handler(req, res);
        expect(capturedUrl).toContain('limit=5');
        expect(capturedUrl).toContain('keyword=test%20item');
    });

    it('should use default limit of 20 when not provided', async () => {
        let capturedUrl;
        global.fetch.mockImplementation(async (url) => {
            capturedUrl = url;
            return {
                ok: true,
                status: 200,
                json: async () => ({
                    res: { resCode: '200' },
                    list: [],
                    count: 0
                })
            };
        });

        const { req, res } = createMockReqRes('GET', {});
        await handler(req, res);
        expect(capturedUrl).toContain('limit=20');
        expect(capturedUrl).not.toContain('keyword=');
    });

    it('should return 404 when API returns non-200 resCode', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                res: { resCode: '404', resDesc: 'No products' }
            })
        });

        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.statusCode).toBe(404);
        expect(res.body.success).toBe(false);
        expect(res.body.message).toBe('No products');
    });

    it('should return 404 with fallback message when no resDesc', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                res: { resCode: '500' }
            })
        });

        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.statusCode).toBe(404);
    });

    it('should return error status when fetch response is not ok', async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            status: 429
        });

        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.statusCode).toBe(429);
        expect(res.body.success).toBe(false);
    });

    it('should return 500 on fetch exception', async () => {
        global.fetch.mockRejectedValue(new Error('Request timed out'));

        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.statusCode).toBe(500);
        expect(res.body.message).toContain('Request timed out');
    });

    it('should set CORS headers', async () => {
        const { req, res } = createMockReqRes();
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                res: { resCode: '200' },
                list: [],
                count: 0
            })
        });
        await handler(req, res);
        expect(res.headers['Access-Control-Allow-Origin']).toBe('*');
        expect(res.headers['Access-Control-Allow-Methods']).toBe('GET, POST, OPTIONS');
        expect(res.headers['Access-Control-Allow-Headers']).toBe('Content-Type');
    });
});
