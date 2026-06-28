// test-connection.js - ทดสอบการเชื่อมต่อ API ก่อนรันเซิร์ฟเวอร์
const { loadCredentials, makeTestRequest } = require('./test-utils');

console.log('🧪 Testing Zortout API Connection...\n');

const credentials = loadCredentials('PISECRET');

const testUrl = 'https://open-api.zortout.com/v4/Order/GetOrders?status="0,3"&limit=3&paymentstatus=1&sortdirection=DESC';

console.log('🔍 Testing API connection to Zortout...');

makeTestRequest(testUrl, credentials, 'pisecret')
    .then(({ statusCode, data }) => {
        if (statusCode === 200) {
            console.log('✅ API Connection Successful!\n');

            console.log('📈 API Response Details:');
            console.log(`   Response Code: ${data.res?.resCode}`);
            console.log(`   Response Description: ${data.res?.resDesc || 'Success'}`);
            console.log(`   Total Orders Found: ${data.list?.length || 0}`);
            console.log(`   Total Count: ${data.count || 0}\n`);

            if (data.list && data.list.length > 0) {
                console.log('📋 Sample Orders:');
                data.list.slice(0, 3).forEach((order, index) => {
                    console.log(`   ${index + 1}. Order #${order.number}`);
                    console.log(`      Status: ${order.status} | Payment: ${order.paymentstatus}`);
                    console.log(`      Channel: ${order.saleschannel}`);
                    console.log(`      Amount: ${order.amount} THB`);
                    console.log(`      Products: ${order.list?.length || 0} items\n`);
                });
            } else {
                console.log('📝 No orders found matching the criteria\n');
            }

            console.log('🎉 Ready to start the server!');
            console.log('Run: npm start');
        } else {
            console.log('❌ API Error Response:');
            console.log(JSON.stringify(data, null, 2));
        }
    })
    .catch((error) => {
        console.log('❌ Network Error:', error.message);
        console.log('\nPossible issues:');
        console.log('1. Check your internet connection');
        console.log('2. Verify API credentials in .env file');
        console.log('3. Check if Zortout API is accessible');
    });
