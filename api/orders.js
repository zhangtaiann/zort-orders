// api/orders.js - Vercel Serverless Function
import { setCorsHeaders, handlePreflight, validateMethod } from './_shared/cors.js';
import { getCredentials, sendCredentialError, fetchZortout, sendApiError, sendServerError } from './_shared/zortout-client.js';

export default async function handler(req, res) {
    setCorsHeaders(res);
    if (handlePreflight(req, res)) return;
    if (!validateMethod(req, res)) return;

    try {
        const credentials = getCredentials();
        if (!credentials) return sendCredentialError(res);

        const result = await fetchZortout(
            '/Order/GetOrders?page=1&limit=50&sortdirection=DESC&status=0,3&paymentstatus=1',
            credentials
        );

        if (!result.ok) return sendApiError(res, result.status);

        const data = result.data;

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
                    productid: product.productid,
                    name: product.name,
                    number: product.number,
                    unittext: product.unittext,
                    pricepernumber: product.pricepernumber,
                    totalprice: product.totalprice
                }))
            }));

            res.status(200).json({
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
        console.error('Orders API error:', error);
        sendServerError(res, error);
    }
}
