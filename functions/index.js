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
const helmet = require('helmet');
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');
const axios = require("axios");
const { Readable } = require('stream');
const session = require("express-session");
const crypto = require("crypto");
const { OAuth2Client } = require('google-auth-library');
const cookieParser = require('cookie-parser');
const authenticateUser = require('./authenticateUser');
const { User, Document, BlogPost, GeneralData, Lecture, Message, Book } = require("./DocumentSchema");
const { exec } = require("child_process"); // For running shell commands
const fs = require("fs");
const path = require("path");
const multer = require("multer"); // For file uploads
const moment = require("moment");
const { getAccessToken } = require("./getAccessToken");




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

  // 🔹 Function to upload files to Firebase Storage
  const storage = admin.storage().bucket();

  const uploadToFirebase = async (filePath) => {
    try {
      const fileName = `documents/${Date.now()}_${filePath.split("/").pop()}`;
      await storage.upload(filePath, {
        destination: fileName,
        metadata: { contentType: "application/pdf" },
      });

      const file = storage.file(fileName);
      const [url] = await file.getSignedUrl({ action: "read", expires: "01-01-2030" });

      console.log(`✅ File uploaded to Firebase: ${url}`);
      return url;
    } catch (error) {
      console.error("❌ Firebase upload error:", error);
      throw error;
    }
  };

 
  app.use(express.json());
  app.use(cookieParser());
  const allowedOrigins = [
    "http://localhost:3000",  // Local development
    "https://green-books-21d43.web.app",  // Firebase hosting URL
    "https://www.greenbooks.co.ke",  // Custom domain (if configured)
    "https://greenbooks.co.ke"  // Without 'www' (optional)
  ];
  
  app.use(cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    methods: ["GET", "POST", "PATCH", "DELETE"],
    credentials: true,
  }));
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: true }));
  app.use(
    session({
      secret: process.env.SESSION_SECRET,
      resave: false,
      saveUninitialized: true,
      cookie: { secure: true }, // Set to `true` if using HTTPS
    })
  );

  // app.use(
  //   helmet({
  //     contentSecurityPolicy: {
  //       useDefaults: false,
  //       directives: {
  //         "default-src": ["'self'", "https://firebasestorage.googleapis.com", "https://greenbooks.co.ke", "https://us-central1-green-books-21d43.cloudfunctions.net", "https://www.googletagmanager.com", "https://www.google-analytics.com", "https://firebase.googleapis.com", "https://*.firebaseio.com", "https://*.firebaseinstallations.googleapis.com"],
  //         "connect-src": [
  //           "'self'",
  //           "https://greenbooks.co.ke",
  //           "https://us-central1-green-books-21d43.cloudfunctions.net",
  //           "https://firebasestorage.googleapis.com",
  //           "https://accounts.google.com",
  //           "https://www.googleapis.com",
  //           "https://identitytoolkit.googleapis.com",  // ✅ Added this
  //           "https://securetoken.googleapis.com",      // ✅ Required for Firebase Auth
  //           "https://www.googletagmanager.com",
  //           "https://firebaseinstallations.googleapis.com",
  //           "https://www.google-analytics.com",
  //           "https://*.firebaseio.com",
  //           "https://firebase.googleapis.com"
  //         ],
  //         "script-src": ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://pagead2.googlesyndication.com", "https://accounts.google.com", "https://www.googletagmanager.com", "https://www.google-analytics.com", "https://apis.google.com"],
  //         "style-src": ["'self'", "'unsafe-inline'"],
  //         "img-src": ["'self'", "https://firebasestorage.googleapis.com", "data:", "https://www.googletagmanager.com", "https://www.google-analytics.com", "https://www.gstatic.com", "https://ssl.gstatic.com"],
  //         "frame-src": ["'self'", "blob:", "https://accounts.google.com", "https://pagead2.googlesyndication.com"],
  //         "object-src": ["'none'"],
  //       },
  //     },
  //   })
  // );

  app.use(
    express.static(path.resolve(__dirname, ".", "dist"), { maxAge: "30d" })
  );

  // MongoDB Connection
  mongoose.connect(process.env.MONGO_URI).then(() => console.log("Connected to MongoDB"))
    .catch((err) => console.error(err));
  

  // Convert Office document to PDF
  const convertToPDF = (filePath) => {
    return new Promise((resolve, reject) => {
        const outputFilePath = filePath.replace(/\.[^.]+$/, ".pdf"); // Change extension to .pdf
        const command = `libreoffice --headless --convert-to pdf --outdir "${path.dirname(filePath)}" "${filePath}"`;

        exec(command, (error, stdout, stderr) => {
            if (error) {
                console.error(`❌ Conversion Error: ${error.message}`);
                return reject(error);
            }
            if (stderr) console.warn(`⚠️ LibreOffice Warning: ${stderr}`);

            console.log(`✅ Converted to PDF: ${outputFilePath}`);
            resolve(outputFilePath);
        });
    });
};

  

