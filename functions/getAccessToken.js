require('dotenv').config();
const axios = require('axios');
const base64 = require('base-64');

const consumerKey = process.env.SAF_CONSUMER_KEY;
const consumerSecret = process.env.SAF_CONSUMER_SECRET;
const auth = base64.encode(`${consumerKey}:${consumerSecret}`);

const getAccessToken = async () => {
    try {
        const response = await axios.get("https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials", {
            headers: {
                Authorization: `Basic ${auth}`
            }
        });
        console.log("✅ Access Token:", response.data);
        return response.data.access_token;
    } catch (error) {
        console.error("Error fetching access token:", error);
    }
};

module.exports = { getAccessToken };
