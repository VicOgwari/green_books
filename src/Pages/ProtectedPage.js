import React from 'react'
import { useSession } from 'next-auth/react';

const ProtectedPage = () => {
  const { data: session, status } = useSession();

  if (status === 'loading') {
    return <p>Loading...</p>;
  }

  if (!session) {
    // Redirect to sign-in page or show an error message
    return <p>You must be signed in to view this page.</p>;
  }

  return <p>Welcome, {session.user.email}!</p>;
};


export default ProtectedPage
