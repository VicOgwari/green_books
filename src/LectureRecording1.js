import React, { useState, useRef, useEffect } from 'react';

const LectureRecording = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedChunks, setRecordedChunks] = useState([]);
  const [includeCamera, setIncludeCamera] = useState(false); // Toggle for camera
  const [cameraStream, setCameraStream] = useState(null); // Store camera stream for preview
  const [videoReady, setVideoReady] = useState(false); // To manage when the video is ready for download
  const mediaRecorderRef = useRef(null);
  const videoRef = useRef(null); // Reference for the video element

  // Function to start the recording
  const handleStartRecording = async () => {
    try {
      // Request screen capture without system audio
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false, // Disable system audio
      });

      // Request microphone audio with additional constraints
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
        // Request camera video if camera is selected
        const cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });

        // Show camera preview in the video element
        setCameraStream(cameraStream);
        if (videoRef.current) {
          videoRef.current.srcObject = cameraStream;
        }

        // Combine screen, camera, and microphone streams
        combinedStream = new MediaStream([
          ...screenStream.getTracks(),
          ...cameraStream.getTracks(),
          ...audioStream.getTracks(),
        ]);
      }

      // Clear previously recorded chunks
      setRecordedChunks([]);

      // Set up the media recorder for the combined stream
      const mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType: 'video/webm',
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          setRecordedChunks((prev) => [...prev, event.data]);
        }
      };

      mediaRecorder.onstop = () => {
        setVideoReady(true); // Enable the "Get Recorded Video" button when recording stops
      };

      mediaRecorder.start();
      setIsRecording(true);
      mediaRecorderRef.current = mediaRecorder;
      setVideoReady(false); // Disable the download button on new recording start

    } catch (err) {
      console.error('Error capturing media:', err);
    }
  };

  // Function to stop the recording
  const handleStopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);

      // Stop the camera stream if it was used
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        setCameraStream(null);
      }
    }
  };

  // Function to handle the camera toggle
  const handleCameraToggle = () => {
    setIncludeCamera((prevState) => !prevState);
  };

  // Function to download the recorded video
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
      setRecordedChunks([]); // Clear chunks after download
      setVideoReady(false); // Disable download button after download
    }
  };

  useEffect(() => {
    // Stop the camera stream when unmounting or toggling off the camera
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  return (
    <div>
      <h2>Lecture Recording</h2>

      <div>
        <label>
          <input
            type="checkbox"
            checked={includeCamera}
            onChange={handleCameraToggle}
          />
          Include Camera
        </label>
      </div>

      {/* Display the camera preview only if the camera is toggled on */}
      {includeCamera && (
        <div>
          <h3>Camera Preview</h3>
          <video ref={videoRef} autoPlay style={{ width: '300px', height: '200px', border: '1px solid black' }}></video>
        </div>
      )}

      <div>
        {!isRecording ? (
          <button onClick={handleStartRecording}>Start Recording</button>
        ) : (
          <button onClick={handleStopRecording}>Stop Recording</button>
        )}
      </div>

      {isRecording && <p style={{ color: 'red' }}>Recording in Progress...</p>}

      {/* Button to download the recorded video */}
      <div>
        {videoReady && (
          <button onClick={handleDownloadVideo}>Get Recorded Video</button>
        )}
      </div>
    </div>
  );
};

export default LectureRecording;
