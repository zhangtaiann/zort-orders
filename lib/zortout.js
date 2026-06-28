// Shared Zortout API utilities for Express server
const https = require('https');

const ZORTOUT_BASE_URL = 'https://open-api.zortout.com/v4';

function getHeaders(storename, apikey, apisecret) {
    return {
        'storename': storename,
        'apikey': apikey,
        'apisecret': apisecret,
        'Content-Type': 'application/json'
    };
}

function makeRequest(url, headers) {
    return new Promise((resolve, reject) => {
        const req = https.request(url, { headers }, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const jsonData = JSON.parse(data);
                    resolve({
                        statusCode: res.statusCode,
                        data: jsonData
                    });
                } catch (error) {
                    reject(new Error(`JSON Parse Error: ${error.message}`));
                }
            });
        });

        req.on('error', (error) => {
            reject(new Error(`Request Error: ${error.message}`));
        });

        req.end();
    });
}

function sendApiError(res, statusCode) {
    return res.status(statusCode).json({
        success: false,
        message: `API Error: ${statusCode} - ตรวจสอบข้อมูล API credentials`
    });
}

function sendServerError(res, error) {
    return res.status(500).json({
        success: false,
        message: `เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์: ${error.message}`
    });
}

module.exports = {
    ZORTOUT_BASE_URL,
    getHeaders,
    makeRequest,
    sendApiError,
    sendServerError
};
