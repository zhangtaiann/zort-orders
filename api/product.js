// api/product.js - Vercel Serverless Function for Single Product Details
import { setCorsHeaders, handlePreflight, validateMethod } from './_shared/cors.js';
import { getCredentials, sendCredentialError, fetchZortout, sendApiError, sendServerError } from './_shared/zortout-client.js';

export default async function handler(req, res) {
    setCorsHeaders(res);
    if (handlePreflight(req, res)) return;
    if (!validateMethod(req, res)) return;

    try {
        const credentials = getCredentials();
        if (!credentials) return sendCredentialError(res);

        const productId = req.query.id;
        if (!productId) {
            return res.status(400).json({
                success: false,
                message: 'Product ID is required'
            });
        }

        console.log(`📡 Fetching product details for ID: ${productId}`);

        const result = await fetchZortout(
            `/Product/GetProductDetail?id=${productId}`,
            credentials
        );

        if (!result.ok) return sendApiError(res, result.status);

        const data = result.data;

        if (data.res && data.res.resCode === "200" && data.product) {
            console.log(`✅ Successfully fetched product: ${data.product.name}`);

            res.status(200).json({
                success: true,
                product: data.product,
                timestamp: new Date().toISOString()
            });
        } else if (data.id && data.name) {
            console.log(`✅ Successfully fetched product: ${data.name}`);

            res.status(200).json({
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
        console.error('Product API error:', error);
        sendServerError(res, error);
    }
}
