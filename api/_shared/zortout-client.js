// Shared Zortout API client for Vercel serverless functions

const ZORTOUT_BASE_URL = 'https://open-api.zortout.com/v4';

export function getCredentials() {
    const storename = process.env.STORENAME;
    const apikey = process.env.APIKEY;
    const apisecret = process.env.APISECRET;

    if (!storename || !apikey || !apisecret) {
        return null;
    }

    return { storename, apikey, apisecret };
}

export function sendCredentialError(res) {
    return res.status(500).json({
        success: false,
        message: 'ข้อมูล API ไม่ได้ถูกตั้งค่าใน environment variables'
    });
}

export async function fetchZortout(path, credentials) {
    const url = `${ZORTOUT_BASE_URL}${path}`;

    const response = await fetch(url, {
        method: 'GET',
        headers: {
            'storename': credentials.storename,
            'apikey': credentials.apikey,
            'apisecret': credentials.apisecret,
            'Content-Type': 'application/json'
        }
    });

    if (!response.ok) {
        return {
            ok: false,
            status: response.status,
            data: null
        };
    }

    const data = await response.json();
    return { ok: true, status: response.status, data };
}

export function sendApiError(res, status) {
    return res.status(status).json({
        success: false,
        message: `API Error: ${status} - ตรวจสอบข้อมูล API credentials`
    });
}

export function sendServerError(res, error) {
    return res.status(500).json({
        success: false,
        message: `เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์: ${error.message}`
    });
}
