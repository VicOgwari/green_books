
import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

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
    setLectureTitle(lectureData.title);
    setDocTitle(lectureData.fileName);
    setCreatorName(lectureData.creatorName);
    
    let file;
    if (lectureData && lectureData.fileData) {
      const byteString = atob(lectureData.fileData.split(',')[1]); // Decode Base64
      const mimeString = lectureData.fileType;
      const arrayBuffer = new Uint8Array(byteString.length);
      
      for (let i = 0; i < byteString.length; i++) {
        arrayBuffer[i] = byteString.charCodeAt(i);
      }
      
      file = new Blob([arrayBuffer], { type: mimeString });  // Recreate Blob
    }

    if (file) {
      console.log("File:", file);
      const objectUrl = URL.createObjectURL(file);
      setPdfUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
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
    <div style={styles.container}>
      <div style={styles.rightSection}>
        {/* PDF viewer component or other document rendering logic */}
        {pdfUrl && (
          <iframe
            src={pdfUrl}
            style={styles.pdfViewer}
            title="Document Viewer" // Adding a title for accessibility
          />
        )}
      </div>
      
      <div style={styles.leftSection}>
        <div style={styles.controlPanel}>
          
          {includeCamera && (
            <div style={styles.cameraPreview}>
              <h3 style={{ textAlign: "center", color: "#b8b8d1" }}>
                {creatorName ? creatorName : "Camera Preview"}
              </h3>
              <video ref={videoRef} autoPlay style={styles.cameraVideo}></video>
            </div>
          )}

          {/* Camera Toggle */}
          <label style={styles.cameraToggle}>
            <input type="checkbox" checked={includeCamera} onChange={handleCameraToggle} />
            Include Camera
          </label>

          {/* Start/Stop Recording Buttons */}
          <div style={styles.buttons}>
            {!isRecording ? (
              <button
                onClick={handleStartRecording}
                style={{ ...buttonStyles.base, ...buttonStyles.primary }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = buttonStyles.hover.backgroundColor)}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = buttonStyles.primary.backgroundColor)}
              >
                🎬 Start Recording
              </button>
            ) : (
              <button
                onClick={handleStopRecording}
                style={{ ...buttonStyles.base, ...buttonStyles.secondary }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = buttonStyles.hover.backgroundColor)}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = buttonStyles.secondary.backgroundColor)}
              >
                ⏹ Stop Recording
              </button>
            )}
          </div>

          {/* Recording Status Indicator */}
          {isRecording && <p style={styles.recordingCue}>🔴 Recording in Progress...</p>}

          {/* Download & Upload Buttons */}
          {videoReady && (
            <div style={styles.buttons}>
              <button
                onClick={handleDownloadVideo}
                style={{ ...buttonStyles.base, ...buttonStyles.download }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = buttonStyles.hover.backgroundColor)}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = buttonStyles.download.backgroundColor)}
              >
                ⬇ Get Recorded Video
              </button>

              <button
                onClick={handleUploadLecture}
                style={{ ...buttonStyles.base, ...buttonStyles.upload }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = buttonStyles.hover.backgroundColor)}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = buttonStyles.upload.backgroundColor)}
              >
                🚀 Upload Lecture
              </button>
            </div>
          )}

          {/* Lecture Information */}
          <h2 style={styles.documentTitle}>📜 {docTitle}</h2>
          <h2 style={styles.lectureTitle}>🎤 {lectureTitle}</h2>
        </div>
      </div>

    </div>
  );
  
};

const styles = {
  container: {
    display: 'flex',
    height: '100vh',
    backgroundColor: '#1e1e2f', // Background color for a modern look
  },
  leftSection: {
    flex: '0 0 300px',
    padding: '20px',
    borderRight: '2px solid #3a3a5c', // Slightly darker for better contrast
    boxSizing: 'border-box',
    overflowY: 'auto',
    backgroundColor: '#28283a', // Background color for left section
    borderRadius: '8px 0 0 8px', // Rounded left side
    boxShadow: '2px 0 5px rgba(0, 0, 0, 0.5)', // Subtle shadow for depth
  },
  controlPanel: {
    marginBottom: '20px',
    fontSize: '1.1em', // Slightly larger for readability
  },
  cameraPreview: {
    marginTop: '20px',
    borderRadius: '8px', // Rounded corners for video preview
    overflow: 'hidden', // Prevent overflow
  },
  cameraVideo: {
    width: '100%',
    height: 'auto',
    borderRadius: '8px', // Rounded corners for video
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.3)', // Shadow for depth
  },
  buttons: {
    marginTop: '20px',
    display: 'flex',
    justifyContent: 'space-between',
    gap: '10px', // Space between buttons
  },
  recordingCue: {
    color: '#ff5757', // Bright red for visibility
    marginTop: '10px',
    fontWeight: 'bold',
    textAlign: 'center', // Center align
  },
  rightSection: {
    flex: '1',
    padding: '20px',
    overflowY: 'auto',
    backgroundColor: '#1b1b2e', // Background for right section
    borderRadius: '0 8px 8px 0', // Rounded right side
    boxShadow: '-2px 0 5px rgba(0, 0, 0, 0.5)', // Shadow for depth
  },
  documentTitle: {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    fontSize: '1.2em', // Slightly larger for emphasis
    color: '#e0e0ff', // Light color for contrast
    marginBottom: '10px', // Spacing below title
  },
  pdfViewer: {
    width: '100%',
    height: 'calc(100vh - 80px)', // Adjust for title height and padding
    border: 'none',
    borderRadius: '8px', // Rounded corners
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.3)', // Shadow for depth
  },
  title: {
    display: '-webkit-box', // Use flexbox layout
    WebkitBoxOrient: 'vertical', // Set the orientation to vertical
    overflow: 'hidden', // Hide overflow
    WebkitLineClamp: 2, // Limit to 2 lines
    textOverflow: 'ellipsis', // Show ellipsis for overflowing text
    fontSize: '0.9em', 
    color: '#e0e0ff', 
    marginBottom: '10px', 
  },
  
};


const buttonStyles = {
  base: {
    padding: "10px 20px",
    fontSize: "16px",
    borderRadius: "5px",
    border: "none",
    cursor: "pointer",
    transition: "background-color 0.3s, transform 0.2s",
  },
  primary: {
    backgroundColor: "#42ba96",
    color: "#fff",
  },
  secondary: {
    backgroundColor: "#ff4d4d",
    color: "#fff",
  },
  download: {
    backgroundColor: "#2575fc",
    color: "#fff",
  },
  upload: {
    backgroundColor: "#ff9800",
    color: "#fff",
  },
  hover: {
    backgroundColor: "#6a6a99",
    transform: "scale(1.05)",
  },
};

export default LectureRecorder;
