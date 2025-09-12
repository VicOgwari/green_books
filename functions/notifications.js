// helpers/notifications.js
const admin = require("firebase-admin");

/**
 * Send a push notification to a given FCM topic
 * @param {string} topic - The FCM topic (e.g. "Engineering", "Medicine")
 * @param {Object} messageData - The notification content
 * @param {string} messageData.title - Notification title
 * @param {string} messageData.body - Notification body text
 * @param {Object} [messageData.data] - Extra custom key/value pairs (optional)
 */
async function sendNotificationToTopic(topic, { title, body, data = {} }) {
  try {
    const message = {
      notification: { title, body },
      data, // ✅ optional extra info (like bookId, URL, etc.)
      topic, // 👈 school name directly as topic
    };

    const response = await admin.messaging().send(message);

    console.log(`✅ Notification sent to topic "${topic}":`, response);
    return { success: true, response };
  } catch (error) {
    console.error(`❌ Error sending notification to topic "${topic}":`, error);
    return { success: false, error };
  }
}

// Subscribe follower to followee’s UID topic
async function subscribeToUserTopic(followerFcmToken, targetUserId) {
  try {
    const response = await admin.messaging().subscribeToTopic([followerFcmToken], `user_${targetUserId}`);
    console.log(`✅ Subscribed to topic user_${targetUserId}:`, response);
  } catch (err) {
    console.error("❌ Error subscribing:", err);
  }
}

async function unsubscribeFromUserTopic(followerFcmToken, targetUserId) {
  try {
    const response = await admin.messaging().unsubscribeFromTopic([followerFcmToken], `user_${targetUserId}`);
    console.log(`✅ Unsubscribed from topic user_${targetUserId}:`, response);
  } catch (err) {
    console.error("❌ Error unsubscribing:", err);
  }
}

async function notifyFollowers(userId, title, body, url) {
  try {
    const message = {
      notification: { title, body },
      data: { url },
      topic: `user_${userId}`,
    };

    const response = await admin.messaging().send(message);
    console.log(`📢 Sent notification to followers of user_${userId}`, response);
  } catch (err) {
    console.error("❌ Error sending user topic notification:", err);
  }
}


module.exports = { sendNotificationToTopic, subscribeToUserTopic, unsubscribeFromUserTopic, notifyFollowers };
