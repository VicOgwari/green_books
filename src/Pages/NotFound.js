import React from 'react';
import { useNavigate } from 'react-router-dom';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="hero not-found">
      <div className="hero-content">
        <h1>404 - Page Not Found</h1>
        <p>Oops! The page you're looking for doesn't exist.</p>
        <div className="hero-buttons">
          <button className="hero-btn" onClick={() => navigate('/')}>
            Go to Homepage
          </button>
          <button className="hero-btn" onClick={() => navigate(-1)}>
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
