import React from 'react'
import './ProgressBar.css'

const ProgressBar = ({ fileName, progress, onDismiss }) => {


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
      {progress === 100 && onDismiss !== undefined && <button onClick={onDismiss}>OK</button>}
    </div>
  )
}


export default ProgressBar
