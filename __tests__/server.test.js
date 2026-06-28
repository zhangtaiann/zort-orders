const request = require('supertest');
const https = require('https');
const { EventEmitter } = require('events');

// Set required env vars before requiring server.js
process.env.STORENAME = 'test-store';
process.env.APIKEY = 'test-api-key';
process.env.APISECRET = 'test-api-secret';

const { app, makeZortoutRequest } = require('../server');

jest.mock('https');

describe('makeZortoutRequest', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('should resolve with parsed JSON data on success', async () => {
        const mockResponse = new EventEmitter();
        mockResponse.statusCode = 200;

        const mockReq = new EventEmitter();
        mockReq.end = jest.fn();

        https.request.mockImplementation((url, opts, callback) => {
            callback(mockResponse);
            return mockReq;
        });

        const promise = makeZortoutRequest('https://example.com/api', { 'Content-Type': 'application/json' });

        mockResponse.emit('data', JSON.stringify({ success: true }));
        mockResponse.emit('end');

        const result = await promise;
        expect(result).toEqual({ statusCode: 200, data: { success: true } });
    });

    it('should reject on invalid JSON response', async () => {
        const mockResponse = new EventEmitter();
        mockResponse.statusCode = 200;

        const mockReq = new EventEmitter();
        mockReq.end = jest.fn();

        https.request.mockImplementation((url, opts, callback) => {
            callback(mockResponse);
            return mockReq;
        });

        const promise = makeZortoutRequest('https://example.com/api', {});

        mockResponse.emit('data', 'not json');
        mockResponse.emit('end');

        await expect(promise).rejects.toThrow('JSON Parse Error');
    });

    it('should reject on request error', async () => {
        const mockReq = new EventEmitter();
        mockReq.end = jest.fn();

        https.request.mockImplementation((url, opts, callback) => {
            return mockReq;
        });

        const promise = makeZortoutRequest('https://example.com/api', {});

        mockReq.emit('error', new Error('connection refused'));

        await expect(promise).rejects.toThrow('Request Error: connection refused');
    });

    it('should accumulate chunked data', async () => {
        const mockResponse = new EventEmitter();
        mockResponse.statusCode = 200;

        const mockReq = new EventEmitter();
        mockReq.end = jest.fn();

        https.request.mockImplementation((url, opts, callback) => {
            callback(mockResponse);
            return mockReq;
        });

        const promise = makeZortoutRequest('https://example.com/api', {});

        mockResponse.emit('data', '{"key":');
        mockResponse.emit('data', '"value"}');
        mockResponse.emit('end');

        const result = await promise;
        expect(result).toEqual({ statusCode: 200, data: { key: 'value' } });
    });
});

