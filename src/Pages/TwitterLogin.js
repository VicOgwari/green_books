import React from "react";

const TwitterLogin = () => {
  const handleLogin = () => {
    window.location.href = "http://localhost:3000/auth/twitter";
  };

  return (
    <div>
      <h1>Welcome to My App</h1>
      <button onClick={handleLogin}>Login with Twitter</button>
    </div>
  );
};

export default TwitterLogin;
