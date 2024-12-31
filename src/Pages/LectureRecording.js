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
      const blob = new Blob(recordedChunks, {
        type: 'video/webm',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lecture-recording.webm';
      a.click();
      URL.revokeObjectURL(url);
      setRecordedChunks([]);
      setVideoReady(false);
    }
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
              <h3 style={{ textAlign: 'center', color: '#b8b8d1' }}>{creatorName ? creatorName : 'Camera Preview'}</h3>
              <video ref={videoRef} autoPlay style={styles.cameraVideo}></video>
            </div>
          )}
          <label style={{ display: 'flex', alignItems: 'center', backgroundColor: 'wheat' }}>
            <input
              type="checkbox"
              checked={includeCamera}
              onChange={handleCameraToggle}
              style={{ marginRight: '10px', marginTop: '15px' }}
            />
            Include Camera
          </label>
          <div style={styles.buttons}>
            {!isRecording ? (
              <button 
                onClick={handleStartRecording} 
                style={{ ...buttonStyles.base, ...buttonStyles.primary }} 
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = buttonStyles.hover.backgroundColor}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = buttonStyles.primary.backgroundColor}
              >
                Start Recording
              </button>
            ) : (
              <button 
                onClick={handleStopRecording} 
                style={{ ...buttonStyles.base, ...buttonStyles.secondary }} 
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = buttonStyles.hover.backgroundColor}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = buttonStyles.secondary.backgroundColor}
              >
                Stop Recording
              </button>
            )}
          </div>
          {isRecording && <p style={styles.recordingCue}>Recording in Progress...</p>}
          {videoReady && (
            <button 
              onClick={handleDownloadVideo} 
              style={{ ...buttonStyles.base, ...buttonStyles.primary }} 
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = buttonStyles.hover.backgroundColor}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = buttonStyles.primary.backgroundColor}
            >
              Get Recorded Video
            </button>
          )}
          <h2 style={styles.documentTitle}>{'Document Title:'}</h2>
          <h2 style={styles.title}>{docTitle}</h2>

          <h2 style={styles.documentTitle}>{'Lecture Title:'}</h2>
          <h2 style={styles.title}>{lectureTitle}</h2>

        </div>
      </div>
    </div>
  );
  
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    height: '100vh',
  },
  rightSection: {
    flex: 1,
    minWidth: '300px',
    height: '100%',
    overflow: 'auto',
  },
  leftSection: {
    flex: 1,
    minWidth: '300px',
    height: '100%',
    overflow: 'auto',
  },
  pdfViewer: {
    width: '100%',
    height: '100%',
    border: 'none',
  },
  controlPanel: {
    padding: '10px',
  },
  cameraPreview: {
    width: '100%',
    height: 'auto',
  },
  // Add media queries for responsiveness
  '@media (max-width: 768px)': {
    container: {
      flexDirection: 'column',
    },
    rightSection: {
      height: '50vh',
    },
    leftSection: {
      height: '50vh',
    },
  },
};

const buttonStyles = {
  base: {
    padding: '10px 20px',
    borderRadius: '5px',
    border: 'none',
    cursor: 'pointer',
    transition: 'background-color 0.3s, transform 0.2s',
  },
  primary: {
    backgroundColor: '#5a5a89',
    color: '#fff',
  },
  secondary: {
    backgroundColor: '#4a4a6d',
    color: '#fff',
  },
  hover: {
    backgroundColor: '#6a6a99',
    transform: 'scale(1.05)', // Slight scale up on hover
  },
};

export default LectureRecorder;
