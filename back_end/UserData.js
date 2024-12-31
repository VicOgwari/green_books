require('dotenv').config();
const multer = require('multer');
const admin = require('firebase-admin');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const cors = require('cors');
const nodemailer = require('nodemailer');
const { OAuth2Client } = require('google-auth-library');
const cookieParser = require('cookie-parser');
const authenticateUser = require('../src/Middleware/authenticateUser');
const { User, Document, GeneralData, BlogPost } = require('../src/Schema/DocumentSchema'); 



const app = express();
app.use(express.json());
app.use(cookieParser());

// Allow CORS from http://localhost:3000
app.use(cors({
  origin: 'http://localhost:3000', // Only allow this origin
  methods: ['GET', 'POST', 'PUT', 'DELETE'],  // Allow specific HTTP methods
  allowedHeaders: ['Content-Type', 'Authorization'],  // Allow specific headers
  credentials: true,
}));

// Or enable CORS for all origins (development only, not recommended for production)
app.use(cors());

admin.initializeApp({
  storageBucket: 'green-books-21d43.appspot.com' 
});
const bucket = admin.storage().bucket();
const upload = multer({ storage: multer.memoryStorage() });

// Initialize Google OAuth2 Client
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
// Example secret for JWT
const JWT_SECRET = process.env.JWT_SECRET;
const EMAIL_VERIFICATION_SECRET = process.env.EMAIL_VERIFICATION_SECRET;

// Transporter for sending verification emails
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'vicogwari@gmail.com',
    pass: 'jiza sadl ving hmdr', // Use App Password here
  },
});



app.post('/auth/signup', async (req, res) => {
    const { email, password, name } = req.body;
  
    try {
      // Check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists' });
      }
  
      // Hash the password
      const passwordHash = await bcrypt.hash(password, 10);
  
      // Create a new user (but unverified at this stage)
      const newUser = new User({
        name,
        email,
        passwordHash,
        isVerified: false, // This field will indicate email verification
      });
  
      // Save the user to the database
      await newUser.save();
  
      // Create JWT token for email verification
      const emailToken = jwt.sign(
        { userId: newUser._id, email: newUser.email },
        EMAIL_VERIFICATION_SECRET,
        { expiresIn: '1h' } // Token valid for 1 hour
      );
  
      // Verification URL
      const verificationUrl = `http://green-books.com/verify-email/${emailToken}`;
  
      // Send verification email
      const mailOptions = {
        from: 'ovogwari@gmail.com',
        to: newUser.email,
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

app.post('/auth/google', async (req, res) => {
    const { credential } = req.body;
  
    try {
      // Verify the Google token
      const decodedToken = jwt.decode(credential);
      const { email, name, email_verified, sub: googleId, picture } = decodedToken;
  
      // Check if email is verified by Google
      if (!email_verified) {
        return res.status(400).json({ message: 'Google email is not verified' });
      }
  
      // Check if the user already exists in the database
      let user = await User.findOne({ email });
      if (!user) {
        // If the user doesn't exist, create a new one
        user = new User({
          email,
          name,
          googleId, // Store Google ID
          isVerified: true, // Automatically mark as verified since it's via Google
          picture
        });
  
        await user.save();
        const generalData = await GeneralData.findOne({}) || new GeneralData();
        await generalData.incrementUserCount();
      }

     
  
      // If the user exists, log them in (generate a token)
      const token = jwt.sign(
        { userId: user._id, email: user.email },
        "133b73695475d925ca711d486eec24754e36391b614d8586ccafeede20699c672cdc06ed4dfe2328dbec05dd58567422065a2e14478eb9f0001d3c866bd46a300411cfda5bce6d8c599d45c5745155bb205d2277bbad1c3e2442eca3fc26c96cf811e94ee82dc0c11f3f18f332079f0b9284b6cb3dbd6a7e4ee6e2affb9e425123db16e90685f32bc79e8470e9a429ec1a347e6ac5648b41c7477ec0748282965c91378ccc9bde4681ec8e83092761cefc0de3be2cb5a8947590fea9faadf1a45d78f1ddb495c86c8f292e7ac9e60ec7d1a999d92a771c23ceae0ad04b8cbe7906c3aa6f520b7317f715e280e7cc6ef198238f42717332c1f89550232e8c3c20",
        { expiresIn: '1h' }
      );
  
      
      // Send the token back to the frontend
      res.status(200).json({ token, message: 'Google login successful' });
  
    } catch (error) {
      console.error('Error during Google sign-in:', error);
      res.status(500).json({ message: 'Error during Google sign-in', error });
    }
  });

  app.post('/api/edit-profile', async (req, res) => {
    const { name, phone, bio, location, school, department, university, pictureUrl } = req.body;
  
    // Validate input
    if (!name || !phone || !bio || !location || !school || !department || !university) {
      return res.status(400).json({ message: "All fields are required." });
    }
  
    try {
      const user = await User.findById(req.user.id); // Assuming authentication middleware provides req.user
  
      if (!user) {
        return res.status(404).json({ message: "User not found." });
      }
  
      // Update user fields
      user.name = name;
      user.phone = phone;
      user.bio = bio;
      user.location = location;
      user.school = school;
      user.department = department;
      user.university = university;
      user.profile = pictureUrl;
  
      await user.save();
  
      // Update general data
      const generalData = await GeneralData.findOne();
      if (generalData) {
        if (!generalData.institutions.includes(university)) {
          generalData.institutions.push(university);
        }
        if (!generalData.schools.includes(school)) {
          generalData.schools.push(school);
        }
        if (!generalData.departments.includes(department)) {
          generalData.departments.push(department);
        }
        await generalData.save();
      }
  
      res.json({ message: "Profile updated successfully." });
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Internal server error." });
    }
  });
  

app.get('/verify-email/:token', async (req, res) => {
    const { token } = req.params;
  
    try {
      // Verify the token using the same secret
      const decoded = jwt.verify(token, EMAIL_VERIFICATION_SECRET);
  
      // Find the user by decoded userId
      const user = await User.findById(decoded.userId);
  
      if (!user) {
        return res.status(400).json({ message: 'Invalid verification link' });
      }
  
      // Check if the email matches and if the user is already verified
      if (user.email === decoded.email && !user.isVerified) {
        user.isVerified = true; // Mark user as verified
        await user.save();
        return res.status(200).json({ message: 'Email successfully verified!' });
      }
  
      res.status(400).json({ message: 'Email already verified or invalid token' });
    } catch (error) {
      res.status(500).json({ message: 'Error verifying email', error });
    }
  });
  

// Connect to MongoDB
// mongoose.connect(process.env.MONGO_URI,
//   { useNewUrlParser: true, useUnifiedTopology: true }).then(() => {
//    console.log('Connected to MongoDB Atlas!');
//  }).catch(err => {
//   console.error('Database connection error:', err);
//  });
mongoose.connect('mongodb://localhost:27017/document-upload',
    { useNewUrlParser: true, useUnifiedTopology: true }).then(() => {
    console.log('Connected to MongoDB');
  }).catch(err => {
    console.error(err);
  });

// Route to handle Google Sign-In
app.post('/auth/google', async (req, res) => {
  const { credential } = req.body;

  try {
    // Verify the token using the Google OAuth2 client
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID, 
    });
    const payload = ticket.getPayload();

    // Find or create a user in MongoDB
    let user = await User.findOne({ googleId: payload.sub });
    if (!user) {
      user = await User.create({
        googleId: payload.sub,
        name: payload.name,
        email: payload.email,
        picture: payload.picture,
      });
    }

    // Generate JWT token for the user
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '1h' });

    // Set JWT token in a cookie (or use localStorage on the client-side)
    res.cookie('token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production' });

    res.json({ success: true, message: 'User signed in', token });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Authentication failed' });
  }
});

