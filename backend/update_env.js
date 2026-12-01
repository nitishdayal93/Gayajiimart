const fs = require('fs');
const path = require('path');
const envPath = path.join(__dirname, '.env');
const content = `
STORE_LATITUDE=24.7914
STORE_LONGITUDE=85.0002
DELIVERY_RADIUS_KM=5
`;
fs.appendFileSync(envPath, content);
console.log('Appended to .env');
