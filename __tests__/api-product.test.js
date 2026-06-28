const handler = require('../api/product.js').default;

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

describe('api/product handler', () => {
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
        const { req, res } = createMockReqRes('PUT');
        await handler(req, res);
        expect(res.statusCode).toBe(405);
        expect(res.body.message).toBe('Method not allowed');
    });

    it('should return 500 when env vars are missing', async () => {
        delete process.env.APISECRET;
        const { req, res } = createMockReqRes('GET', { id: '123' });
        await handler(req, res);
        expect(res.statusCode).toBe(500);
        expect(res.body.success).toBe(false);
    });

    it('should return 400 when product ID is missing', async () => {
        const { req, res } = createMockReqRes('GET', {});
        await handler(req, res);
        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Product ID is required');
    });

    it('should return product with standard res wrapper', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                res: { resCode: '200' },
                product: { id: 123, name: 'Widget', sku: 'W-001', sellprice: 50 }
            })
        });

        const { req, res } = createMockReqRes('GET', { id: '123' });
        await handler(req, res);
        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.product.name).toBe('Widget');
        expect(res.body.timestamp).toBeDefined();
    });

    it('should return product with direct format (id + name at top level)', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                id: 456,
                name: 'Direct Widget',
                sku: 'DW-001'
            })
        });

        const { req, res } = createMockReqRes('GET', { id: '456' });
        await handler(req, res);
        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.product.name).toBe('Direct Widget');
    });

    it('should return 404 when product not found', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                res: { resCode: '404', resDesc: 'Product not found' }
            })
        });

        const { req, res } = createMockReqRes('GET', { id: '999' });
        await handler(req, res);
        expect(res.statusCode).toBe(404);
        expect(res.body.success).toBe(false);
        expect(res.body.message).toBe('Product not found');
    });

    it('should return 404 with fallback message when no resDesc', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                res: { resCode: '404' }
            })
        });

        const { req, res } = createMockReqRes('GET', { id: '999' });
        await handler(req, res);
        expect(res.statusCode).toBe(404);
    });

    it('should return error status when fetch response is not ok', async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            status: 503
        });

        const { req, res } = createMockReqRes('GET', { id: '123' });
        await handler(req, res);
        expect(res.statusCode).toBe(503);
        expect(res.body.success).toBe(false);
    });

    it('should return 500 on fetch exception', async () => {
        global.fetch.mockRejectedValue(new Error('DNS resolution failed'));

        const { req, res } = createMockReqRes('GET', { id: '123' });
        await handler(req, res);
        expect(res.statusCode).toBe(500);
        expect(res.body.message).toContain('DNS resolution failed');
    });

    it('should set CORS headers', async () => {
        const { req, res } = createMockReqRes('GET', {});
        await handler(req, res);
        expect(res.headers['Access-Control-Allow-Origin']).toBe('*');
    });
});