// Route to handle Email/Password Sign-In
app.post('/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
      const user = await User.findOne({ email });
      if (!user || !user.passwordHash) {
        return res.status(400).json({ message: 'User not found or incorrect login method' });
      }
  
      const isPasswordCorrect = await bcrypt.compare(password, user.passwordHash);
      if (!isPasswordCorrect) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }
  
      // Create and return JWT or session
      const token = jwt.sign({ userId: user._id }, JWT_SECRET);
      res.json({ token });
    } catch (error) {
      res.status(500).json({ message: 'Error logging in', error });
    }
});

// Route to verify session
app.get('/auth/verify', (req, res) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ success: false, message: 'No token found' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    res.json({ success: true, userId: decoded.userId });
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid token' });
  }
});

// GET route to fetch a user by ID
app.get('/api/users/:id', async (req, res) => {
  const userId = req.params.id;

  try {
    // Fetch the user from MongoDB by ID
    const user = await User.findById(userId).select('-password'); // Exclude password field

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Send user data as response
    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/users/:currentuser/follow/:id', async (req, res) => {
  const userIdToFollow = req.params.id;
  const currentUserId = req.params.currentuser; 
  const currentUser = await User.findById(currentUserId);
  const userToFollow = await User.findById(userIdToFollow);


  if (!userToFollow.followers.includes(currentUser._id)) {
    userToFollow.followers.push(currentUser._id);
    await userToFollow.save();
  }

  if (!currentUser.following.includes(userToFollow._id)) {
    currentUser.following.push(userToFollow._id);
    await currentUser.save();
  }

  const mailOptions = {
    from: 'ovogwari@gmail.com',
    to: userToFollow.email,
    subject: 'New follower on Green Books!',
    text: `${currentUser.name} just started following you. Look up the user's profile on Green Books to verify the user.`,
  };

  transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
      console.error('Error sending email:', error);
      return res.status(500).json({ message: 'Error sending email', error });
    }
    // Success response 
    return res.status(201).json({ message: 'Sign-up successful. Check your email to verify your account.' });
  });
  
  
  return res.status(200).send('Follow request sent.');
});

