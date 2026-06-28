// Shared CORS and request validation for Vercel serverless functions

export function setCorsHeaders(res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export function handlePreflight(req, res) {
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return true;
    }
    return false;
}

export function validateMethod(req, res, allowed = 'GET') {
    if (req.method !== allowed) {
        res.status(405).json({
            success: false,
            message: 'Method not allowed'
        });
        return false;
    }
    return true;
}
