
import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import './LectureRecorder.css';

const LectureRecorder = () => {
  const { state } = useLocation();
  const [docTitle, setDocTitle] = useState('Something went wrong...');
  const [creatorName, setCreatorName] = useState('');
  const [lectureTitle, setLectureTitle] = useState('');

  
  const [isRecording, setIsRecording] = useState(false);
  const [recordedChunks, setRecordedChunks] = useState([]);
  const [includeCamera, setIncludeCamera] = useState(true);
  const [cameraStream, setCameraStream] = useState(null);
  const [videoReady, setVideoReady] = useState(false);
  const mediaRecorderRef = useRef(null);
  const videoRef = useRef(null);
  const [pdfUrl, setPdfUrl] = useState(null);

  useEffect(() => {
    // Retrieve lecture data from sessionStorage
    const lectureData = JSON.parse(sessionStorage.getItem('lectureData'));

    if (lectureData) {
        setLectureTitle(lectureData.title);
        setDocTitle(lectureData.fileName);
        setCreatorName(lectureData.creatorName);
        
        if (lectureData.fileData) {
            console.log("File URL:", lectureData.fileData);
            setPdfUrl(lectureData.fileData);  
        }
    }
}, []);


  const handleStartRecording = async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });

      const audioStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      let combinedStream = new MediaStream([
        ...screenStream.getTracks(),
        ...audioStream.getTracks(),
      ]);

      if (includeCamera) {
        const cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
        setCameraStream(cameraStream);
        if (videoRef.current) {
          videoRef.current.srcObject = cameraStream;
        }

        combinedStream = new MediaStream([
          ...screenStream.getTracks(),
          ...cameraStream.getTracks(),
          ...audioStream.getTracks(),
        ]);
      }

      if (includeCamera && videoRef.current?.requestPictureInPicture) {
        setTimeout(() => {
          videoRef.current.requestPictureInPicture().catch(() => {});
        }, 1000);
      }

      setRecordedChunks([]);

      const mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType: 'video/webm',
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          setRecordedChunks((prev) => [...prev, event.data]);
        }
      };

      mediaRecorder.onstop = () => {
        setVideoReady(true);
      };

      mediaRecorder.start();
      setIsRecording(true);
      mediaRecorderRef.current = mediaRecorder;
      setVideoReady(false);

    } catch (err) {
      console.error('Error capturing media:', err);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);

      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        setCameraStream(null);
      }
    }
  };

  const handlePictureInPicture = async (videoElement) => {
    if (!videoElement) return;

    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (videoElement.requestPictureInPicture) {
        await videoElement.requestPictureInPicture();
      } else {
        alert("Picture-in-Picture not supported in this browser.");
      }
    } catch (err) {
      console.error("Error with Picture-in-Picture:", err);
    }
  };


  const handleCameraToggle = () => {
    setIncludeCamera((prevState) => !prevState);
  };

  const handleDownloadVideo = () => {
    if (recordedChunks.length > 0) {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "lecture-recording.webm";
  
      // Simulate click and ensure cleanup
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
  
      setTimeout(() => {
        setRecordedChunks([]);
        setVideoReady(false); // Ensure button disappears only after download is successful
      }, 2000);
    } else {
      alert("No recorded video found. Please try recording again.");
    }
  };
  
  const handleUploadLecture = () => {
    alert("Lecture upload feature coming soon!");
  };
  

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  return (
    <div className="container">
      <div className="right-section">
        {/* PDF viewer component or other document rendering logic */}
        {pdfUrl && (
          <iframe
            src={pdfUrl}
            className="pdf-viewer"
            title="Document Viewer"
          />
        )}
      </div>
      
      <div className="left-section">
        <div className="control-panel">
          
          {includeCamera && (
            <div className="camera-preview">
              <h3 className="creator-header">
                {creatorName ? creatorName : "Camera Preview"}
              </h3>
              <video ref={videoRef} autoPlay className="camera-video"></video>
            </div>
          )}

          {/* Camera Toggle */}
          <label className="camera-toggle">
            <input type="checkbox" checked={includeCamera} onChange={handleCameraToggle} />
            Include Camera
          </label>

          <button
            className="pip-button"
            onClick={() => handlePictureInPicture(videoRef.current)}
            disabled={!videoRef.current}
          >
            📺 Pop Out Camera
          </button>


          {/* Start/Stop Recording Buttons */}
           {!isRecording ? (
              <button
                onClick={handleStartRecording}
                className="pip-button"
              >
                🎬 Start Recording
              </button>
            ) : (
              <button
                onClick={handleStopRecording}
                className="secondary-button"
              >
                ⏹ Stop Recording
              </button>
            )}

          {/* Recording Status Indicator */}
          {isRecording && <p className="recording-cue">🔴 Recording in Progress...</p>}

          {/* Download & Upload Buttons */}
          {videoReady && (
            <div className="buttons">
              <button
                onClick={handleDownloadVideo}
                className="download-button"
              >
                ⬇ Get Recorded Video
              </button>

              <button
                onClick={handleUploadLecture}
                className="upload-button"
              >
                🚀 Upload Lecture
              </button>
            </div>
          )}

          {/* Lecture Information */}
          <h2 className="document-title">📜 {docTitle}</h2>
          <h2 className="lecture-title">🎤 {lectureTitle}</h2>
        </div>
      </div>

    </div>
);

  
};


export default LectureRecorder;
