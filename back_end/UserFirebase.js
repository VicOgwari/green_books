const { getFirestore } = require('firebase-admin/firestore');
const db = getFirestore();
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const cors = require('cors');
const nodemailer = require('nodemailer');
const { OAuth2Client } = require('google-auth-library');
const cookieParser = require('cookie-parser');
const authenticateUser = require('../src/Middleware/authenticateUser');
const { initializeApp, applicationDefault } = require('firebase-admin/app');

initializeApp({
  credential: applicationDefault(), // Or use service account key
  storageBucket: 'green-books-21d43.appspot.com' // Replace with your storage bucket URL
});

const app = express();
app.use(express.json());
app.use(cookieParser());

// Or enable CORS for all origins (development only, not recommended for production)
app.use(cors());
const JWT_SECRET = process.env.JWT_SECRET;
const EMAIL_VERIFICATION_SECRET = process.env.EMAIL_VERIFICATION_SECRET;

// Transporter for sending verification emails
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'your-email@gmail.com',
    pass: 'your-email-password',
  },
});


app.post('/auth/signup', async (req, res) => {
  const { email, password, name } = req.body;

  try {
    // Check if user already exists
    const userSnapshot = await db.collection('users').where('email', '==', email).get();
    if (!userSnapshot.empty) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash the password (assuming bcrypt is already imported)
    const passwordHash = await bcrypt.hash(password, 10);

    // Create the user in Firestore
    const newUser = {
      name,
      email,
      passwordHash,
      isVerified: false,
      picture: '',
      bio: 'No bio available',
      location: 'Not available',
      documentsContributed: 0,
      badges: 0,
      followers: [],
      following: [],
      recentActivity: [],
      contributions: []
    };
    const userRef = await db.collection('users').add(newUser);

    // Generate email verification token
    const emailToken = jwt.sign(
      { userId: userRef.id, email },
      EMAIL_VERIFICATION_SECRET,
      { expiresIn: '1h' }
    );

    // Send verification email
    const verificationUrl = `http://green-books.com/verify-email/${emailToken}`;
    const mailOptions = {
      from: 'ovogwari@gmail.com',
      to: email,
      subject: 'Verify your email',
      text: `Click this link to verify your email: ${verificationUrl}`,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        return res.status(500).json({ message: 'Error sending email', error });
      }
      res.status(201).json({ message: 'Sign-up successful. Check your email to verify your account.' });
    });
  } catch (error) {
    res.status(500).json({ message: 'Error during sign-up', error });
  }
});

app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // Query Firestore for the user by email
    const userSnapshot = await db.collection('users').where('email', '==', email).get();

    if (userSnapshot.empty) {
      return res.status(400).json({ message: 'User not found or incorrect login method' });
    }

    // Retrieve the user data
    const user = userSnapshot.docs[0].data();
    const userId = userSnapshot.docs[0].id;

    // Check if password hash exists and if the password matches
    if (!user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Generate a JWT token
    const token = jwt.sign({ userId }, JWT_SECRET);
    res.json({ token });
  } catch (error) {
    res.status(500).json({ message: 'Error logging in', error });
  }
});

app.post('/api/users/:id/follow', authenticateUser, async (req, res) => {
  const userIdToFollow = req.params.id;
  const currentUserId = req.user.userId;

  try {
    const currentUserRef = db.collection('users').doc(currentUserId);
    const userToFollowRef = db.collection('users').doc(userIdToFollow);

    // Perform a transaction to atomically update both users' follow data
    await db.runTransaction(async (transaction) => {
      const currentUserDoc = await transaction.get(currentUserRef);
      const userToFollowDoc = await transaction.get(userToFollowRef);

      if (!currentUserDoc.exists || !userToFollowDoc.exists) {
        throw new Error('User not found');
      }

      const currentUserData = currentUserDoc.data();
      const userToFollowData = userToFollowDoc.data();

      if (!userToFollowData.followers.includes(currentUserId)) {
        transaction.update(userToFollowRef, {
          followers: [...userToFollowData.followers, currentUserId],
        });
      }

      if (!currentUserData.following.includes(userIdToFollow)) {
        transaction.update(currentUserRef, {
          following: [...currentUserData.following, userIdToFollow],
        });
      }
    });

    res.status(200).send('Follow request sent.');
  } catch (error) {
    res.status(500).json({ message: 'Error following user', error });
  }
});

