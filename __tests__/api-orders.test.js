const handler = require('../api/orders.js').default;

// Mock global fetch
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

describe('api/orders handler', () => {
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
        const { req, res } = createMockReqRes('POST');
        await handler(req, res);
        expect(res.statusCode).toBe(405);
        expect(res.body.message).toBe('Method not allowed');
    });

    it('should return 500 when env vars are missing', async () => {
        delete process.env.STORENAME;
        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.statusCode).toBe(500);
        expect(res.body.success).toBe(false);
    });

    it('should set CORS headers', async () => {
        const { req, res } = createMockReqRes();
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({ res: { resCode: '200' }, list: [], count: 0 })
        });
        await handler(req, res);
        expect(res.headers['Access-Control-Allow-Origin']).toBe('*');
        expect(res.headers['Access-Control-Allow-Methods']).toBe('GET, POST, OPTIONS');
    });

    it('should return filtered orders on success', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                res: { resCode: '200' },
                list: [
                    {
                        id: 1,
                        number: 'ORD-001',
                        status: 0,
                        paymentstatus: 1,
                        saleschannel: 'online',
                        shippingchannel: 'post',
                        amount: 1000,
                        orderdate: '2025-01-01',
                        customername: 'Alice Smith',
                        extraField: 'removed',
                        list: [
                            {
                                id: 10,
                                productid: 'P1',
                                name: 'Item A',
                                number: 3,
                                unittext: 'pcs',
                                pricepernumber: 100,
                                totalprice: 300,
                                secret: 'removed'
                            }
                        ]
                    }
                ],
                count: 1
            })
        });

        const { req, res } = createMockReqRes();
        await handler(req, res);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.orders).toHaveLength(1);
        expect(res.body.orders[0].customername).toBe('A***h');
        expect(res.body.orders[0].extraField).toBeUndefined();
        expect(res.body.orders[0].list[0].secret).toBeUndefined();
    });

    it('should handle empty customer name', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                res: { resCode: '200' },
                list: [
                    {
                        id: 1, number: 'O1', status: 0, paymentstatus: 1,
                        saleschannel: '', shippingchannel: '', amount: 0,
                        orderdate: '', customername: '',
                        list: []
                    }
                ],
                count: 1
            })
        });

        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.body.orders[0].customername).toBe('');
    });

    it('should handle null customer name', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                res: { resCode: '200' },
                list: [
                    {
                        id: 1, number: 'O1', status: 0, paymentstatus: 1,
                        saleschannel: '', shippingchannel: '', amount: 0,
                        orderdate: '', customername: null,
                        list: []
                    }
                ],
                count: 1
            })
        });

        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.body.orders[0].customername).toBe('');
    });

    it('should return 400 when API returns non-200 resCode', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                res: { resCode: '400', resDesc: 'Invalid request' }
            })
        });

        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Invalid request');
    });

    it('should return error status when fetch response is not ok', async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            status: 401
        });

        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.statusCode).toBe(401);
        expect(res.body.success).toBe(false);
    });

    it('should return 500 on fetch exception', async () => {
        global.fetch.mockRejectedValue(new Error('Network error'));

        const { req, res } = createMockReqRes();
        await handler(req, res);
        expect(res.statusCode).toBe(500);
        expect(res.body.message).toContain('Network error');
    });
});
