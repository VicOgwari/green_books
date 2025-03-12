importScripts("https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js");
importScripts("https://www.gstatic.com/firebasejs/10.4.0/firebase-messaging.js");

firebase.initializeApp({
  apiKey: "AIzaSyBs4ypYLa13gMSzSZrri_FEXLaJCb44u5I",
  authDomain: "green-books-21d43.firebaseapp.com",
  projectId: "green-books-21d43",
  storageBucket: "green-books-21d43.appspot.com",
  messagingSenderId: "459091214167",
  appId: "1:459091214167:web:7d1b0b738c76c6b7210812",
  measurementId: "G-N80220S8TZ"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log("Received background message ", payload);
  self.registration.showNotification(payload.notification.title, {
    body: payload.notification.body,
    icon: "/logo.png",
  });
});
