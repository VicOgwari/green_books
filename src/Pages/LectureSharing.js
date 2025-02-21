import React, { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";

const LectureSharing = () => {
    const { title } = useParams(); // Get lecture title from URL
    const [docTitle, setDocTitle] = useState("Loading...");
    const [creatorName, setCreatorName] = useState("");
    const [pdfUrl, setPdfUrl] = useState(null);
    const [isRecording, setIsRecording] = useState(false);
    const [recordedChunks, setRecordedChunks] = useState([]);
    const [includeCamera, setIncludeCamera] = useState(true);
    const [cameraStream, setCameraStream] = useState(null);
    const [videoReady, setVideoReady] = useState(false);
    const [participants, setParticipants] = useState([]);
    const [messages, setMessages] = useState([]);
    const [inviteLink, setInviteLink] = useState("");
    const [newMessage, setNewMessage] = useState("");
    const mediaRecorderRef = useRef(null);
    const videoRef = useRef(null);
    const studioId = `lecture-${title}`;
    const userId = `guest-${Date.now()}`;
    const userName = "Guest"; // Can later allow user to input their name
    const TRIGGER = process.env.REACT_APP_TRIGGER;

    // ✅ Fetch lecture data from sessionStorage
    useEffect(() => {
        const lectureData = JSON.parse(sessionStorage.getItem("lectureData"));
        if (lectureData) {
            setDocTitle(lectureData.fileName);
            setCreatorName(lectureData.creatorName);

            // Convert Base64 to Blob
            if (lectureData.fileData) {
                const byteString = atob(lectureData.fileData.split(",")[1]);
                const mimeString = lectureData.fileType;
                const arrayBuffer = new Uint8Array(byteString.length);
                for (let i = 0; i < byteString.length; i++) {
                    arrayBuffer[i] = byteString.charCodeAt(i);
                }
                const file = new Blob([arrayBuffer], { type: mimeString });
                setPdfUrl(URL.createObjectURL(file));
            }
        }
    }, []);

    // ✅ Join and leave lecture
    useEffect(() => {
        const joinLecture = async () => {
            try {
                await fetch(`${TRIGGER}/api/lectures/join`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ lectureId: studioId, userId, userName }),
                });
            } catch (error) {
                console.error("Error joining lecture:", error);
            }
        };

        const leaveLecture = async () => {
            try {
                await fetch(`${TRIGGER}/api/lectures/leave`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ lectureId: studioId, userId }),
                });
            } catch (error) {
                console.error("Error leaving lecture:", error);
            }
        };

        joinLecture();
        return leaveLecture;
    }, [studioId, userId]);


    useEffect(() => {
        const fetchParticipants = async () => {
            try {
                const response = await fetch(`${TRIGGER}/api/lectures/${studioId}/participants`);
                const data = await response.json();
                setParticipants(data.participants || []);
            } catch (error) {
                console.error("Error fetching participants:", error);
            }
        };
    
        fetchParticipants();
        const interval = setInterval(fetchParticipants, 60000); // Fetch every minute
    
        return () => clearInterval(interval);
    }, [studioId]);
    
    useEffect(() => {
        const fetchMessages = async () => {
            try {
                const response = await fetch(`${TRIGGER}/api/lectures/${studioId}/messages`);
                const data = await response.json();
                setMessages(data || []);
            } catch (error) {
                console.error("Error fetching messages:", error);
            }
        };
    
        fetchMessages();
        const interval = setInterval(fetchMessages, 60000); 
    
        return () => clearInterval(interval);
    }, [studioId]);
    

    
    const generateInviteLink = () => {
    const baseUrl = window.location.origin;
    const link = `${baseUrl}/join-lecture/${studioId}`;
    setInviteLink(link);
    };

    const copyToClipboard = () => {
    navigator.clipboard.writeText(inviteLink).then(() => {
        alert("Invite link copied to clipboard!");
    }).catch(err => console.error("Failed to copy:", err));
    };

    // ✅ Start screen + audio recording
    const handleStartRecording = async () => {
        try {
            const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
            const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });

            let combinedStream = new MediaStream([...screenStream.getTracks(), ...audioStream.getTracks()]);

            if (includeCamera) {
                const camStream = await navigator.mediaDevices.getUserMedia({ video: true });
                setCameraStream(camStream);
                if (videoRef.current) videoRef.current.srcObject = camStream;

                combinedStream = new MediaStream([
                    ...screenStream.getTracks(),
                    ...camStream.getTracks(),
                    ...audioStream.getTracks(),
                ]);
            }

            setRecordedChunks([]);
            const mediaRecorder = new MediaRecorder(combinedStream, { mimeType: "video/webm" });

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    setRecordedChunks((prev) => [...prev, event.data]);
                }
            };

            mediaRecorder.onstop = () => setVideoReady(true);
            mediaRecorder.start();
            setIsRecording(true);
            mediaRecorderRef.current = mediaRecorder;
        } catch (err) {
            console.error("Error capturing media:", err);
        }
    };

    // ✅ Stop recording
    const handleStopRecording = () => {
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (cameraStream) {
                cameraStream.getTracks().forEach((track) => track.stop());
                setCameraStream(null);
            }
        }
    };

    // ✅ Send chat message
    const handleSendMessage = async () => {
        if (!newMessage.trim()) return;
        try {
            await fetch(`${process.env.REACT_APP_TRIGGER}/api/lectures/${studioId}/messages`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId, userName, message: newMessage }),
            });
            setNewMessage("");
        } catch (error) {
            console.error("Error sending message:", error);
        }
    };

    return (
        <div style={styles.container}>

            {/* Right: PDF Viewer */}
            
            <div style={styles.rightSection}>
                {pdfUrl && <iframe src={pdfUrl} style={styles.pdfViewer} title="Document Viewer" />}
            </div>

            {/* Left: Participants, Camera, Chat, Controls */}
            <div style={styles.leftSection}>
                <div style={styles.controlPanel}>
                    {/* Camera Preview with Toggle */}
                    {includeCamera && (
                        <div style={styles.cameraPreview}>
                            <h3 style={styles.creatorHeader}>
                                {creatorName || "Camera Preview"}
                            </h3>
                            <video ref={videoRef} autoPlay style={styles.cameraVideo}></video>
                            
                        </div>
                        
                    )}

                    {/* Start/Stop Recording */}
                    <div style={styles.buttons}>
                        {!isRecording ? (
                            <button onClick={handleStartRecording} style={buttonStyles.primary}>
                                🎬 Start Recording
                            </button>
                        ) : (
                            <button onClick={handleStopRecording} style={buttonStyles.secondary}>
                                ⏹ Stop Recording
                            </button>
                        )}
                    </div>

                    {isRecording && <p style={styles.recordingCue}>🔴 Recording in Progress...</p>}

                    <div>
                    <label style={styles.cameraToggle}>
                        <input 
                            type="checkbox" 
                            checked={includeCamera} 
                            onChange={() => setIncludeCamera(prev => !prev)} 
                        /> Include camera
                    </label>
                    </div>
                    {/* Invite Participants (Smaller Input) */}
                    <div style={styles.inviteContainer}>
                        <h3>📢 Invite participants</h3>
                        {!inviteLink ? (
                            <button onClick={generateInviteLink} style={styles.smallButton}>
                                Generate Link
                            </button>
                        ) : (
                            <div style={styles.linkContainer}>
                                <input type="text" value={inviteLink} readOnly style={styles.smallInput} />
                                <button onClick={copyToClipboard} style={styles.smallButton}>📋</button>
                            </div>
                        )}
                    </div>

                    {/* Participants */}
                    <h3>👥 Participants</h3>
                    <ul style={styles.participantList}>
                        {participants.map((user, index) => <li key={index}>{user}</li>)}
                    </ul>

                    {/* Chat Section */}
                    <h3>💬 Chat</h3>
                    <div style={styles.chatBox}>
                        {messages.map((msg, index) => (
                            <p key={index}><strong>{msg.userName}:</strong> {msg.message}</p>
                        ))}
                    </div>
                    <div style={styles.chatInputContainer}>
                        <input 
                            type="text" 
                            value={newMessage} 
                            onChange={(e) => setNewMessage(e.target.value)} 
                            placeholder="Type a message..." 
                            style={styles.chatInput} 
                        />
                        <button onClick={handleSendMessage} style={styles.chatButton}>Send</button>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default LectureSharing;


const styles = {
    container: { display: "flex", height: "100vh", backgroundColor: "#1e1e2f" },
    leftSection: { flex: "0 0 300px", padding: "20px", borderRight: "2px solid #3a3a5c", overflowY: "auto" },
    controlPanel: { marginBottom: "20px", fontSize: "1.1em" },
    chatContainer: { backgroundColor: "#2a2a40", padding: "10px", borderRadius: "5px", width: "100%", maxWidth: "400px" },
    chatInput: { width: "80%", padding: "5px", marginRight: "5px" },
    chatButton: { backgroundColor: "#42ba96", color: "#fff", padding: "5px 10px", borderRadius: "5px" },
    rightSection: { flex: "1", padding: "20px", overflowY: "auto" },
    pdfViewer: {
        width: '100%',
        height: 'calc(100vh - 80px)', // Adjust for title height and padding
        border: 'none',
        borderRadius: '8px', // Rounded corners
        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.3)', // Shadow for depth
      },
    inviteContainer: {
        backgroundColor: "#28283a",
        padding: "15px",
        width: "300px",
        borderRadius: "5px",
        marginBottom: "20px",
        textAlign: "center",
        color: "white",
      },
      button: {
        backgroundColor: "#42ba96",
        color: "#fff",
        padding: "10px 15px",
        border: "none",
        borderRadius: "5px",
        cursor: "pointer",
        marginTop: "10px",
      },
      buttons: {
        marginTop: '20px',
        display: 'flex',
        justifyContent: 'space-between',
        gap: '10px', // Space between buttons
      },
      linkContainer: {
        display: "flex",
        alignItems: "center",
        gap: "10px",
        marginTop: "10px",
      },
      input: {
        flex: "1",
        padding: "10px",
        borderRadius: "5px",
        border: "1px solid #ddd",
        fontSize: "14px",
      },
      leftSection: {
        flex: "0 0 280px", 
        padding: "15px",
        backgroundColor: "#28283a",
        borderRight: "2px solid #3a3a5c",
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
    },
    controlPanel: {
        display: "flex",
        flexDirection: "column",
        gap: "10px",
    },
    creatorHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        color: "#b8b8d1",
        fontSize: "1.1em",
    },
    cameraToggle: {
        display: "flex",
        alignItems: "center",
        cursor: "pointer",
        fontSize: "1.2em",
    },
    cameraVideo: {
        width: "100%",
        borderRadius: "8px",
    },
    inviteContainer: {
        backgroundColor: "#3a3a5c",
        padding: "8px",
        borderRadius: "5px",
        textAlign: "center",
    },
    linkContainer: {
        display: "flex",
        alignItems: "center",
        gap: "5px",
    },
    smallInput: {
        flex: "1",
        padding: "4px",
        fontSize: "0.9em",
        borderRadius: "5px",
        border: "1px solid #555",
    },
    smallButton: {
        padding: "4px 6px",
        fontSize: "0.9em",
        cursor: "pointer",
        backgroundColor: "#42ba96",
        color: "#fff",
        borderRadius: "5px",
        border: "none",
    },
    participantList: {
        listStyle: "none",
        padding: "0",
        margin: "0",
        fontSize: "0.9em",
    },
    chatBox: {
        height: "120px",
        overflowY: "auto",
        backgroundColor: "#3a3a5c",
        padding: "5px",
        borderRadius: "5px",
    },
    chatInputContainer: {
        display: "flex",
        gap: "5px",
    },
    chatInput: {
        flex: "1",
        padding: "5px",
        fontSize: "0.9em",
        borderRadius: "5px",
        border: "1px solid #555",
    },
    chatButton: {
        padding: "5px 8px",
        fontSize: "0.9em",
        cursor: "pointer",
        backgroundColor: "#42ba96",
        color: "#fff",
        borderRadius: "5px",
        border: "none",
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
  
  