describe('Express routes', () => {
    describe('GET /', () => {
        it('should serve index.html', async () => {
            const res = await request(app).get('/');
            expect(res.status).toBe(200);
            expect(res.headers['content-type']).toMatch(/html/);
        });
    });

    describe('GET /api/health', () => {
        it('should return health check with env status', async () => {
            const res = await request(app).get('/api/health');
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.message).toBe('Server is running');
            expect(res.body.timestamp).toBeDefined();
            expect(res.body.environment).toBeDefined();
        });
    });

    describe('CORS headers', () => {
        it('should set CORS headers on responses', async () => {
            const res = await request(app).get('/api/health');
            expect(res.headers['access-control-allow-origin']).toBe('*');
            expect(res.headers['access-control-allow-methods']).toBe('GET, POST, OPTIONS');
            expect(res.headers['access-control-allow-headers']).toBe('Content-Type');
        });
    });

    describe('404 handler', () => {
        it('should return 404 for unknown endpoints', async () => {
            const res = await request(app).get('/api/nonexistent');
            expect(res.status).toBe(404);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toBe('Endpoint not found');
        });
    });

    describe('GET /api/orders', () => {
        afterEach(() => {
            jest.restoreAllMocks();
        });

        it('should return filtered orders on successful API response', async () => {
            const mockApiData = {
                res: { resCode: '200', resDesc: 'Success' },
                list: [
                    {
                        id: 1,
                        number: 'ORD-001',
                        status: 0,
                        paymentstatus: 1,
                        saleschannel: 'online',
                        shippingchannel: 'post',
                        amount: 500,
                        orderdate: '2025-01-01',
                        customername: 'John Doe',
                        sensitiveField: 'should be removed',
                        list: [
                            {
                                id: 10,
                                name: 'Widget',
                                productid: 'P001',
                                number: 2,
                                unittext: 'pcs',
                                pricepernumber: 250,
                                totalprice: 500,
                                internalField: 'should be removed'
                            }
                        ]
                    }
                ],
                count: 1
            };

            const mockResponse = new EventEmitter();
            mockResponse.statusCode = 200;
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                callback(mockResponse);
                process.nextTick(() => {
                    mockResponse.emit('data', JSON.stringify(mockApiData));
                    mockResponse.emit('end');
                });
                return mockReq;
            });

            const res = await request(app).get('/api/orders');
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.orders).toHaveLength(1);
            expect(res.body.count).toBe(1);

            const order = res.body.orders[0];
            expect(order.id).toBe(1);
            expect(order.number).toBe('ORD-001');
            expect(order.customername).toBe('J***e');
            expect(order.sensitiveField).toBeUndefined();
            expect(order.list[0].internalField).toBeUndefined();
            expect(order.list[0].name).toBe('Widget');
        });

        it('should anonymize customer names correctly', async () => {
            const mockApiData = {
                res: { resCode: '200' },
                list: [
                    {
                        id: 1, number: 'O1', status: 0, paymentstatus: 1,
                        saleschannel: '', shippingchannel: '', amount: 0,
                        orderdate: '', customername: '',
                        list: []
                    },
                    {
                        id: 2, number: 'O2', status: 0, paymentstatus: 1,
                        saleschannel: '', shippingchannel: '', amount: 0,
                        orderdate: '', customername: 'AB',
                        list: []
                    }
                ],
                count: 2
            };

            const mockResponse = new EventEmitter();
            mockResponse.statusCode = 200;
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                callback(mockResponse);
                process.nextTick(() => {
                    mockResponse.emit('data', JSON.stringify(mockApiData));
                    mockResponse.emit('end');
                });
                return mockReq;
            });

            const res = await request(app).get('/api/orders');
            expect(res.body.orders[0].customername).toBe('');
            expect(res.body.orders[1].customername).toBe('A***B');
        });

        it('should return 400 when API returns non-200 resCode', async () => {
            const mockApiData = {
                res: { resCode: '400', resDesc: 'Bad request' }
            };

            const mockResponse = new EventEmitter();
            mockResponse.statusCode = 200;
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                callback(mockResponse);
                process.nextTick(() => {
                    mockResponse.emit('data', JSON.stringify(mockApiData));
                    mockResponse.emit('end');
                });
                return mockReq;
            });

            const res = await request(app).get('/api/orders');
            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toBe('Bad request');
        });

        it('should return API status code on non-200 HTTP response', async () => {
            const mockApiData = { error: 'Unauthorized' };

            const mockResponse = new EventEmitter();
            mockResponse.statusCode = 401;
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                callback(mockResponse);
                process.nextTick(() => {
                    mockResponse.emit('data', JSON.stringify(mockApiData));
                    mockResponse.emit('end');
                });
                return mockReq;
            });

            const res = await request(app).get('/api/orders');
            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
        });

        it('should return 500 on request error', async () => {
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                process.nextTick(() => {
                    mockReq.emit('error', new Error('network failure'));
                });
                return mockReq;
            });

            const res = await request(app).get('/api/orders');
            expect(res.status).toBe(500);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toContain('network failure');
        });
    });

    describe('GET /api/product', () => {
        afterEach(() => {
            jest.restoreAllMocks();
        });

        it('should return 400 when no product ID provided', async () => {
            const res = await request(app).get('/api/product');
            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toBe('Product ID is required');
        });

        it('should return product with standard res wrapper format', async () => {
            const mockApiData = {
                res: { resCode: '200' },
                product: { id: 123, name: 'Test Product', sku: 'TP-001', sellprice: 100 }
            };

            const mockResponse = new EventEmitter();
            mockResponse.statusCode = 200;
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                callback(mockResponse);
                process.nextTick(() => {
                    mockResponse.emit('data', JSON.stringify(mockApiData));
                    mockResponse.emit('end');
                });
                return mockReq;
            });

            const res = await request(app).get('/api/product?id=123');
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.product.name).toBe('Test Product');
        });

        it('should return product with direct format (id + name at top level)', async () => {
            const mockApiData = {
                id: 456,
                name: 'Direct Product',
                sku: 'DP-001'
            };

            const mockResponse = new EventEmitter();
            mockResponse.statusCode = 200;
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                callback(mockResponse);
                process.nextTick(() => {
                    mockResponse.emit('data', JSON.stringify(mockApiData));
                    mockResponse.emit('end');
                });
                return mockReq;
            });

            const res = await request(app).get('/api/product?id=456');
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.product.name).toBe('Direct Product');
        });

        it('should return 404 when product not found', async () => {
            const mockApiData = {
                res: { resCode: '404', resDesc: 'Not found' }
            };

            const mockResponse = new EventEmitter();
            mockResponse.statusCode = 200;
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                callback(mockResponse);
                process.nextTick(() => {
                    mockResponse.emit('data', JSON.stringify(mockApiData));
                    mockResponse.emit('end');
                });
                return mockReq;
            });

            const res = await request(app).get('/api/product?id=999');
            expect(res.status).toBe(404);
            expect(res.body.success).toBe(false);
        });

        it('should return API status code on non-200 HTTP response', async () => {
            const mockApiData = { error: 'Forbidden' };

            const mockResponse = new EventEmitter();
            mockResponse.statusCode = 403;
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                callback(mockResponse);
                process.nextTick(() => {
                    mockResponse.emit('data', JSON.stringify(mockApiData));
                    mockResponse.emit('end');
                });
                return mockReq;
            });

            const res = await request(app).get('/api/product?id=123');
            expect(res.status).toBe(403);
            expect(res.body.success).toBe(false);
        });

        it('should return 500 on request error', async () => {
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                process.nextTick(() => {
                    mockReq.emit('error', new Error('timeout'));
                });
                return mockReq;
            });

            const res = await request(app).get('/api/product?id=123');
            expect(res.status).toBe(500);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toContain('timeout');
        });
    });

    describe('GET /api/products', () => {
        afterEach(() => {
            jest.restoreAllMocks();
        });

        it('should return products list on success', async () => {
            const mockApiData = {
                res: { resCode: '200' },
                list: [
                    { id: 1, name: 'Product A', sku: 'A1' },
                    { id: 2, name: 'Product B', sku: 'B2' }
                ],
                count: 2
            };

            const mockResponse = new EventEmitter();
            mockResponse.statusCode = 200;
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                callback(mockResponse);
                process.nextTick(() => {
                    mockResponse.emit('data', JSON.stringify(mockApiData));
                    mockResponse.emit('end');
                });
                return mockReq;
            });

            const res = await request(app).get('/api/products');
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.products).toHaveLength(2);
            expect(res.body.count).toBe(2);
        });

        it('should pass keyword parameter to API URL', async () => {
            const mockApiData = {
                res: { resCode: '200' },
                list: [{ id: 1, name: 'Widget' }],
                count: 1
            };

            const mockResponse = new EventEmitter();
            mockResponse.statusCode = 200;
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            let capturedUrl;
            https.request.mockImplementation((url, opts, callback) => {
                capturedUrl = url;
                callback(mockResponse);
                process.nextTick(() => {
                    mockResponse.emit('data', JSON.stringify(mockApiData));
                    mockResponse.emit('end');
                });
                return mockReq;
            });

            await request(app).get('/api/products?keyword=widget&limit=10');
            expect(capturedUrl).toContain('keyword=widget');
            expect(capturedUrl).toContain('limit=10');
        });

        it('should return 404 when API returns non-200 resCode', async () => {
            const mockApiData = {
                res: { resCode: '404', resDesc: 'No products found' }
            };

            const mockResponse = new EventEmitter();
            mockResponse.statusCode = 200;
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                callback(mockResponse);
                process.nextTick(() => {
                    mockResponse.emit('data', JSON.stringify(mockApiData));
                    mockResponse.emit('end');
                });
                return mockReq;
            });

            const res = await request(app).get('/api/products');
            expect(res.status).toBe(404);
            expect(res.body.success).toBe(false);
        });

        it('should return API status code on non-200 HTTP response', async () => {
            const mockApiData = { error: 'Server Error' };

            const mockResponse = new EventEmitter();
            mockResponse.statusCode = 502;
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                callback(mockResponse);
                process.nextTick(() => {
                    mockResponse.emit('data', JSON.stringify(mockApiData));
                    mockResponse.emit('end');
                });
                return mockReq;
            });

            const res = await request(app).get('/api/products');
            expect(res.status).toBe(502);
            expect(res.body.success).toBe(false);
        });

        it('should return 500 on request error', async () => {
            const mockReq = new EventEmitter();
            mockReq.end = jest.fn();

            https.request.mockImplementation((url, opts, callback) => {
                process.nextTick(() => {
                    mockReq.emit('error', new Error('ECONNREFUSED'));
                });
                return mockReq;
            });

            const res = await request(app).get('/api/products');
            expect(res.status).toBe(500);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toContain('ECONNREFUSED');
        });
    });
});
