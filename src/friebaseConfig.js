import { initializeApp } from 'firebase/app';
import { getStorage } from 'firebase/storage';
import { getAnalytics } from "firebase/analytics";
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
const storage = getStorage(app);
const messaging = getMessaging(app);

// Request notification permissions from the user
export const requestPermission = async () => {
  console.log("Requesting permission for notifications...");
  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    console.log("Notification permission granted.");
    getToken(messaging, {
      vapidKey: process.env.REACT_APP_FIREBASE_VAPID_KEY, 
    })
      .then((currentToken) => {
        if (currentToken) {
          console.log("FCM Token:", currentToken);
          localStorage.setItem("fcmToken", currentToken);

          // Send token to your backend
        } else {
          console.log("No registration token available.");
        }
      })
      .catch((err) => {
        console.error("Error getting token:", err);
      });
  } else {
    console.log("Permission denied.");
  }
};

// Listen for messages when the app is in the foreground
// Listen for messages when the app is in the foreground
onMessage(messaging, (payload) => {
  console.log("📩 Message received: ", payload);

  // Prefer notification if available
  const title = payload.notification?.title || payload.data?.title || "New Notification";
  const body = payload.notification?.body || payload.data?.body || "";

  alert(`New notification: ${title}\n${body}`);
});


const analytics = getAnalytics(app);

export { storage, analytics, messaging };
