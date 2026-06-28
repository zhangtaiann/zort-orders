// Shared test utilities for Zortout API test scripts
const https = require('https');
require('dotenv').config();

function loadCredentials(secretKey = 'APISECRET') {
    const storename = process.env.STORENAME;
    const apikey = process.env.APIKEY;
    const apisecret = process.env[secretKey];

    if (!storename || !apikey || !apisecret) {
        console.error('❌ Error: Missing API credentials in .env file');
        console.log('\nPlease make sure your .env file contains:');
        console.log('STORENAME=your-store-name');
        console.log('APIKEY=your-api-key');
        console.log(`${secretKey}=your-api-secret\n`);
        process.exit(1);
    }

    console.log('📋 Environment Variables Check:');
    console.log(`✅ STORENAME: ${storename}`);
    console.log(`✅ APIKEY: ${apikey.substring(0, 8)}...`);
    console.log(`✅ ${secretKey}: ${apisecret.substring(0, 8)}...\n`);

    return { storename, apikey, apisecret };
}

function makeTestRequest(url, credentials, headerSecretKey = 'apisecret') {
    return new Promise((resolve, reject) => {
        const headers = {
            'storename': credentials.storename,
            'apikey': credentials.apikey,
            [headerSecretKey]: credentials.apisecret,
            'Content-Type': 'application/json'
        };

        console.log(`📡 URL: ${url}`);

        const req = https.request(url, { method: 'GET', headers }, (res) => {
            console.log(`📊 HTTP Status: ${res.statusCode}`);

            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const jsonData = JSON.parse(data);
                    resolve({ statusCode: res.statusCode, data: jsonData });
                } catch (error) {
                    console.log('❌ JSON Parse Error!');
                    console.log(`   Raw Response: ${data}`);
                    reject(error);
                }
            });
        });

        req.on('error', (error) => {
            console.log('❌ Request Error!');
            console.log(`   Error: ${error.message}`);
            reject(error);
        });

        req.setTimeout(10000, () => {
            console.log('❌ Request Timeout!');
            req.destroy();
            reject(new Error('Request timeout'));
        });

        req.end();
    });
}

module.exports = { loadCredentials, makeTestRequest };
