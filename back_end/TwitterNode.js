const { Issuer } = require('openid-client');
const express = require('express');
const session = require('express-session');
const { request } = require('undici');
const crypto = require('crypto'); // For generating state parameter

const app = express();
const port = 3000;

/* ---- express-session setup ---- */
app.use(session({
  name: 'twitter-session',
  secret: 'YOUR-SECRET', // Change this to a strong secret
  resave: false,
  saveUninitialized: true
}));

// Twitter Issuer discovery URL for OAuth 2.0
const TWITTER_ISSUER_URL = 'https://twitter.com/i/oauth2';
let client;

// Initialize Twitter OAuth2 client
const twitterIssuer = new Issuer({
  issuer: 'https://api.twitter.com',
  authorization_endpoint: 'https://twitter.com/i/oauth2/authorize',
  token_endpoint: 'https://api.twitter.com/oauth2/token',
  userinfo_endpoint: 'https://api.twitter.com/2/users/me',
  jwks_uri: 'https://api.twitter.com/.well-known/jwks.json' // Use this if needed for JWT verification
});

client = new twitterIssuer.Client({
  client_id: 'R3NDSmZ2SGpvcnFzcGxSVzBfWlY6MTpjaQ',
  client_secret: 'P7igjf68cNkRo5787zLl0K4QwfJpPv1ySWK1bQsi1UwtagBX1H',
  redirect_uris: ['http://localhost:3000/callback'],
  response_types: ['code']
});


/* ---- Step 1: Start OAuth Authorization ---- */
app.get('/twitter/oauth2', (req, res) => {
  // Generate a random state value to prevent CSRF attacks
  const state = crypto.randomBytes(16).toString('hex');
  req.session.state = state; // Store the state in session for later comparison

  // Generate the authorization URL
  const authorizationUrl = client.authorizationUrl({
    scope: 'tweet.read users.read offline.access',
    state: state, // Include state parameter in the authorization request
  });

  // Redirect the user to the Twitter authorization URL
  res.redirect(authorizationUrl);
});

/* ---- Step 2: Handle OAuth Callback ---- */
app.get('/callback', async (req, res) => {
  try {
    // Retrieve the callback parameters from the request (code, state)
    const params = client.callbackParams(req);

    // Validate the state (check if it matches the state stored in the session)
    if (params.state !== req.session.state) {
      return res.status(400).send('State mismatch error! Potential CSRF attack.');
    }

    // Complete the OAuth flow and retrieve tokens
    const tokenSet = await client.callback('http://localhost:3000/callback', params, {
      state: req.session.state, // Send the stored state for validation
    });

    // Store the token set in the session
    req.session.tokenSet = tokenSet;

    // Fetch user data from Twitter API using the access token
    const { body } = await request('https://api.twitter.com/2/users/me', {
      headers: {
        Authorization: `Bearer ${tokenSet.access_token}`,
      },
    });

    const userData = await body.json();
    const username = userData.data.username;

    // Respond with a personalized message
    res.send(`Hello, ${username}! You are now logged in via Twitter.`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).send('Error during OAuth callback.');
  }
});

/* ---- Start Express Server ---- */
app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});
