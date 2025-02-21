/**
 * Import function triggers from their respective submodules:
 *
 * const {onCall} = require("firebase-functions/v2/https");
 * const {onDocumentWritten} = require("firebase-functions/v2/firestore");
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */
require('dotenv').config();
const {onRequest} = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const functions = require("firebase-functions");
const logger = require("firebase-functions/logger");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');
const axios = require("axios");
const session = require("express-session");
const crypto = require("crypto");
const { OAuth2Client } = require('google-auth-library');
const cookieParser = require('cookie-parser');
const authenticateUser = require('./authenticateUser');
const { User, Document, BlogPost, GeneralData, Lecture, Message } = require("./DocumentSchema");

// Initialize Firebase Admin
const serviceAccount = require("./green-books-21d43-firebase-adminsdk-g2t3p-2d9f4836a8.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  storageBucket: "green-books-21d43.appspot.com",
  });


  
  // Initialize Express
  const app = express();
  // Initialize Google OAuth2 Client
  // Example secret for JWT
  const EMAIL_VERIFICATION_SECRET = process.env.EMAIL_VERIFICATION_SECRET;
  const JWT_SECRET = process.env.JWT_SECRET;
  const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
  const client = new OAuth2Client(GOOGLE_CLIENT_ID);


  const TWITTER_AUTH_URL = "https://twitter.com/i/oauth2/authorize";
  const TOKEN_URL = "https://api.twitter.com/2/oauth2/token";
  const USER_INFO_URL = "https://api.twitter.com/2/users/me";

  
  // Transporter for sending verification emails
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
  });
  app.use(express.json());
  app.use(cookieParser());
  app.use(cors({ origin: "http://localhost:3000" })); // Allow frontend access
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: true }));
  app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
  app.use(
    session({
      secret: process.env.SESSION_SECRET,
      resave: false,
      saveUninitialized: true,
    })
  );
  
  // MongoDB Connection
  mongoose.connect(process.env.MONGO_URI).then(() => console.log("Connected to MongoDB"))
    .catch((err) => console.error(err));
  

