// test-product-detail.js - ทดสอบการเชื่อมต่อ GetProductDetail API
const { loadCredentials, makeTestRequest } = require('./test-utils');

console.log('🧪 Testing Zortout GetProductDetail API...\n');

const credentials = loadCredentials('APISECRET');

const testProductIds = [4470988, 4470987, 4470964, 4470963, 4470962];

async function testProductDetail(productId) {
    console.log(`🔍 Testing Product Detail for ID: ${productId}`);
    const { statusCode, data } = await makeTestRequest(
        `https://open-api.zortout.com/v4/Product/GetProductDetail?id=${productId}`,
        credentials
    );

    console.log('📈 Raw API Response:');
    console.log(JSON.stringify(data, null, 2));

    if (statusCode === 200) {
        console.log('✅ Product Detail API Response Received!');

        if (data.res && data.res.resCode === "200") {
            console.log('✅ API Success Response');
            if (data.product) {
                console.log('✅ Product data found');
                console.log(`   Name: ${data.product.name}`);
                console.log(`   SKU: ${data.product.sku}`);
                console.log(`   Price: ${data.product.sellprice}`);
            } else {
                console.log('❌ No product data in response');
            }
        } else {
            console.log('❌ API Error Response');
            console.log(`   Response Code: ${data.res?.resCode}`);
            console.log(`   Response Description: ${data.res?.resDesc}`);
        }
    } else {
        console.log('❌ HTTP Error Response');
        console.log(`   Status: ${statusCode}`);
    }

    console.log('═══════════════════════════════════════════════════════════\n');
}

async function testProductGet(productId) {
    console.log(`🔍 Testing GetProduct (without Detail) for ID: ${productId}`);
    const { statusCode, data } = await makeTestRequest(
        `https://open-api.zortout.com/v4/Product/GetProduct?id=${productId}`,
        credentials
    );

    console.log('📈 Alternative API Response:');
    console.log(JSON.stringify(data, null, 2));
    console.log('═══════════════════════════════════════════════════════════\n');
}

async function runTests() {
    try {
        for (let productId of testProductIds) {
            try {
                await testProductDetail(productId);
                await new Promise(resolve => setTimeout(resolve, 1000));
            } catch (error) {
                console.log(`Failed for product ${productId}: ${error.message}`);
            }
        }

        console.log('🔄 Testing alternative GetProduct API (without Detail)...\n');
        try {
            await testProductGet(testProductIds[0]);
        } catch (error) {
            console.log(`Alternative API failed: ${error.message}`);
        }

        console.log('🎉 Product Detail API tests completed!');
        console.log('\n💡 Analysis:');
        console.log('   - Check if GetProductDetail returns different response structure');
        console.log('   - Verify if product IDs exist in the detail API');
        console.log('   - Consider using GetProduct instead of GetProductDetail');

    } catch (error) {
        console.log('❌ Test Failed!');
        console.log(`   Error: ${error.message}`);
    }
}

runTests();
