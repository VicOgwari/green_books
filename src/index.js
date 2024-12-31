import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter as Router } from 'react-router-dom';
import './index.css';
import App from './App';
import { GoogleOAuthProvider } from '@react-oauth/google';


const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <GoogleOAuthProvider clientId='894516605829-as8cplostlhlkho7shncitak8e2iocs6.apps.googleusercontent.com'>
      <Router>
        <App />
      </Router>
    </GoogleOAuthProvider>

  </React.StrictMode>
);

