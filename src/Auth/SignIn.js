import { useState, useEffect } from "react";
import { getAuth, signInWithPopup, GoogleAuthProvider, TwitterAuthProvider } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import axios from "axios";

const SignIn = ({ closeModal }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const navigate = useNavigate();
  const TRIGGER = process.env.REACT_APP_TRIGGER;

  // ✅ Capture Twitter OAuth token from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (token) {
      localStorage.setItem("token", token);
      toast.success("Twitter login successful!");
      navigate("/home"); // Redirect to homepage
    }
  }, [navigate]);

  const handleGoogleLogin = async () => {
    const auth = getAuth();
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const idToken = await user.getIdToken();
      
      const response = await axios.post(`${TRIGGER}/auth/google`, {
        credential: idToken,
      });

      if (response.data.token) {
        localStorage.setItem("token", response.data.token);
        localStorage.setItem("userName", user.displayName);
        toast.success("Google login successful!");
        setTimeout(() => {
          window.location.reload();
        }, 3000);
      } else {
        console.error("Google Auth Error:", response.data.error); 
        toast.error("Google sign-in failed.");
      }
    } catch (error) {
      console.error("Error during Google sign-in:", error);
      toast.error("Something went wrong.");
    }
  };

  const handleTwitterLogin = async () => {
    const auth = getAuth();
    const provider = new TwitterAuthProvider();
    provider.addScope("email");
    
    try {
      // Sign in with Twitter via Firebase
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
  
      console.log("Twitter User:", user);
  
      // Get Firebase ID token
      const idToken = await user.getIdToken();
  
      // Send to backend for verification & user creation
      const response = await axios.get(`${TRIGGER}/auth/twitter/callback`, {
        params: { credential: idToken },
      });
  
      if (response.data.token) {
        localStorage.setItem("token", response.data.token);
        localStorage.setItem("userName", user.displayName);
        toast.success("Twitter login successful!");
        setTimeout(() => {
          window.location.reload();
        }, 3000);
      } else {
        toast.error("Twitter sign-in failed.");
      }
    } catch (error) {
      console.error("Twitter Auth Error:", error);
      toast.error("Something went wrong during Twitter sign-in.");
    }
  };
  

  return (
    <div style={styles.modal}>
      <div style={styles.modalContent}>
        <div style={styles.modalHeader}>
          <h2>{isSignUp ? "Sign Up" : "Sign In"}</h2>
          <span style={styles.closeButton} onClick={closeModal}>&times;</span>
        </div>

        {/* Sign-in with Google & Twitter (X) */}
        <div style={styles.authButtons}>
          <button onClick={handleGoogleLogin} style={styles.googleButton}>
            Sign in with Google
          </button>
          <button onClick={handleTwitterLogin} style={styles.twitterButton}>
            Sign in with X (Twitter)
          </button>
        </div>

        {/* Divider */}
        <div style={styles.divider}>
          <span>or</span>
        </div>

        {/* Manual Email/Password Login */}
        <div style={styles.formContainer}>
          <form>
            <input
              type="email"
              placeholder="Email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
            />
            <input
              type="password"
              placeholder="Password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
            />
            {isSignUp && (
              <input
                type="password"
                placeholder="Confirm Password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={styles.input}
              />
            )}

            <button type="submit" style={styles.submitButton}>
              {isSignUp ? "Sign Up" : "Log In"}
            </button>
          </form>

          {/* Toggle between Sign Up & Sign In */}
          <p onClick={() => setIsSignUp(!isSignUp)} style={styles.toggleForm}>
            {isSignUp
              ? "Already have an account? Sign In"
              : "Don't have an account? Sign Up"}
          </p>
        </div>
      </div>
      <ToastContainer />
    </div>
  );
};

const styles = {
  modal: {
    position: "fixed",
    top: "0",
    left: "0",
    width: "100vw",
    height: "100vh",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: "1000",
  },
  modalContent: {
    backgroundColor: "#1e1e2f",
    padding: "30px",
    borderRadius: "8px",
    width: "90%",
    maxWidth: "400px",
    boxShadow: "0 4px 10px rgba(0, 0, 0, 0.3)",
    textAlign: "center",
    color: "#fff",
  },
  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
  },
  closeButton: {
    cursor: "pointer",
    fontSize: "24px",
    color: "#ff5c5c",
  },
  authButtons: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    gap: "15px",
  },
  googleButton: {
    backgroundColor: "#4285F4",
    color: "white",
    padding: "10px",
    borderRadius: "4px",
    border: "none",
    cursor: "pointer",
    fontSize: "16px",
  },
  twitterButton: {
    backgroundColor: "#1DA1F2",
    color: "white",
    padding: "10px",
    borderRadius: "4px",
    border: "none",
    cursor: "pointer",
    fontSize: "16px",
  },
  divider: {
    display: "flex",
    alignItems: "center",
    margin: "20px 0",
    fontSize: "14px",
    color: "#ccc",
  },
  formContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  input: {
    padding: "10px",
    borderRadius: "4px",
    border: "1px solid #ddd",
    fontSize: "16px",
    width: "100%",
  },
  submitButton: {
    backgroundColor: "#42ba96",
    color: "#fff",
    padding: "10px",
    borderRadius: "4px",
    border: "none",
    cursor: "pointer",
    fontSize: "16px",
    marginTop: "10px",
  },
  toggleForm: {
    cursor: "pointer",
    color: "#42ba96",
    fontSize: "14px",
    marginTop: "10px",
  },
};

export default SignIn;
