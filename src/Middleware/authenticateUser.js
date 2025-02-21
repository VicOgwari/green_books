// middleware/authenticateUser.js
const jwt = require('jsonwebtoken');
// require('dotenv').config();



const authenticateUser = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Get the token from 'Bearer token'

  if (!token) {
    return res.status(401).json({ message: 'No token provided, authorization denied.' });
  }

  try {
    const decoded = jwt.verify(token, "133b73695475d925ca711d486eec24754e36391b614d8586ccafeede20699c672cdc06ed4dfe2328dbec05dd58567422065a2e14478eb9f0001d3c866bd46a300411cfda5bce6d8c599d45c5745155bb205d2277bbad1c3e2442eca3fc26c96cf811e94ee82dc0c11f3f18f332079f0b9284b6cb3dbd6a7e4ee6e2affb9e425123db16e90685f32bc79e8470e9a429ec1a347e6ac5648b41c7477ec0748282965c91378ccc9bde4681ec8e83092761cefc0de3be2cb5a8947590fea9faadf1a45d78f1ddb495c86c8f292e7ac9e60ec7d1a999d92a771c23ceae0ad04b8cbe7906c3aa6f520b7317f715e280e7cc6ef198238f42717332c1f89550232e8c3c20"); // Verify the token
    req.user = decoded; // Attach the decoded user information to the request
    next(); // Continue to the next middleware or route handler
  } catch (error) {
    return res.status(403).json({ message: 'Invalid token, authorization denied.' });
  }
};

module.exports = authenticateUser;