const upload = multer({
  dest: "uploads/",  // ✅ Store files temporarily
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});


  // app.post("/api/documents", upload.single("file"), async (req, res) => {
  //   console.log("✅ Request received");
  //   console.log("Headers:", req.headers);
  //   console.log("Body:", req.body);
  //   console.log("Files:", req.file);

  //   if (!req.file) {
  //     console.error("❌ No file uploaded");
  //     return res.status(400).json({ message: "No file uploaded" });
  //   }

  //   try {
  //       if (!req.file) {
  //           console.error("❌ No file uploaded");
  //           return res.status(400).json({ message: "No file uploaded" });
  //       }

  //       const file = req.file;
  //       console.log("📌 Uploaded File:", file.originalname, file.mimetype);

  //       const {
  //           title, description, publisherId, publisher, school, department,
  //           levels, isTestPaper, isCourseContent, backgroundColor, coverArt, type
  //       } = req.body;

  //       let finalFilePath = file.path;
  //       let finalFileType = file.mimetype;
  //       let converted = false;

  //       // 🔄 **Convert Office files (Word, Excel, PowerPoint) to PDF**
  //       if (file.mimetype.includes("officedocument")) {
  //           console.log(`🔄 Converting ${file.originalname} to PDF...`);
  //           finalFilePath = await convertToPDF(file.path);
  //           finalFileType = "application/pdf"; // Update file type
  //           converted = true;
  //       }

  //       // ✅ **Upload converted file (or original if not converted) to Firebase**
  //       const fileUrl = await uploadToFirebase(finalFilePath);

  //       // 🗑️ **Delete temporary files**
  //       fs.unlinkSync(file.path);
  //       if (converted) fs.unlinkSync(finalFilePath); // Remove converted PDF if applicable

  //       // ✅ **Save document to MongoDB**
  //       const newDocument = new Document({
  //           title,
  //           description,
  //           publisherId,
  //           publisher,
  //           fileUrl,
  //           school,
  //           department,
  //           levels,
  //           backgroundColor,
  //           coverArt,
  //           isTestPaper: isTestPaper === "true",
  //           isCourseContent: isCourseContent === "true",
  //           type: "book", // Always saving as PDF now
  //       });

  //       await newDocument.save();

  //       // ✅ **Update general data**
  //       let generalData = await GeneralData.findOne({});
  //       if (!generalData) {
  //           console.log("Initializing GeneralData...");
  //           generalData = new GeneralData();
  //           await generalData.save();
  //       }
  //       await generalData.incrementBookCount();
  //       await generalData.incrementBooksBySchool(school);

  //       // ✅ **Update user activity**
  //       const user = await User.findById(publisherId);
  //       if (user) {
  //           user.recentActivity.push({
  //               title: newDocument.title,
  //               fileUrl: newDocument.fileUrl,
  //               documentId: newDocument._id,
  //               date: new Date(),
  //           });

  //           user.documentsContributed = (user.documentsContributed || 0) + 1;
  //           await user.save();
  //           console.log("✅ User updated successfully:", user);
  //       } else {
  //           console.error("❌ User not found for ID:", publisherId);
  //           return res.status(404).json({ message: "User not found" });
  //       }

  //       console.log(`✅ Document saved: ${title}`);
  //       res.status(201).json({ message: "Document uploaded successfully", fileUrl });

  //   } catch (error) {
  //       console.error("❌ Error processing document:", error);
  //       res.status(500).json({ message: "Failed to upload document" });
  //   }
  // });

  const botUserAgents = [
    /googlebot/i,
    /bingbot/i,
    /yandexbot/i,
    /duckduckbot/i,
    /baiduspider/i,
    /facebookexternalhit/i,
    /twitterbot/i,
    /linkedinbot/i,
    /embedly/i,
    /slackbot/i,
    /vkShare/i,
    /W3C_Validator/i,
    /redditbot/i,
    /applebot/i,
  ];
  

  app.post('/api/documents', async (req, res) => {
    const {
      title, description, publisherId, publisher, institution, fileHash, fileUrl,
      school, department, levels, isTestPaper, isCourseContent,
      backgroundColor, coverArt, type,
    } = req.body;

  //   if (!fileUrl.toLowerCase().endsWith('.pdf')) {
  //     return res.status(400).json({ message: "❌ Only PDF files are allowed. Please convert your file to PDF before uploading." });
  // }
  
    try {    
      // Save new document
      const newDocument = new Document({
        title,
        description,
        publisherId,
        publisher,
        institution,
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
        // Ensure `fileUrl` and `documentId` are defined before pushing to `recentActivity`
        const activityEntry = {
            title: newDocument.title,
            fileUrl: newDocument.fileUrl || "MISSING_FILE_URL", // Debugging fallback
            documentId: newDocument._id || "MISSING_DOCUMENT_ID", // Debugging fallback
            date: new Date(),
        };
    
        if (!activityEntry.fileUrl || !activityEntry.documentId) {
            console.error("❌ Missing required fields in recentActivity:", activityEntry);
            return res.status(400).json({ message: "Invalid recent activity data" });
        }
    
        user.recentActivity.push(activityEntry);
        user.documentsContributed = (user.documentsContributed || 0) + 1;
        await user.save();
        console.log("✅ User updated successfully:", user);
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
    const { school } = req.query; 
  
    try {
      const cleanSchool = school.trim(); // Remove extra spaces
      const query = cleanSchool ? { school: { $regex: new RegExp(`^${cleanSchool}$`, "i") } } : {};
 
      // console.log("📌 Filtering by school:", query);
  
      const documents = await Document.find(query);
  
      // console.log("📌 Found documents:", documents);
  
      res.status(200).json(documents); 
    } catch (error) {
      // console.error("❌ Error fetching documents:", error);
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
      console.log("Proxying URL:", url);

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
      const { id, author, authorId, title, content, fontSize, backgroundColor, images, category, subCategory, seoDescription, bookId } = req.body;
  
      if (id) {
        return res.status(400).json({ error: 'Cannot create a post with an existing ID.' });
      }
  
      const blog = new BlogPost({ author, authorId, title, content, seoDescription, fontSize, backgroundColor, images, category, subCategory, bookId });
      await blog.save();
      res.status(201).json({ message: 'Blog post created successfully', blog });
    } catch (error) {
      console.error('Error saving blog post:', error);
      res.status(500).json({ error: 'Failed to save blog post' });
    }
  });
  
  app.get('/api/blogs', async (req, res) => {
    try {
      // Fetch all blogs from the database
      const blogs = await BlogPost.find({ finalized: true });
      // const publishedBlogs = await Blog.find({ isPublished: true }).exec();

      // Send the list of blogs back as a JSON response
      res.status(200).json(blogs);
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      res.status(500).json({ error: 'Failed to retrieve blog posts' });
    }
  });
  
  app.get('/api/all-blogs', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1; // Default to page 1
        const limit = parseInt(req.query.limit) || 10; // Default limit: 10 posts per page
        const skip = (page - 1) * limit; // Calculate how many posts to skip

        const blogs = await BlogPost.find({ isPublished: true })
            .sort({ createdAt: -1 }) // Newest first
            .skip(skip) // Skip previous pages
            .limit(limit); // Get only the requested number of posts

        const totalPosts = await BlogPost.countDocuments({ isPublished: true }); // Total blog count

        res.status(200).json({ blogs, totalPosts });
    } catch (error) {
        console.error('Error fetching blog posts:', error);
        res.status(500).json({ error: 'Failed to retrieve blog posts' });
    }
});




  app.get('/api/users/:userId/images', async (req, res) => {
    try {
        const userId = req.params.userId;
        console.log(`Fetching images for userId: ${userId}`);

        // ✅ Fetch user's blogs
        const blogs = await BlogPost.find({ userId });

        if (!blogs.length) {
            console.log("No blogs found for this user.");
            return res.status(404).json({ images: [] });
        }

        // ✅ Extract unique image URLs
        const imageUrls = new Set();
        blogs.forEach(blog => {
            if (Array.isArray(blog.images)) {
                blog.images.forEach(url => imageUrls.add(url));
            }
        });

        console.log("Extracted images:", Array.from(imageUrls));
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
  
      res.json({ message: 'Blog post updated successfully', blog });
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

  // Fetching for the frontend (JSON response)
  app.get('/api/blogs/:id', async (req, res) => {
    try {
        const blog = await BlogPost.findById(req.params.id);
        if (!blog) return res.status(404).json({ message: 'Blog not found' });
        res.json(blog); // For React frontend
    } catch (error) {
        console.error("Error fetching blog:", error);
        res.status(500).json({ message: 'Server error' });
    }
  });


  app.get('/blog-post/:slugAndId', async (req, res) => {
    const userAgent = req.headers['user-agent'] || '';
    const isBot = botUserAgents.some((botRegex) => botRegex.test(userAgent));
  
    const { slugAndId } = req.params;
    const blogId = slugAndId.split('-').pop(); // Extract ID from slug
  
    try {
      console.log("Is Bot:", isBot);
      console.log("User-Agent:", userAgent);
      const blog = await BlogPost.findById(blogId);
      if (!blog) throw new Error('Blog not found');
  
      if (isBot) {
        // Serve pre-rendered HTML to bots
        const html = `
          <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <meta property="og:title" content="${blog.title}" />
            <meta property="og:description" content="${stripHtml(blog.seoDescription || '')}" />
            <meta property="og:image" content="${blog.images?.[0]?.url || 'https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/logo512.png?alt=media&token=cbfa42e0-0226-4eec-8d5c-450f8bee1cbb'}" />
            <meta property="og:url" content="https://greenbooks.co.ke/blog-post/${slugAndId}" />
            <meta property="og:type" content="article" />
            <link rel="canonical" href="https://greenbooks.co.ke/blog-post/${slugAndId}" />
            <title>${blog.title}</title>
          </head>
          <body>
            <h1>${blog.title}</h1>
            <p>${stripHtml(blog.seoDescription || '')}</p>
            <p>This is a preview page for crawlers.</p>
          </body>
          </html>
        `;
        res.set('Cache-Control', 'public, max-age=600, s-maxage=1200');
        res.status(200).send(html);
      } else {
        // Serve the normal index.html (React app)
        res.sendFile(path.join(__dirname, 'build', 'index.html'));
      }
    } catch (error) {
      console.error('Error:', error);
      res.status(500).send('Something went wrong.');
    }
  });

  function stripHtml(html) {
    return html.replace(/<[^>]+>/g, '').substring(0, 200); // Clean & truncate
  }
  
  
  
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

  req.session.codeVerifier = codeVerifier;
  req.session.state = req.sessionID;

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


// Step 2:Accept Firebase credential from frontend
app.get("/auth/twitter/callback", async (req, res) => {
  const { credential } = req.query; // Firebase token

  try {
    // Verify Firebase Token
    const decodedToken = await admin.auth().verifyIdToken(credential);
    const { uid: twitterId, name, picture } = decodedToken;

    // Get email (if available)
    const userRecord = await admin.auth().getUser(twitterId);
    let email = userRecord.email || null;
    if (!email) {
      const providerEmail = userRecord.providerData.find(
        (provider) => provider.email
      );
      email = providerEmail ? providerEmail.email : null;
    }

    const userEmail = email || "No email provided yet.";

    // Check if a user with this email OR Twitter ID already exists
    let user = await User.findOne({ $or: [{ twitterId }, { email: userEmail }] });

    if (!user) {
      // Create a new user only if one does not exist
      user = new User({
        name,
        email: userEmail,
        username: decodedToken.firebase.sign_in_provider === "twitter.com" ? decodedToken.screen_name : "",
        twitterId,
        isVerified: true,
        picture: picture || "https://via.placeholder.com/150",
      });

      await user.save();
      const generalData = await GeneralData.findOne({}) || new GeneralData();
      await generalData.incrementUserCount();
    } else {
      console.log("✅ User already exists. Proceeding to login.");
    }

    // Generate JWT Token
    const token = jwt.sign(
      { userId: user._id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(200).json({ token });
  } catch (error) {
    console.error("❌ Twitter Firebase Auth Error:", error);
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
    if (!credential) {
      return res.status(400).json({ message: "ID Token is required" });
    }
    try {
      // Verify the Google token   
      const decodedToken = await admin.auth().verifyIdToken(credential);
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
      if (pictureUrl){
        user.profile = pictureUrl;
      }
  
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
  // app.post('/auth/google', async (req, res) => {
  //   const { credential } = req.body;
  
  //   try {
  //     // Verify the token using the Google OAuth2 client
  //     const ticket = await client.verifyIdToken({
  //       idToken: credential,
  //       audience: GOOGLE_CLIENT_ID, 
  //     });
  //     const payload = ticket.getPayload();
  
  //     // Find or create a user in MongoDB
  //     let user = await User.findOne({ googleId: payload.sub });
  //     if (!user) {
  //       user = await User.create({
  //         googleId: payload.sub,
  //         name: payload.name,
  //         email: payload.email,
  //         picture: payload.picture,
  //       });
  //     }
  
  //     // Generate JWT token for the user
  //     const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '1h' });
  
  //     // Set JWT token in a cookie (or use localStorage on the client-side)
  //     res.cookie('token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production' });
  
  //     res.json({ success: true, message: 'User signed in', token });
  //   } catch (error) {
  //     console.error(error);
  //     res.status(500).json({ success: false, message: 'Authentication failed' });
  //   }
  // });
  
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

// ✅ API to Raise or Lower Hand
app.post("/api/lectures/:lectureId/raise-hand", async (req, res) => {
  const { lectureId } = req.params;
  const { userId, raiseHand } = req.body; // Expecting userId and raiseHand status (true/false)

  try {
      const lecture = await Lecture.findOne({ lectureId });

      if (!lecture) {
          return res.status(404).json({ message: "Lecture not found" });
      }

      // ✅ Update only the user's "handRaised" field
      const updatedParticipants = lecture.participants.map((participant) =>
          participant.userId === userId
              ? { ...participant, handRaised: raiseHand }
              : participant
      );

      lecture.participants = updatedParticipants;
      await lecture.save();

      res.status(200).json({ message: "Hand raise updated", participants: updatedParticipants });
  } catch (error) {
      console.error("Error updating hand raise:", error);
      res.status(500).json({ message: "Server error" });
  }
});

let activePresenters = {};
let lecturerId = null; // Track who started the lecture
let presenterRequests = []; // Store pending requests


// ✅ Request to Present
app.post("/api/lectures/:lectureId/request-present", (req, res) => {
  const { userId, userName } = req.body;

  // Check if user already requested
  if (presenterRequests.some(req => req.userId === userId)) {
      return res.status(400).json({ message: "You've already requested to present." });
  }

  presenterRequests.push({ userId, userName });
  res.status(200).json({ message: "Presentation request sent." });
});

// ✅ Get Pending Requests (For Lecturer)
app.get("/api/lectures/:lectureId/presenter-requests", (req, res) => {
  res.status(200).json({ requests: presenterRequests });
});

// ✅ Approve Presenter (Only Lecturer)
app.post("/api/lectures/:lectureId/approve-present", (req, res) => {
  const { userId } = req.body;

  if (!lecturerId || req.body.lecturerId !== lecturerId) {
      return res.status(403).json({ message: "Only the lecturer can approve presenters." });
  }

  const approvedRequest = presenterRequests.find(req => req.userId === userId);
  if (!approvedRequest) {
      return res.status(404).json({ message: "Request not found." });
  }

  presenterRequests = presenterRequests.filter(req => req.userId !== userId);
  activePresenter = approvedRequest;
  res.status(200).json({ message: `${approvedRequest.userName} is now presenting.` });
});

// ✅ Reject Presenter Request
app.post("/api/lectures/:lectureId/reject-present", (req, res) => {
  const { userId } = req.body;

  if (!lecturerId || req.body.lecturerId !== lecturerId) {
      return res.status(403).json({ message: "Only the lecturer can reject requests." });
  }

  presenterRequests = presenterRequests.filter(req => req.userId !== userId);
  res.status(200).json({ message: "Request denied." });
});

// ✅ Start Presenting
let presenterTimeouts = {}; //Store timeouts per lecture

app.post("/api/lectures/:lectureId/start-presenting", async (req, res) => {
    const { userId, userName, isLecturer } = req.body;
    const { lectureId } = req.params;

    try {
        if (activePresenters[lectureId]) {
            return res.status(400).json({ message: "Someone is already presenting." });
        }

        activePresenters[lectureId] = { userId, userName };

        await Lecture.findOneAndUpdate(
            { _id: lectureId },
            { activePresenter: { userId, userName } },
            { upsert: true, new: true }
        );

        // ✅ Set auto-stop timer
        if (presenterTimeouts[lectureId]) clearTimeout(presenterTimeouts[lectureId]);

        presenterTimeouts[lectureId] = setTimeout(() => {
            console.log(`${userName} reached the 3-minute limit.`);
            delete activePresenters[lectureId]; // ✅ Remove from cache
        }, 10 * 60 * 1000); // 10 minutes

        res.status(200).json({ message: `${userName} is now presenting.` });
    } catch (error) {
        console.error("Error starting presentation:", error);
        res.status(500).json({ message: "Server error." });
    }
});



// ✅ Stop Presenting (Only the Presenter or Lecturer)
app.post("/api/lectures/:lectureId/stop-presenting", async (req, res) => {
  const { userId } = req.body;
  const { lectureId } = req.params;

  if (!activePresenters[lectureId]) {
      return res.status(400).json({ message: "No one is presenting." });
  }

  if (activePresenters[lectureId].userId !== userId && userId !== lecturerId) {
      return res.status(403).json({ message: "Only the presenter or lecturer can stop the presentation." });
  }

  // ✅ Remove from cache
  delete activePresenters[lectureId];

  // ✅ Remove from MongoDB in the background
  Lecture.findOneAndUpdate(
      { _id: lectureId },
      { $unset: { activePresenter: 1 } } // ✅ Removes field
  ).catch(err => console.error("Error removing presenter:", err));

  res.status(200).json({ message: "Presentation stopped." });
});


app.get("/api/lectures/:lectureId/current-presenter", async (req, res) => {
  const { lectureId } = req.params;

  // ✅ Use cache first
  if (activePresenters[lectureId]) {
      return res.status(200).json({ presenter: activePresenters[lectureId] });
  }

  try {
      // ✅ If not in cache, fetch from MongoDB
      const lecture = await Lecture.findOne({ _id: lectureId }, "activePresenter");
      if (lecture && lecture.activePresenter) {
          activePresenters[lectureId] = lecture.activePresenter; // ✅ Cache it
          return res.status(200).json({ presenter: lecture.activePresenter });
      } else {
          return res.status(200).json({ presenter: null });
      }
  } catch (error) {
      console.error("Error fetching presenter:", error);
      res.status(500).json({ message: "Server error." });
  }
});

app.post("/api/mpesa/stkpush", async (req, res) => {
  try {
    let { phoneNumber, amount } = req.body;

    if (!phoneNumber || !amount) {
      return res.status(400).json({ error: "Missing phone number or amount" });
    }

    phoneNumber = phoneNumber.replace(/^0/, "254");

    if (!/^2547\d{8}$/.test(phoneNumber)) {
      return res.status(400).json({ error: "Invalid phone number format" });
    }
    

    const accessToken = await getAccessToken();
    if (!accessToken) {
      return res.status(500).json({ error: "Failed to get access token" });
    }

    const timestamp = moment().format("YYYYMMDDHHmmss");
    const shortcode = "174379";
    const passkey = "bfb279f9aa9b931211b885d54c9f67b2c2d96a3a2f03b2821c3b12eabc1cfd8c";
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");
    const callbackURL = "https://greenbooks.co.ke/api/mpesa/callback"; // Set your actual callback URL

    const payload = {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline", // Use "CustomerBuyGoodsOnline" for Till
      Amount: amount,
      PartyA: phoneNumber,
      PartyB: shortcode,
      PhoneNumber: phoneNumber,
      CallBackURL: callbackURL,
      AccountReference: "GreenBooks",
      TransactionDesc: "Donation to the Green Books Platform Dev Fund.",
    };

    const response = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      payload,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    console.log("STK Push Response:", response.data);
    return res.status(200).json(response.data);

  } catch (error) {
    console.error("STK Push Error:", error);
    return res.status(500).json({ error: "Failed to process payment" });
  }
});


app.post('/api/mpesa/callback', (req, res) => {
  console.log("M-Pesa Callback Data:", req.body);

  const result = req.body.Body.stkCallback;
  
  if (result.ResultCode === 0) {
      const metadata = result.CallbackMetadata;
      console.log("✅ Payment Successful:", metadata);

      // Extract transaction details
      const mpesaReceiptNumber = metadata.Item.find(item => item.Name === "MpesaReceiptNumber")?.Value;
      const phoneNumber = metadata.Item.find(item => item.Name === "PhoneNumber")?.Value;
      const amount = metadata.Item.find(item => item.Name === "Amount")?.Value;

      console.log(`📌 Transaction ID: ${mpesaReceiptNumber}, Amount: KES ${amount}, Phone: ${phoneNumber}`);

      // Store transaction in database
      // await saveTransactionToDB(mpesaReceiptNumber, amount, phoneNumber);
  } else {
      console.error("❌ Payment Failed:", result.ResultDesc);
  }

  res.status(200).send("Callback received");
});

app.get("/api/books/:userId", async (req, res) => {
  try {
    const books = await Book.find({ userId: req.params.userId });
    res.json({ books });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch books" });
  }
});


app.post("/api/books", async (req, res) => {
  const { title, userId } = req.body;

  if (!title || !userId) {
    return res.status(400).json({ error: "Title and userId are required" });
  }

  try {
    const newBook = new Book({ title, userId });
    await newBook.save();
    res.status(201).json(newBook);
  } catch (error) {
    res.status(500).json({ error: "Failed to create book" });
  }
});

//SEO
app.get('/', async (req, res) => {
  const userAgent = req.headers['user-agent'] || '';
  const isBot = botUserAgents.some((botRegex) => botRegex.test(userAgent));

  if (isBot) {
    try {
      // Fetch the latest 5 blog posts
      const latestBlogs = await BlogPost.find().sort({ createdAt: -1 }).limit(5);

      const blogPreviews = latestBlogs.map(blog => {
        const strippedDescription = stripHtml(blog.seoDescription || blog.body || '').slice(0, 160);
        const slug = blog.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const url = `https://greenbooks.co.ke/blog-post/${slug}-${blog._id}`;
        const image = blog.images?.[0]?.url || 'https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/logo512.png?alt=media&token=cbfa42e0-0226-4eec-8d5c-450f8bee1cbb';

        return `
          <article>
            <h2><a href="${url}">${blog.title}</a></h2>
            <p>${strippedDescription}</p>
          </article>
        `;
      }).join('');

      const html = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <meta name="description" content="Green Books – A university library platform to read, write, and publish educational blogs and documents." />
          <meta property="og:title" content="Green Books – Open Knowledge Platform" />
          <meta property="og:description" content="Explore and publish open-source university content, including blogs, lecture notes, and educational materials." />
          <meta property="og:image" content="https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/logo512.png?alt=media&token=cbfa42e0-0226-4eec-8d5c-450f8bee1cbb" />
          <meta property="og:url" content="https://greenbooks.co.ke/" />
          <meta property="og:type" content="website" />
          <link rel="canonical" href="https://greenbooks.co.ke/" />
          <title>Green Books – Open University Library</title>
        </head>
        <body>
          <h1>Green Books – Explore, Learn, Share</h1>
          <p>Welcome to Green Books! Explore our latest educational blog posts:</p>
          ${blogPreviews}
          <p><a href="/library">📚 Visit the Library</a> | <a href="/publisher">✍️ Become a Publisher</a></p>
        </body>
        </html>
      `;

      res.set('Cache-Control', 'public, max-age=600, s-maxage=1200');
      return res.status(200).send(html);

    } catch (error) {
      console.error('Error generating homepage preview for bot:', error);
      return res.status(500).send('Internal Server Error');
    }
  }

  // For humans (React SPA)
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});


app.get('/studio', (req, res) => {
  const userAgent = req.headers['user-agent'] || '';
  const isBot = botUserAgents.some((botRegex) => botRegex.test(userAgent));

  if (isBot) {
    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta property="og:title" content="Green Books Studio - Create Lectures, Screen Recordings & More" />
        <meta property="og:description" content="Create, record, and publish lectures using our online studio. Combine screen recording with documents and build online courses effortlessly." />
        <meta property="og:image" content="https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/logo512.png?alt=media&token=cbfa42e0-0226-4eec-8d5c-450f8bee1cbb" />
        <meta property="og:url" content="https://greenbooks.co.ke/studio" />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://greenbooks.co.ke/studio" />
        <title>Green Books Studio - Online Course & Lecture Creator</title>
      </head>
      <body>
        <h1>Green Books Studio</h1>
        <p>This is an SEO-optimized preview for bots.</p>
      </body>
      </html>
    `;
    return res.status(200).send(html);
  }

  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

app.get('/publisher', (req, res) => {
  const userAgent = req.headers['user-agent'] || '';
  const isBot = botUserAgents.some((botRegex) => botRegex.test(userAgent));

  if (isBot) {
    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta property="og:title" content="Become a Publisher on Green Books" />
        <meta property="og:description" content="Digitize notes, publish academic content, and share knowledge. Earn recognition and contribute to open access education on Green Books." />
        <meta property="og:image" content="https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/logo512.png?alt=media&token=cbfa42e0-0226-4eec-8d5c-450f8bee1cbb" />
        <meta property="og:url" content="https://greenbooks.co.ke/publisher" />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://greenbooks.co.ke/publisher" />
        <title>Publish Academic Content | Green Books</title>
      </head>
      <body>
        <h1>Become a Publisher on Green Books</h1>
        <p>This page is optimized for bots to index Green Books' publishing features.</p>
      </body>
      </html>
    `;
    return res.status(200).send(html);
  }

  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

app.get('/publisher', (req, res) => {
  const userAgent = req.headers['user-agent'] || '';
  const isBot = botUserAgents.some((botRegex) => botRegex.test(userAgent));

  if (isBot) {
    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta property="og:title" content="Become a Publisher on Green Books" />
        <meta property="og:description" content="Digitize notes, publish academic content, and share knowledge. Earn recognition and contribute to open access education on Green Books." />
        <meta property="og:image" content="https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/logo512.png?alt=media&token=cbfa42e0-0226-4eec-8d5c-450f8bee1cbb" />
        <meta property="og:url" content="https://greenbooks.co.ke/publisher" />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://greenbooks.co.ke/publisher" />
        <title>Publish Academic Content | Green Books</title>
      </head>
      <body>
        <h1>Become a Publisher on Green Books</h1>
        <p>This page is optimized for bots to index Green Books' publishing features.</p>
      </body>
      </html>
    `;
    return res.status(200).send(html);
  }

  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});




app.get('*', async (req, res) => {
  try {
    const html = await readFile(path.join(__dirname, 'build', 'index.html'), 'utf-8');
    res.status(200).send(html);
  } catch (err) {
    console.error('SSR Error:', err);
    res.status(500).send('Something went wrong.');
  }
});




setInterval(async () => {
  Object.keys(activePresenters).forEach(async (lectureId) => {
      const lecture = await Lecture.findOne({ _id: lectureId });
      if (!lecture) {
          console.log(`Cleaning up inactive lecture: ${lectureId}`);
          delete activePresenters[lectureId]; // ✅ Remove from cache
      }
  });
}, 60000); // ✅ Every minute


// ✅ Expose Express API for HTTP requests
exports.api = onRequest(app);

