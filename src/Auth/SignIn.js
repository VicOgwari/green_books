import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { jwtDecode } from "jwt-decode";
import { useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import axios from 'axios';


const SignIn = ({closeModal}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [checkToken, setCheckToken] = useState(false);
  const [isSignUp, setIsSignUp] = useState(true); // Toggle between Sign Up and Login
  const navigate = useNavigate();


 

  const handleTwitter = () => {
    window.location.href = '/twitter/oauth2';
    }

    const handleGoogleLogin = async (credentialResponse) => {
      const decoded = jwtDecode(credentialResponse.credential);
      
      try {
        // Send the Google credential to the backend for verification and user session creation
  
        const response = await axios.post('http://localhost:5000/auth/google', {
          credential: credentialResponse.credential,
        });
  
  
        if (response.data.token) {
          // Store the JWT token in localStorage or as a cookie (for simplicity, using localStorage here)
          localStorage.setItem('token', response.data.token);
          localStorage.setItem('userName', decoded.name);
          window.location.reload();
  
        } else {
          console.error('Failed to sign in');
        }
      } catch (error) {
        console.error('Error during sign-in:', error);
      }
    };
  
   
  
    // Regular expression for email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  const handleSubmitSignUp = (e) => {
    e.preventDefault();
  
    if (!emailRegex.test(email)) {
      console.error("Invalid email format.");
      alert("Invalid email format.")
      return;
    }
  
    if (isSignUp && password !== confirmPassword) {
      console.error("Passwords do not match.");
      alert("Passwords do not match.");
      return;
    }
  
    const userData = { email, password, name: 'John Doe' };
    signUpUser(userData);
  };

  const signUpUser = async (userData) => {
    try {
      const response = await fetch('http://localhost:5000/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });
  
      const result = await response.json();
      if (response.ok) {
        setCheckToken(true);
        console.log(result.message);
        toast.success('Google login successful!');
        navigate('/home')
      } else {
        console.error(result.message);
        toast.error('Google login failed.');
      }
    } catch (error) {
      console.error('Error during sign-up:', error);
      toast.error('Something went wrong.');
    }
  };

  return (
    <div className="modal">
      <div className="modal-content">
        <div className="modal-header">
          <h2>{isSignUp ? 'Sign Up' : 'Log In'}</h2>
          <span className="close-modal-btn" onClick={closeModal}>&times;</span>
        </div>

        <div className="modal-body">
          <form onSubmit={handleSubmitSignUp}>
            <input type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)}/>
            <input type="password" placeholder="Password" required value={password} onChange={(e) => setPassword(e.target.value)}/>
            
            {isSignUp && (
              <input type="password" placeholder="Confirm Password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}/>
            )}
            
            {checkToken && (
                <a
                href="https://mail.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="token-text">
                Verification link sent to the email address provided above. Click here to open Gmail.
              </a>
            )}
            
            <button type="submit" className="submit-btn">
              {isSignUp ? 'Sign Up' : 'Log In'}
            </button>
          </form>
          <p onClick={() => setIsSignUp(!isSignUp)} className="toggle-form">
            {isSignUp ? 'Already have an account? Log In' : "Don't have an account? Sign Up"}
          </p>
        </div>

        <div style={{display: 'flex', flexDirection: 'column', 
          justifyContent: 'center', marginTop: '50px'}}>
        <GoogleLogin
              onSuccess={handleGoogleLogin} 
              onError={() => {console.log('Login Failed');}} 
          />

        <button
          onClick={handleTwitter}
          style={{
            backgroundColor: '#1DA1F2',  // Twitter's color
            color: 'white',
            marginTop: '10px',
            width: '250px',
            padding: '10px 20px',
            borderRadius: '4px',
            border: 'none',
            cursor: 'pointer',
          }}
        >
            Sign in with Twitter
        </button>
        </div>

        {/* <button onClick={() => {googleLogout()}}> Sign out </button> */}



      </div>
      <ToastContainer/>
    </div>
  );
};

export default SignIn;
