import { useState } from 'react';


const SignUp = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await res.json();

    if (data.success) {
      // Handle success, redirect to sign-in page, etc.
    } else {
      // Handle error, show error message
      setError(data.message);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <label>Email</label>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      
      <label>Password</label>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {error && <p>{error}</p>}

      <button type="submit">Sign Up</button>

      <h1>Other methods</h1>
      <button
        style={{
          backgroundColor: '#4285F4',  // Google's color
          color: 'white',
          padding: '10px 20px',
          borderRadius: '4px',
          border: 'none',
          cursor: 'pointer',
          marginBottom: '10px',
        }}
      >
        Sign in with Google
      </button>
      <button
        style={{
          backgroundColor: '#1DA1F2',  // Twitter's color
          color: 'white',
          padding: '10px 20px',
          borderRadius: '4px',
          border: 'none',
          cursor: 'pointer',
        }}
      >
        Sign in with Twitter
      </button>

    </form>
  );
}

export default SignUp