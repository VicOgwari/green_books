// firebase.js
import { initializeApp } from "firebase/app";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyBs4ypYLa13gMSzSZrri_FEXLaJCb44u5I",
  authDomain: "green-books-21d43.firebaseapp.com",
  projectId: "green-books-21d43",
  storageBucket: "green-books-21d43.appspot.com",
  messagingSenderId: "459091214167",
  appId: "1:459091214167:web:7d1b0b738c76c6b7210812",
  measurementId: "G-N80220S8TZ"
};

const app = initializeApp(firebaseConfig);
export const messaging = getMessaging(app);

// Get FCM token (ask permission)
export const requestForToken = async () => {
  try {
    const token = await getToken(messaging, {
      vapidKey: process.env.REACT_APP_VAPID_PUBLIC_KEY,
    });
    if (token) {
      console.log("✅ FCM Token:", token);
      return token;
    } else {
      console.log("❌ No registration token available. Request permission.");
      return null;
    }
  } catch (err) {
    console.error("An error occurred while retrieving token.", err);
    return null;
  }
};


// Listen for messages in foreground
export const onMessageListener = () =>
  new Promise((resolve) => {
    onMessage(messaging, (payload) => {
      resolve(payload);
    });
});