app.post('/api/documents/:id/support', authenticateUser, async (req, res) => {
  const { id } = req.params;
  const user = req.user; // The authenticated user

  // Get the document by id
  const document = await Document.findById(id);

  // Check if the user is the publisher
  if (document.publisher.equals(user._id)) {
    // Directly allow publishing
    document.supportingDocuments.push({ file: req.file, addedBy: user._id, addedAt: new Date() });
    await document.save();
    return res.status(200).send('Supporting document added.');
  }

  // Check if the user has permission to add (mutual follow check)
  const publisher = await User.findById(document.publisher);

  if (publisher.followers.includes(user._id) && user.followers.includes(publisher._id)) {
    document.supportingDocuments.push({ file: req.file, addedBy: user._id, addedAt: new Date() });
    await document.save();
    return res.status(200).send('Supporting document added.');
  }

  return res.status(403).send('Permission denied.');
});

app.post('/api/users/:id/unfollow', async (req, res) => {
    const currentUserId = req.body.currentUserId; 
    const targetUserId = req.params.id;
  
    try {
      const user = await User.findById(currentUserId);
      const targetUser = await User.findById(targetUserId);
  
      if (!user.following.includes(targetUserId)) {
        return res.status(400).json({ message: 'You are not following this user' });
      }
  
      user.following = user.following.filter(id => id.toString() !== targetUserId);
      targetUser.followers = targetUser.followers.filter(id => id.toString() !== currentUserId);
  
      await user.save();
      await targetUser.save();
  
      res.json({ message: 'User unfollowed successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Error unfollowing user', error });
    }
});
  
// Get user's contributions (documents, videos, and blog posts)
app.get('/api/user/:userId/contributions', async (req, res) => {
  try {
    const { userId } = req.params;

    const contributions = await Document.find({
      authorId: userId,
      type: { $in: ['book', 'video'] },
    });
  
    // Separate documents and videos
    const documents = contributions.filter(item => item.type === 'document');
    const videos = contributions.filter(item => item.type === 'video');
    const blogPosts = await BlogPost.find({ authorId: userId });
    
    // Send data back to the frontend
    res.status(200).json({ documents, videos, blogPosts });
  } catch (err) {
    console.error('Error fetching contributions:', err);
    res.status(500).send('Error fetching contributions.');
  }
});

app.post('/auth/resend-verification', async (req, res) => {
    const { email } = req.body;
  
    try {
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(400).json({ message: 'User not found' });
      }
  
      if (user.isVerified) {
        return res.status(400).json({ message: 'Email already verified' });
      }
  
      // Create JWT token for email verification
      const emailToken = jwt.sign(
        { userId: user._id, email: user.email },
        EMAIL_VERIFICATION_SECRET,
        { expiresIn: '1h' }
      );
  
      // Verification URL
      const verificationUrl = `http://your-domain.com/verify-email/${emailToken}`;
  
      // Resend verification email
      const mailOptions = {
        from: 'your-email@gmail.com',
        to: user.email,
        subject: 'Verify your email',
        text: `Click this link to verify your email: ${verificationUrl}`,
      };
  
      transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
          return res.status(500).json({ message: 'Error sending email', error });
        }
        res.json({ message: 'Verification email resent. Check your inbox.' });
      });
    } catch (error) {
      res.status(500).json({ message: 'Error resending verification email', error });
    }
});

// Add new comment
app.post('/api/documents/:documentId/comments', authenticateUser, async (req, res) => {
  const { documentId } = req.params;
  const { text } = req.body;

  try {
    const document = await Document.findById(documentId);
    if (!document) return res.status(404).json({ message: 'Document not found' });

    const newComment = {
      text,
      author: req.user._id, // The user making the comment
      replies: []
    };

    document.comments.push(newComment);
    document.commentsCount += 1; // Increment comments count
    await document.save();

    res.status(201).json({ message: 'Comment added', document });
  } catch (error) {
    res.status(500).json({ message: 'Error adding comment', error });
  }
});

// Add reply to a comment
app.post('/api/documents/:documentId/comments/:commentId/reply', authenticateUser, async (req, res) => {
  const { documentId, commentId } = req.params;
  const { text } = req.body;

  try {
    const document = await Document.findById(documentId);
    if (!document) return res.status(404).json({ message: 'Document not found' });

    const comment = document.comments.id(commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });

    const newReply = {
      text,
      author: req.user._id
    };

    comment.replies.push(newReply);
    await document.save();

    res.status(201).json({ message: 'Reply added', document });
  } catch (error) {
    res.status(500).json({ message: 'Error adding reply', error });
  }
});

  
// Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});