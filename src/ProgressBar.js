import React from "react";
import "./ProgressBar.css";

const ProgressBar = ({ 
  fileName, 
  progress, 
  description, 
  onFinalize, 
  final,
  finalizing,
  onDismiss 
}) => {
  return (
    <div className="progress-bar-container">
      <span>{fileName}</span>
      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
      <span>{progress}%</span>

      {/* When upload completes */}
      {progress === 100 && (
        <div className="progress-complete">
          {description && (
            <p className="description-preview">
              <strong>AI Description:</strong> {description}
            </p>
          )}

          <div className="progress-actions">
            
              <button
                onClick={onFinalize}
                disabled={final}
                className="finalize-btn"
              >
              {finalizing ? "Finalizing..." : "Finalize & Save"}
            </button>
            
            {onDismiss && (
              <button onClick={onDismiss} className="dismiss-btn" disabled={final}>Dismiss</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProgressBar;