app.post('/api/users/:id/unfollow', authenticateUser, async (req, res) => {
  const currentUserId = req.user.userId;
  const targetUserId = req.params.id;

  try {
    const currentUserRef = db.collection('users').doc(currentUserId);
    const targetUserRef = db.collection('users').doc(targetUserId);

    // Perform a transaction to atomically update both users' follow data
    await db.runTransaction(async (transaction) => {
      const currentUserDoc = await transaction.get(currentUserRef);
      const targetUserDoc = await transaction.get(targetUserRef);

      if (!currentUserDoc.exists || !targetUserDoc.exists) {
        throw new Error('User not found');
      }

      const currentUserData = currentUserDoc.data();
      const targetUserData = targetUserDoc.data();

      // Ensure the current user is following the target user before unfollowing
      if (!currentUserData.following.includes(targetUserId)) {
        throw new Error('You are not following this user');
      }

      // Remove from following and followers arrays
      transaction.update(currentUserRef, {
        following: currentUserData.following.filter(id => id !== targetUserId),
      });

      transaction.update(targetUserRef, {
        followers: targetUserData.followers.filter(id => id !== currentUserId),
      });
    });

    res.json({ message: 'User unfollowed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error unfollowing user', error });
  }
});

app.get('/api/users/:id', async (req, res) => {
  const userId = req.params.id;

  try {
    const userDoc = await db.collection('users').doc(userId).get();

    if (!userDoc.exists) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = userDoc.data();
    delete user.passwordHash; // Ensure password is not included

    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.get('/api/user/:userId/contributions', async (req, res) => {
  const { userId } = req.params;

  try {
    const documentSnapshot = await db.collection('documents').where('authorId', '==', userId).get();
    const documents = documentSnapshot.docs.map(doc => doc.data());

    const videoSnapshot = await db.collection('videos').where('authorId', '==', userId).get();
    const videos = videoSnapshot.docs.map(doc => doc.data());

    const blogPostSnapshot = await db.collection('blogPosts').where('authorId', '==', userId).get();
    const blogPosts = blogPostSnapshot.docs.map(doc => doc.data());

    res.status(200).json({ documents, videos, blogPosts });
  } catch (error) {
    console.error('Error fetching contributions:', error);
    res.status(500).send('Error fetching contributions.');
  }
});

app.post('/api/documents/:documentId/comments', authenticateUser, async (req, res) => {
  const { documentId } = req.params;
  const { text } = req.body;
  const userId = req.user.userId; // Assumes user ID is attached by `authenticateUser`

  try {
    const commentRef = db.collection('documents').doc(documentId).collection('comments').doc();

    const newComment = {
      text,
      author: userId,
      replies: [],
      createdAt: new Date(),
    };

    await commentRef.set(newComment);

    res.status(201).json({ message: 'Comment added', newComment });
  } catch (error) {
    res.status(500).json({ message: 'Error adding comment', error });
  }
});

app.post('/api/documents/:documentId/comments/:commentId/reply', authenticateUser, async (req, res) => {
  const { documentId, commentId } = req.params;
  const { text } = req.body;
  const userId = req.user.userId;

  try {
    const commentRef = db.collection('documents').doc(documentId).collection('comments').doc(commentId);

    await db.runTransaction(async (transaction) => {
      const commentDoc = await transaction.get(commentRef);
      if (!commentDoc.exists) throw new Error('Comment not found');

      const commentData = commentDoc.data();
      const newReply = {
        text,
        author: userId,
        createdAt: new Date(),
      };

      const updatedReplies = [...commentData.replies, newReply];
      transaction.update(commentRef, { replies: updatedReplies });
    });

    res.status(201).json({ message: 'Reply added' });
  } catch (error) {
    res.status(500).json({ message: 'Error adding reply', error });
  }
});

app.post('/api/documents/:id/support', authenticateUser, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    const documentRef = db.collection('documents').doc(id);
    const documentSnapshot = await documentRef.get();

    if (!documentSnapshot.exists) return res.status(404).json({ message: 'Document not found' });

    const documentData = documentSnapshot.data();
    const publisherId = documentData.publisher;

    if (publisherId === userId) {
      await documentRef.update({
        supportingDocuments: admin.firestore.FieldValue.arrayUnion({
          file: req.file, // Assuming `req.file` is handled by middleware
          addedBy: userId,
          addedAt: new Date(),
        }),
      });
      return res.status(200).send('Supporting document added.');
    }

    // Mutual follower check
    const currentUserRef = db.collection('users').doc(userId);
    const publisherRef = db.collection('users').doc(publisherId);

    const [currentUserSnapshot, publisherSnapshot] = await Promise.all([
      currentUserRef.get(),
      publisherRef.get(),
    ]);

    const currentUserData = currentUserSnapshot.data();
    const publisherData = publisherSnapshot.data();

    if (
      currentUserData.following.includes(publisherId) &&
      publisherData.followers.includes(userId)
    ) {
      await documentRef.update({
        supportingDocuments: admin.firestore.FieldValue.arrayUnion({
          file: req.file,
          addedBy: userId,
          addedAt: new Date(),
        }),
      });
      return res.status(200).send('Supporting document added.');
    }

    return res.status(403).send('Permission denied.');
  } catch (error) {
    res.status(500).json({ message: 'Error adding supporting document', error });
  }
});


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});