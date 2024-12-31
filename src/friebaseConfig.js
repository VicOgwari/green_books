import { initializeApp } from 'firebase/app';
import { getStorage } from 'firebase/storage';
import { getAnalytics } from "firebase/analytics";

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
// Reference the specific bucket, "library-documents"
// const documentsStorage = getStorage(app, "gs://green-books-21d43.appspot.com/library-documents");

const analytics = getAnalytics(app);

export { storage, analytics };
