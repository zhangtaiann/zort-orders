// api/products.js - Vercel Serverless Function for Products List
import { setCorsHeaders, handlePreflight, validateMethod } from './_shared/cors.js';
import { getCredentials, sendCredentialError, fetchZortout, sendApiError, sendServerError } from './_shared/zortout-client.js';

export default async function handler(req, res) {
    setCorsHeaders(res);
    if (handlePreflight(req, res)) return;
    if (!validateMethod(req, res)) return;

    try {
        const credentials = getCredentials();
        if (!credentials) return sendCredentialError(res);

        const { limit = 20, keyword = '' } = req.query;
        console.log(`📡 Fetching products list${keyword ? ` with keyword: "${keyword}"` : ''}`);

        let path = `/Product/GetProducts?limit=${limit}`;
        if (keyword) {
            path += `&keyword=${encodeURIComponent(keyword)}`;
        }

        const result = await fetchZortout(path, credentials);

        if (!result.ok) return sendApiError(res, result.status);

        const data = result.data;

        if (data.res && data.res.resCode === "200" && data.list) {
            console.log(`✅ Successfully fetched ${data.list.length} products`);

            res.status(200).json({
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
        console.error('Products API error:', error);
        sendServerError(res, error);
    }
}
