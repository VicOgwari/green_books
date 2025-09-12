import React from "react";
import "./LoadingScreen.css";

const LoadingScreen = () => {
  return (
    <div className="mild-loader">
      <div className="spinner" />
      <p>Loading, please wait...</p>
    </div>
  );
};

export default LoadingScreen;
