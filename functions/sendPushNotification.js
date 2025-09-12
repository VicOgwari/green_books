// utils/sendPushNotification.js
const admin = require("firebase-admin");
const { User } = require("./DocumentSchema");

/**
 * Send a push notification to one or more FCM tokens and clean up expired ones.
 * @param {string} userId - The target user's ID.
 * @param {string[]} tokens - Array of FCM device tokens.
 * @param {object} payload - Notification payload { title, body, click_action }.
 */
async function sendPushNotification(userId, tokens, payload) {
  if (!Array.isArray(tokens) || tokens.length === 0) {
    console.warn("No FCM tokens to send notification to.");
    return;
  }

  const message = {
    notification: {
      title: payload.title,
      body: payload.body,
    },
    data: {
      click_action: payload.click_action || "",
    },
    tokens,
  };

  try {
    const response = await admin.messaging().sendEachForMulticast(message);
    console.log(`✅ Push notification sent: ${response.successCount} success, ${response.failureCount} failed`);

    // Collect invalid tokens
    const failedTokens = [];
    response.responses.forEach((resp, idx) => {
      if (!resp.success) {
        const errorCode = resp.error?.code;
        console.warn(`❌ Token error [${tokens[idx]}]: ${errorCode}`);
        if (
          errorCode === "messaging/invalid-argument" ||
          errorCode === "messaging/invalid-registration-token" ||
          errorCode === "messaging/registration-token-not-registered"
        ) {
          failedTokens.push(tokens[idx]);
        }
      }
    });

    // Remove bad tokens from DB
    if (failedTokens.length > 0) {
      await User.updateOne(
        { _id: userId },
        { $pull: { fcmTokens: { $in: failedTokens } } }
      );
      console.log("🧹 Removed invalid tokens:", failedTokens);
    }
  } catch (error) {
    console.error("❌ Error sending push notification:", error);
  }
}

module.exports = sendPushNotification;