// POST route for uploading documents
  // Backend route (e.g., in Express.js)
  app.post('/api/documents', async (req, res) => {
    const {
      title, description, publisherId, publisher, fileHash, fileUrl,
      school, department, levels, isTestPaper, isCourseContent,
      backgroundColor, coverArt, type,
    } = req.body;

    try {    
      // Save new document
      const newDocument = new Document({
        title,
        description,
        publisherId,
        publisher,
        fileUrl,
        fileHash,
        school,
        department,
        levels,
        backgroundColor,
        coverArt,
        isTestPaper,
        isCourseContent,
        type,
      });

      await newDocument.save();
      // Update general data
      let generalData = await GeneralData.findOne({});
      if (!generalData) {
        console.log("Initializing GeneralData...");
        generalData = new GeneralData();
        await generalData.save();
      }
      await generalData.incrementBookCount();
      await generalData.incrementBooksBySchool(school);
      // Fetch user
      const user = await User.findById(publisherId);

      if (user) {
        // Update user's document contribution
        user.documentsContributed = (user.documentsContributed || 0) + 1;
        user.recentActivity = user.recentActivity || [];
        user.recentActivity.push({
          title: newDocument.title,
          date: new Date(),
        });
        await user.save();
        console.log("User updated successfully:", user);
      }else{
        console.error("User not found for ID:", publisherId);
        return res.status(404).json({ message: 'User not found' });
      }

    

    

      res.status(201).send('Document metadata saved successfully');
    } catch (error) {
      console.error("Error during request:", error);
      res.status(500).json({ message: 'Error saving document metadata' });
    }
  });
  // Endpoint to check for duplicate files by hash
  app.get('/api/check-duplicate', async (req, res) => {
    const { fileHash } = req.query;

    if (!fileHash) {
      return res.status(400).json({ error: 'File hash is required' });
    }

    try {
      // Search for a document with the same fileHash
      const duplicate = await Document.findOne({ fileHash });

      // Respond with true if a duplicate is found, else false
      if (duplicate) {
        res.json(true);
      } else {
        res.json(false);
      }
    } catch (error) {
      console.error('Error checking for duplicate file:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
  app.get('/api/fetch-general', async(req, res) => {
    try{
      const gd = await GeneralData.findOne();
      res.status(200).json(gd)
    }catch(error){
      console.log("General data error:", error);
      res.status(500).json({message: "Server error: General data error"})
    }
  })
  // GET endpoint to retrieve documents by school
  app.get('/api/documents', async (req, res) => {
    const { school } = req.query; // Extract the school query parameter
  
  try {
    // Fetch documents matching the school, or all documents if no school is specified
    const query = school ? { school } : {}; // Filters documents by school if provided
    const documents = await Document.find(query);
    
    res.status(200).json(documents); // Send the found documents as a response
  } catch (error) {
    console.error("Error fetching documents:", error);
    res.status(500).json({ message: "Server error fetching documents" });
  }
  });
  app.get('/api/documents/:id', async (req, res) => {
    try {
      const document = await Document.findById(req.params.id);

      if (!document) {
        return res.status(404).json({ message: 'Document not found.' });
      }

      res.json(document); // Send back the document dataz
    } catch (error) {
      console.error("Error fetching document:", error);
      res.status(500).json({ message: 'Server error' });
    }
  });
  app.patch('/api/documents/:id/view', async (req, res) => {
    const { id } = req.params;

    try {
      const document = await Document.findById(id);
      if (!document) {
        return res.status(404).json({ message: 'Document not found' });
      }

      document.viewsCount += 1;
      await document.save();

      res.json({ viewsCount: document.viewsCount });
    } catch (error) {
      console.error('Error updating view count:', error);
      res.status(500).json({ message: 'Server error' });
    }
  });
  app.post('/api/documents/:documentId/comments', async(req, res) => {
    
    const { documentId } = req.params;
    const { text, author, authorId } = req.body;

    try {
      const document = await Document.findById(documentId);
      if (!document) {
        return res.status(404).json({ message: 'Document not found' });
      }

      const newComment = {
        text,
        author,
        authorId,
        likes: 0,
        dislikes: 0,
        replies: [],
      };

      try{
        document.comments.push(newComment);
      document.commentsCount = document.comments.length;
      await document.save();
      }catch(err){
        console.log("Err:", err)
      }
      res.status(201).json({ message: 'Comment added successfully', comment: newComment });
    } catch (error) {
      res.status(500).json({ message: 'Error adding comment', error });
    }
  });
  app.post('/api/documents/:documentId/comments/:commentId/replies', async(req, res) => {
    const { documentId, commentId } = req.params;
    const { text, author, authorId } = req.body;

    try {
      const document = await Document.findById(documentId);
      if (!document) {
        return res.status(404).json({ message: 'Document not found' });
      }

      const comment = document.comments.id(commentId);
      if (!comment) {
        return res.status(404).json({ message: 'Comment not found' });
      }

      const newReply = {
        text,
        author,
        authorId,
        likes: 0,
        dislikes: 0,
        createdAt: new Date(),
      };

      comment.replies.push(newReply);
      await document.save();

      res.status(201).json({ message: 'Reply added successfully', reply: newReply });
    } catch (error) {
      res.status(500).json({ message: 'Error adding reply', error });
    }
  });
  app.patch('/api/documents/:documentId/comments/:commentId/:replyId?/reaction', async(req, res) => {
    const { documentId, commentId, replyId } = req.params;
    const { reactionType } = req.body; // 'like' or 'dislike'

    try {
      const document = await Document.findById(documentId);
      if (!document) {
        return res.status(404).json({ message: 'Document not found' });
      }

      const comment = document.comments.id(commentId);
      if (!comment) {
        return res.status(404).json({ message: 'Comment not found' });
      }

      if (replyId) {
        const reply = comment.replies.id(replyId);
        if (!reply) {
          return res.status(404).json({ message: 'Reply not found' });
        }

        if (reactionType === 'likes') reply.likes += 1;
        if (reactionType === 'dislikes') reply.dislikes += 1;
      } else {
        if (reactionType === 'likes') comment.likes += 1;
        if (reactionType === 'dislikes') comment.dislikes += 1;
      }

      await document.save();
      res.status(200).json({ message: 'Reaction updated successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Error updating reaction', error });
    }
  });
  app.get('/api/documents/:documentId/comments', async (req, res) => {
    try {
      const { documentId } = req.params;
      const document = await Document.findById(documentId).select('comments');
      if (!document) {
        return res.status(404).json({ message: 'Document not found' });
      }
      res.status(200).json(document.comments);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch comments', error });
    }
  });
  app.get('/proxy', async (req, res) => {
    try {
      const url = req.query.url;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch: ${response.statusText}`);
      }

      res.set('Content-Type', response.headers.get('content-type'));

      // Convert Web Stream to Node.js Readable Stream
      const readable = Readable.fromWeb(response.body);
      readable.pipe(res);
    } catch (error) {
      console.error('Error fetching file:', error.message);
      res.status(500).send('Error fetching file');
    }
  });
  app.post('/api/blogs', async (req, res) => {
    try {
      const { id, author, authorId, title, content, fontSize, backgroundColor, images, category } = req.body;
      // Check if it's an update or a new post
      let blog;
      if (id) {
        blog = await BlogPost.findByIdAndUpdate(
          id,
          { author, authorId, title, content, fontSize, backgroundColor, images, category },
          { new: true }
        );
      } else {
        blog = new BlogPost({ author, authorId, title, content, fontSize, backgroundColor, images, category });
        await blog.save();
      }
  
      res.status(201).json({ message: 'Blog post saved successfully', blog });
    } catch (error) {
      console.error('Error saving blog post:', error);
      res.status(500).json({ error: 'Failed to save blog post' });
    }
  });
  app.get('/api/blogs', async (req, res) => {
    try {
      // Fetch all blogs from the database
      const blogs = await BlogPost.find();
    // const publishedBlogs = await Blog.find({ isPublished: true }).exec();

      // Send the list of blogs back as a JSON response
      res.status(200).json(blogs);
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      res.status(500).json({ error: 'Failed to retrieve blog posts' });
    }
  });
  app.get('/users/:userId/images', async (req, res) => {
    try {
      const userId = req.params.userId;

      // Find all blog posts by the user
      const blogs = await BlogPost.find({ userId });
      
      // Extract all unique image URLs from the user's blogs
      const imageUrls = new Set();
      blogs.forEach(blog => {
        blog.images.forEach(url => imageUrls.add(url));
      });

      res.status(200).json({ images: Array.from(imageUrls) });
    } catch (error) {
      console.error('Error retrieving images:', error);
      res.status(500).json({ error: 'Failed to retrieve images' });
    }
  });
  app.patch('/api/blogs/:id', async (req, res) => {
    try {
      const updates = req.body;
      const blog = await BlogPost.findByIdAndUpdate(req.params.id, updates, { new: true });
      if (!blog) {
        return res.status(404).json({ error: 'Blog not found' });
      }
      res.json(blog);
    } catch (error) {
      console.error('Error updating blog:', error);
      res.status(500).json({ error: 'Failed to update blog' });
    }
  });
  app.patch('/api/blogs/:id/finalize', async (req, res) => {
    try {
      const blog = await BlogPost.findById(req.params.id);
      if (!blog) return res.status(404).json({ message: "Blog not found" });
      
      blog.finalized = true;
      await blog.save();
      res.json({ message: "Blog finalized successfully" });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  });
  app.patch('/api/blogs/:id/publish', async (req, res) => {
    try {
      const blog = await BlogPost.findById(req.params.id);
      if (!blog) return res.status(404).json({ message: "Blog not found" });
      if (!blog.finalized) return res.status(400).json({ message: "Blog must be finalized before publishing." });

      try{
        blog.isPublished = true;
        blog.publishDate = new Date();
        await blog.save();
      }catch(err){
        console.log("Blog error:", err)
      }
      res.json({ message: "Blog published successfully" });
    } catch (error) {
      res.status(500).json({ message: error.message });
      console.log("Error:", error);
    }
  });
  app.get('/api/blogs/:id', async (req, res) => {
    try {
      const blog = await BlogPost.findById(req.params.id);

      if (!blog) {
        return res.status(404).json({ message: 'Blog not found' });
      }

      res.json(blog); // Send back the blog data
    } catch (error) {
      console.error("Error fetching blog:", error);
      res.status(500).json({ message: 'Server error' });
      console.log("Blog Error:", error);

    }
  }); 
  // PATCH /api/blogs/:blogId/like
  app.patch('/api/blogs/:blogId/like', async (req, res) => {
    const { userId } = req.body;
    try {
      const blog = await BlogPost.findById(req.params.blogId);
      if (!blog) return res.status(404).json({ message: 'Blog not found' });

      // Check if the user already liked the blog
      const hasLiked = blog.likedBy.includes(userId);
      const hasDisliked = blog.dislikedBy.includes(userId);

      if (hasLiked) {
        // Remove like
        blog.likedBy.pull(userId);
        blog.likeCount -= 1;
      } else {
        // Add like
        blog.likedBy.push(userId);
        blog.likeCount += 1;

        // If disliked, remove dislike
        if (hasDisliked) {
          blog.dislikedBy.pull(userId);
          blog.dislikeCount -= 1;
        }
      }

      await blog.save();
      res.json({ likeCount: blog.likeCount, dislikeCount: blog.dislikeCount });
    } catch (error) {
      res.status(500).json({ message: 'Error liking the blog', error });
    }
  });
  // PATCH /api/blogs/:blogId/dislike
  app.patch('/api/blogs/:blogId/dislike', async (req, res) => {
    const { userId } = req.body;
    try {
      const blog = await BlogPost.findById(req.params.blogId);
      if (!blog) return res.status(404).json({ message: 'Blog not found' });

      const hasDisliked = blog.dislikedBy.includes(userId);
      const hasLiked = blog.likedBy.includes(userId);

      if (hasDisliked) {
        // Remove dislike
        blog.dislikedBy.pull(userId);
        blog.dislikeCount -= 1;
      } else {
        // Add dislike
        blog.dislikedBy.push(userId);
        blog.dislikeCount += 1;

        // If liked, remove like
        if (hasLiked) {
          blog.likedBy.pull(userId);
          blog.likeCount -= 1;
        }
      }

      await blog.save();
      res.json({ likeCount: blog.likeCount, dislikeCount: blog.dislikeCount });
    } catch (error) {
      res.status(500).json({ message: 'Error disliking the blog', error });
    }
  });
  // Add a comment
  app.post('/api/blogs/:blogId/comment', async (req, res) => {
    try {
      const { text, author, authorId } = req.body;
      const blog = await BlogPost.findById(req.params.blogId);
      const newComment = { text, author, authorId };
      blog.comments.push(newComment);
      blog.commentCount += 1;
      await blog.save();
      res.status(201).json(newComment);
    } catch (error) {
      res.status(500).json({ error: 'Failed to add comment' });
    }
  });
  app.get('/api/blogs/:blogId/comments', async (req, res) => {
    const { blogId } = req.params;

    try {
      const blog = await BlogPost.findById(blogId).populate('comments'); // Assuming `comments` is an array of comment IDs
      if (!blog) return res.status(404).json({ message: 'Blog post not found' });

      res.status(200).json(blog.comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: 'Error fetching comments' });
    }
  });
  app.patch('/api/blogs/:blogId/view', async (req, res) => {
    const { blogId } = req.params;

    try {
      const blog = await BlogPost.findById(blogId);
      if (!blog) {
        return res.status(404).json({ message: 'Blog not found' });
      }

      blog.viewCount += 1;
      await blog.save();

      res.json({ viewCount: blog.viewCount });
    } catch (error) {
      console.error('Error updating view count:', error);
      res.status(500).json({ message: 'Server error' });
    }
  });
  app.get('/api/user/:userId/content', async (req, res) => {
    const { userId } = req.params;

    try {
      // Fetch documents, videos, and blogs based on userId
      const documents = await Document.find({ publisherId: userId, type: 'book'});
      const videos = await Document.find({ publisherId: userId, type: 'video' });
      const blogPosts = await BlogPost.find({ authorId: userId });
      // Combine all content into a single response object
      const userContent = {
        documents,
        videos,
        blogPosts,
      };

      res.status(200).json(userContent);
    } catch (error) {
      console.error('Error fetching user content:', error);
      res.status(500).json({ error: 'An error occurred while fetching content.' });
    }
  });




//User routes
function generateCodeVerifier() {
  return crypto.randomBytes(32).toString("hex");
}

function generateCodeChallenge(verifier) {
  return crypto.createHash("sha256").update(verifier).digest("base64url");
}

// Store PKCE verifiers per session
const userSessions = {};

// Step 1: Redirect User to Twitter Login
app.get("/auth/twitter", (req, res) => {
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);

  userSessions[req.sessionID] = { codeVerifier };

  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.TWITTER_CLIENT_ID,
    redirect_uri: process.env.REDIRECT_URI,
    scope: "tweet.read users.read offline.access",
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    state: req.sessionID,
  });

  res.redirect(`${TWITTER_AUTH_URL}?${params.toString()}`);
});

// Step 2: Handle Twitter Callback
app.get("/auth/twitter/callback", async (req, res) => {
  const { code, state } = req.query;
  const session = userSessions[state];

  if (!session) {
    return res.status(400).send("Invalid session.");
  }

  try {
    // Exchange code for access token
    const tokenResponse = await axios.post(
      TOKEN_URL,
      new URLSearchParams({
        client_id: process.env.TWITTER_CLIENT_ID,
        grant_type: "authorization_code",
        code,
        redirect_uri: process.env.REDIRECT_URI,
        code_verifier: session.codeVerifier,
      }),
      { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
    );

    const { access_token } = tokenResponse.data;

    // Fetch user info from Twitter API
    const userInfoResponse = await axios.get(USER_INFO_URL, {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    const userData = userInfoResponse.data.data;
    const { id: twitterId, name, username } = userData;
    const profileImage = userData.profile_image_url || "https://via.placeholder.com/150"; // Use placeholder if no image

    // Check if the user already exists
    let user = await User.findOne({ twitterId });

    if (!user) {
      user = new User({
        name,
        username,
        twitterId, // Store Twitter ID
        isVerified: true, // Twitter users are usually verified via Twitter
        picture: profileImage, // Store profile image
      });

      await user.save();

      // Increment user count in GeneralData model
      const generalData = await GeneralData.findOne({}) || new GeneralData();
      await generalData.incrementUserCount();
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    // Redirect user to frontend with token
    res.redirect(`${process.env.FRONTEND_URL}/?token=${token}`);
  } catch (error) {
    console.error("Twitter OAuth Error:", error.response?.data || error.message);
    res.status(500).send("Authentication failed.");
  }
});


// Step 3: Logout
app.get("/auth/logout", (req, res) => {
  req.session.destroy();
  res.send("Logged out.");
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

  // Route to handle Google Sign-In
  app.post('/auth/google', async (req, res) => {
    const { credential } = req.body;
  
    try {
      // Verify the token using the Google OAuth2 client
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: GOOGLE_CLIENT_ID, 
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
  app.get('/api/users/:id', async (req, res) => {
    const userId = req.params.id;
  
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      console.error('Invalid ID:', userId);
      return res.status(400).json({ message: 'Invalid user ID' });
    }
  
    try {
      const user = await User.findById(userId).select('-password');
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
  
      res.json(user);
    } catch (error) {
      console.error('Error fetching user:', error);
      res.status(500).json({ message: 'Server error' });
    }
  });
  
  
  // Route to verify session
  app.get('/auth/verify', (req, res) => {
    const token = req.cookies.token;
  
    if (!token) {
      return res.status(401).json({ success: false, message: 'No token found' });
    }
  
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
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


 // ✅ Allow any user (guest or authenticated) to join a lecture
app.post("/api/lectures/join", async (req, res) => {
  const { lectureId, userId, userName } = req.body;

  try {
    let lecture = await Lecture.findById(lectureId);
    if (!lecture) {
      lecture = new Lecture({ _id: lectureId, participants: [], messages: [] });
    }

    // Check if user is already in the participants list
    if (!lecture.participants.some(p => p.userId === userId)) {
      lecture.participants.push({ userId, name: userName || "Guest", joinedAt: new Date() });
      await lecture.save();
    }

    res.status(200).json({ success: true, message: "User joined the lecture." });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ✅ Remove participant when they leave
app.post("/api/lectures/leave", async (req, res) => {
  const { lectureId, userId } = req.body;

  try {
    const lecture = await Lecture.findById(lectureId);
    if (!lecture) return res.status(404).json({ success: false, message: "Lecture not found." });

    lecture.participants = lecture.participants.filter(p => p.userId !== userId);
    await lecture.save();

    res.status(200).json({ success: true, message: "User left the lecture." });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ✅ Send a message in the lecture chat
app.post("/api/lectures/:lectureId/messages", async (req, res) => {
  const { lectureId } = req.params;
  const { userId, userName, message } = req.body;

  try {
    const lecture = await Lecture.findById(lectureId);
    if (!lecture) return res.status(404).json({ success: false, message: "Lecture not found." });

    const newMessage = new Message({ lectureId, userId, userName: userName || "Guest", message, timestamp: new Date() });
    await newMessage.save();

    res.status(201).json({ success: true, message: "Message sent!" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ✅ Get all messages from a lecture chat
app.get("/api/lectures/:lectureId/messages", async (req, res) => {
  const { lectureId } = req.params;

  try {
    const messages = await Message.find({ lectureId }).sort({ timestamp: 1 });
    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});


// ✅ Expose Express API for HTTP requests
exports.api = onRequest(app);

