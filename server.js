// server.js - Node.js Express Server for Sales Orders Dashboard
const express = require('express');
const path = require('path');
require('dotenv').config();

const { getHeaders, makeRequest, sendApiError, sendServerError } = require('./lib/zortout');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('.'));

// CORS headers
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    next();
});

// Environment variables validation
const STORENAME = process.env.STORENAME;
const APIKEY = process.env.APIKEY;
const APISECRET = process.env.APISECRET;

if (!STORENAME || !APIKEY || !APISECRET) {
    console.error('❌ Error: Missing required environment variables');
    console.log('Please make sure you have the following in your .env file:');
    console.log('- STORENAME=your-store-name');
    console.log('- APIKEY=your-api-key');
    console.log('- APISECRET=your-api-secret');
    process.exit(1);
}

const headers = getHeaders(STORENAME, APIKEY, APISECRET);

// Routes

// Serve index.html at root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// API endpoint to get orders
app.get('/api/orders', async (req, res) => {
    try {
        console.log('📡 Fetching orders from Zortout API...');

        const apiUrl = 'https://open-api.zortout.com/v4/Order/GetOrders?page=1&limit=50&sortdirection=DESC&status=0,3&paymentstatus=1';
        const response = await makeRequest(apiUrl, headers);

        if (response.statusCode !== 200) {
            return sendApiError(res, response.statusCode);
        }

        const data = response.data;

        if (data.res && data.res.resCode === "200" && data.list) {
            const filteredOrders = data.list.map(order => ({
                id: order.id,
                number: order.number,
                status: order.status,
                paymentstatus: order.paymentstatus,
                saleschannel: order.saleschannel,
                shippingchannel: order.shippingchannel,
                amount: order.amount,
                orderdate: order.orderdate,
                customername: order.customername ? order.customername.replace(/(.{1}).*(.{1})/, '$1***$2') : '',
                list: order.list.map(product => ({
                    id: product.id,
                    name: product.name,
                    productid: product.productid,
                    number: product.number,
                    unittext: product.unittext,
                    pricepernumber: product.pricepernumber,
                    totalprice: product.totalprice
                }))
            }));

            console.log(`✅ Successfully fetched ${filteredOrders.length} orders`);

            res.json({
                success: true,
                orders: filteredOrders,
                count: data.count,
                timestamp: new Date().toISOString()
            });
        } else {
            return res.status(400).json({
                success: false,
                message: data.res?.resDesc || 'ไม่สามารถดึงข้อมูลได้'
            });
        }

    } catch (error) {
        console.error('❌ Orders API error:', error);
        sendServerError(res, error);
    }
});

// API endpoint to get product details
app.get('/api/product', async (req, res) => {
    try {
        const productId = req.query.id;

        if (!productId) {
            return res.status(400).json({
                success: false,
                message: 'Product ID is required'
            });
        }
        console.log(`📡 Fetching product details for ID: ${productId}`);

        const apiUrl = `https://open-api.zortout.com/v4/Product/GetProductDetail?id=${productId}`;
        const response = await makeRequest(apiUrl, headers);

        if (response.statusCode !== 200) {
            return sendApiError(res, response.statusCode);
        }

        const data = response.data;

        if (data.res && data.res.resCode === "200" && data.product) {
            console.log(`✅ Successfully fetched product: ${data.product.name}`);

            res.json({
                success: true,
                product: data.product,
                timestamp: new Date().toISOString()
            });
        } else if (data.id && data.name) {
            console.log(`✅ Successfully fetched product: ${data.name}`);

            res.json({
                success: true,
                product: data,
                timestamp: new Date().toISOString()
            });
        } else {
            return res.status(404).json({
                success: false,
                message: data.res?.resDesc || 'ไม่พบข้อมูลสินค้า'
            });
        }

    } catch (error) {
        console.error('❌ Product API error:', error);
        sendServerError(res, error);
    }
});

// API endpoint to get products list with search
app.get('/api/products', async (req, res) => {
    try {
        const { limit = 20, keyword = '' } = req.query;
        console.log(`📡 Fetching products list${keyword ? ` with keyword: "${keyword}"` : ''}`);

        let apiUrl = `https://open-api.zortout.com/v4/Product/GetProducts?limit=${limit}`;
        if (keyword) {
            apiUrl += `&keyword=${encodeURIComponent(keyword)}`;
        }

        const response = await makeRequest(apiUrl, headers);

        if (response.statusCode !== 200) {
            return sendApiError(res, response.statusCode);
        }

        const data = response.data;

        if (data.res && data.res.resCode === "200" && data.list) {
            console.log(`✅ Successfully fetched ${data.list.length} products`);

            res.json({
                success: true,
                products: data.list,
                count: data.count,
                timestamp: new Date().toISOString()
            });
        } else {
            return res.status(404).json({
                success: false,
                message: data.res?.resDesc || 'ไม่พบข้อมูลสินค้า'
            });
        }

    } catch (error) {
        console.error('❌ Products API error:', error);
        sendServerError(res, error);
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString(),
        environment: {
            storename: STORENAME ? '✅ Set' : '❌ Missing',
            apikey: APIKEY ? '✅ Set' : '❌ Missing',
            apisecret: APISECRET ? '✅ Set' : '❌ Missing'
        }
    });
});

// Handle 404
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint not found'
    });
});

// Start server
app.listen(PORT, () => {
    console.log('🚀 Sales Orders Dashboard Server');
    console.log('================================');
    console.log(`📡 Server running on http://localhost:${PORT}`);
    console.log(`📊 Dashboard: http://localhost:${PORT}`);
    console.log(`🔍 Health check: http://localhost:${PORT}/api/health`);
    console.log('================================');
    console.log(`📋 Environment Variables:`);
    console.log(`   STORENAME: ${STORENAME ? '✅ Set' : '❌ Missing'}`);
    console.log(`   APIKEY: ${APIKEY ? '✅ Set' : '❌ Missing'}`);
    console.log(`   APISECRET: ${APISECRET ? '✅ Set' : '❌ Missing'}`);
    console.log('================================');

    if (!STORENAME || !APIKEY || !APISECRET) {
        console.log('⚠️  Warning: Some environment variables are missing!');
        console.log('   Please check your .env file');
    } else {
        console.log('✅ All environment variables are set');
    }
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down server...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🛑 Shutting down server...');
    process.exit(0);
});
