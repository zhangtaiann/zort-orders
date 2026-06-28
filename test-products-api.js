// test-products-api.js - ทดสอบการเชื่อมต่อ Products API
const { loadCredentials, makeTestRequest } = require('./test-utils');

console.log('🧪 Testing Zortout Products API Connection...\n');

const credentials = loadCredentials('APISECRET');

async function testGetProducts() {
    console.log('🔍 Testing GetProducts API...');
    const { statusCode, data } = await makeTestRequest(
        'https://open-api.zortout.com/v4/Product/GetProducts?limit=20',
        credentials
    );

    if (statusCode === 200) {
        console.log('✅ GetProducts API Connection Successful!\n');

        console.log('📈 API Response Details:');
        console.log(`   Response Code: ${data.res?.resCode}`);
        console.log(`   Response Description: ${data.res?.resDesc || 'Success'}`);
        console.log(`   Total Products Found: ${data.count || 0}`);
        console.log(`   Products in Response: ${data.list?.length || 0}\n`);

        if (data.list && data.list.length > 0) {
            console.log('📦 Sample Products:');
            data.list.slice(0, 3).forEach((product, index) => {
                console.log(`   ${index + 1}. ${product.name || 'No name'}`);
                console.log(`      SKU: ${product.sku || 'No SKU'}`);
                console.log(`      Price: ${product.sellprice || 'N/A'} THB`);
                console.log(`      Stock: ${product.stock || 0} ${product.unittext || 'units'}`);
                console.log('');
            });
        }
    } else {
        console.log('❌ GetProducts API Error!');
        console.log(`   Status: ${statusCode}`);
        console.log(`   Response: ${JSON.stringify(data, null, 2)}`);
        throw new Error(`API Error: ${statusCode}`);
    }
}

async function testGetProductsWithKeyword() {
    console.log('🔍 Testing GetProducts API with keyword...');
    const { statusCode, data } = await makeTestRequest(
        'https://open-api.zortout.com/v4/Product/GetProducts?limit=20&keyword=kexcelled',
        credentials
    );

    if (statusCode === 200) {
        console.log('✅ GetProducts with Keyword API Connection Successful!\n');

        console.log('📈 Search API Response Details:');
        console.log(`   Response Code: ${data.res?.resCode}`);
        console.log(`   Response Description: ${data.res?.resDesc || 'Success'}`);
        console.log(`   Search Results: ${data.list?.length || 0} products found\n`);

        if (data.list && data.list.length > 0) {
            console.log('🔍 Search Results for "kexcelled":');
            data.list.forEach((product, index) => {
                console.log(`   ${index + 1}. ${product.name || 'No name'}`);
                console.log(`      SKU: ${product.sku || 'No SKU'}`);
                console.log(`      Price: ${product.sellprice || 'N/A'} THB`);
                console.log('');
            });
        } else {
            console.log('   No products found for keyword "kexcelled"');
        }
    } else {
        console.log('❌ GetProducts with Keyword API Error!');
        console.log(`   Status: ${statusCode}`);
        console.log(`   Response: ${JSON.stringify(data, null, 2)}`);
        throw new Error(`API Error: ${statusCode}`);
    }
}

async function runTests() {
    try {
        await testGetProducts();
        console.log('═══════════════════════════════════════════════════════════\n');
        await testGetProductsWithKeyword();
        console.log('═══════════════════════════════════════════════════════════\n');
        console.log('🎉 All API tests completed successfully!');
        console.log('\n💡 Tips:');
        console.log('   - Both GetProducts endpoints are working correctly');
        console.log('   - You can now use these APIs in your application');
        console.log('   - Make sure your server.js has the correct API endpoints');
    } catch (error) {
        console.log('═══════════════════════════════════════════════════════════\n');
        console.log('❌ API Test Failed!');
        console.log(`   Error: ${error.message}`);
        console.log('\n🔧 Troubleshooting:');
        console.log('   1. Check your .env file has correct credentials');
        console.log('   2. Verify your internet connection');
        console.log('   3. Check if the API endpoint URL is correct');
        console.log('   4. Try running: node test-connection.js first');
    }
}

runTests();
