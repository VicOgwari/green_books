// generateVapidKeys.js
const webpush = require('web-push');

// Generate the keys
const vapidKeys = webpush.generateVAPIDKeys();

console.log("Public Key:", vapidKeys.publicKey);
console.log("Private Key:", vapidKeys.privateKey);
