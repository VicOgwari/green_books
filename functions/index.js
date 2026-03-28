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
const { convert } = require('html-to-text');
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
const { User, Document, BlogPost, GeneralData, Lecture, Message, Book, Notification, Chunk, OCRCache } = require("./DocumentSchema");
const { exec } = require("child_process"); // For running shell commands
const fs = require("fs");
const path = require("path");
const os = require("os");
const multer = require("multer"); // For file uploads
const moment = require("moment");
const { getAccessToken } = require("./getAccessToken");
const { sendNotificationToTopic } = require("./notifications"); 
const sendPushNotification = require("./sendPushNotification");





// Initialize Firebase Admin
// const serviceAccount = require("./green-books-21d43-firebase-adminsdk-g2t3p-a777383f74.json");

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FB_PROJECT_ID,
    clientEmail: process.env.FB_CLIENT_EMAIL,
    privateKey: process.env.FB_PRIVATE_KEY.replace(/\\n/g, '\n'),
  }),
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

  let aiCache = null;

  function getAI() {
    if (aiCache) return aiCache;

    const { GoogleGenerativeAI } = require("@google/generative-ai");

    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

    console.log("⚡ Initializing Gemini with VALID models...");

    aiCache = {
      genAI,

      // ✅ USE THIS (confirmed from your API)
      model: genAI.getGenerativeModel({
        model: "gemini-2.5-flash",
      }),

      // ✅ embeddings still correct
      embedModel: genAI.getGenerativeModel({
        model: "gemini-embedding-001",
      }),
    };

    console.log("✅ Gemini initialized with gemini-2.5-flash");

    return aiCache;
  }


  // Transporter for sending verification emails
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER1,
        pass: process.env.EMAIL_PASS1,
    },
  });

  // Send notification to a device token
  const sendNotification = async (token, title, body) => {
    const message = {
      notification: {
        title,
        body,
      },
      token,
    };

    try {
      const response = await admin.messaging().send(message);
      console.log("✅ Successfully sent message:", response);
    } catch (error) {
      console.error("❌ Error sending message:", error);
    }
  };

  // 🔹 Function to upload files to Firebase Storage
  const storage = admin.storage().bucket();

  const uploadToFirebase = async (fileInput) => {
    const fs = require("fs");
    const path = require("path");
    
    try {
      let fileName;
      let uploadOptions;
      let isBuffer = Buffer.isBuffer(fileInput);

      // ========================
      // 🟢 CASE 1: FILE PATH (OLD FLOW)
      // ========================
      if (typeof fileInput === "string") {
        const baseName = path.basename(fileInput);

        fileName = `documents/${Date.now()}_${baseName}`;

        console.log("📁 Uploading from file path:", baseName);

        await storage.upload(fileInput, {
          destination: fileName,
          metadata: { contentType: "application/pdf" },
        });
      }

      // ========================
      // 🟢 CASE 2: BUFFER (NEW FLOW)
      // ========================
      else if (isBuffer) {
        fileName = `documents/${Date.now()}.pdf`;

        console.log("📦 Uploading from buffer...");

        const file = storage.file(fileName);

        await file.save(fileInput, {
          metadata: {
            contentType: "application/pdf",
          },
          resumable: false, // ⚡ faster for small/medium files
        });
      }

      // ========================
      // ❌ INVALID INPUT
      // ========================
      else {
        throw new Error("Invalid file input. Must be file path or Buffer.");
      }

      // ========================
      // 🔗 GET PUBLIC URL
      // ========================
      const file = storage.file(fileName);

      const [url] = await file.getSignedUrl({
        action: "read",
        expires: "01-01-2030",
      });

      console.log(`✅ File uploaded to Firebase: ${url}`);

      return url;

    } catch (error) {
      console.error("❌ Firebase upload error:", error);
      throw error;
    }
  };
  

  function findSentenceBoundary(text, limit) {
    if (limit >= text.length) return text.length;
    const sub = text.slice(0, limit);
    const lastPeriod = sub.lastIndexOf(".");
    const lastExcl = sub.lastIndexOf("!");
    const lastQuest = sub.lastIndexOf("?");

    // Pick the furthest sentence-ending punctuation found
    const bestBreak = Math.max(lastPeriod, lastExcl, lastQuest);
    return bestBreak > 0 ? bestBreak + 1 : limit;
  }

  function createPageAwareChunks(parsedPages, targetCharCount = 6000) {
    const chunks = [];
    let currentChunkText = "";
    let startPage = null;

    parsedPages.forEach((page, index) => {
      const pageText = page.text || "";
      const pageNum = page.pageNum;

      if (startPage === null) startPage = pageNum;

      // If adding this page exceeds the limit
      if ((currentChunkText + pageText).length > targetCharCount) {
        // If currentChunkText is already substantial, push it first
        if (currentChunkText.length > targetCharCount * 0.5) {
          chunks.push({
            startPage,
            endPage: pageNum, // It ends on the page we just encountered
            text: currentChunkText.trim(),
          });
          currentChunkText = pageText + "\n";
          startPage = pageNum;
        } else {
          // Otherwise, combine them and then find a split point
          let combined = currentChunkText + pageText;
          while (combined.length > targetCharCount) {
            let splitIdx = findSentenceBoundary(combined, targetCharCount);
            chunks.push({
              startPage,
              endPage: pageNum,
              text: combined.slice(0, splitIdx).trim(),
            });
            combined = combined.slice(splitIdx).trim();
            startPage = pageNum; // Next sub-chunk starts on the same page
          }
          currentChunkText = combined + "\n";
        }
      } else {
        currentChunkText += pageText + "\n";
      }

      // Final push for the last remaining text
      if (index === parsedPages.length - 1 && currentChunkText.trim()) {
        chunks.push({
          startPage,
          endPage: pageNum,
          text: currentChunkText.trim(),
        });
      }
    });

    return chunks;
  }

 async function embedChunks(chunks) {
    try {
      if (!chunks || chunks.length === 0) return [];
      
      const { embedModel } = getAI();
      console.log(`🧠 Generating batch embeddings for ${chunks.length} chunks...`);

      // Prepare all requests
      const requests = chunks.map(chunk => ({
        content: { role: "user", parts: [{ text: chunk.text }] }
      }));

      // Use batchEmbedContents instead of a loop
      const result = await embedModel.batchEmbedContents({
        requests: requests
      });

      // Map the results back to your chunk objects
      if (result.embeddings) {
        return chunks.map((chunk, i) => ({
          ...chunk,
          embedding: result.embeddings[i].values // Accessing the vector values
        }));
      }

      throw new Error("No embeddings returned from Google API");

    } catch (err) {
      console.error("❌ Embedding generation failed:", err.message);
      // Return chunks with empty embeddings so the main process can at least save the text
      return chunks.map(chunk => ({ ...chunk, embedding: [] }));
    }
  }


  async function addFooterToPDF(inputBuffer, options = {}) {
    const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
    const QRCode = require('qrcode');

    try {
      const {
        footerText = "GreenBooks | Get more notes at greenbooks.co.ke",
        fontSize = 10,
        opacity = 0.8, // Increased for better visibility
        marginBottom = 25,
        addQR = true,
        qrUrl = "https://greenbooks.co.ke",
      } = options;

      const pdfDoc = await PDFDocument.load(inputBuffer);
      const pages = pdfDoc.getPages();
      
      // Use standard fonts - avoid emojis in footerText as standard fonts don't support them
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      // Generate QR once
      let qrImage = null;
      if (addQR) {
        const qrDataUrl = await QRCode.toDataURL(qrUrl);
        const qrImageBytes = Buffer.from(qrDataUrl.split(',')[1], 'base64');
        qrImage = await pdfDoc.embedPng(qrImageBytes);
      }

      for (const page of pages) {
        const { width, height } = page.getSize();

        // 1. Text Sanitization: Standard PDF fonts CANNOT render emojis (like 📘).
        // If 'sanitizeText' was stripping everything or failing, that's why it was blank.
        const safeFooter = footerText.replace(/[^\x00-\x7F]/g, ""); 
        
        const textWidth = font.widthOfTextAtSize(safeFooter, fontSize);
        const textX = (width - textWidth) / 2;

        // 2. Draw a white background strip (Optional but recommended)
        // This ensures the footer is readable even if the PDF has bottom-aligned content.
        page.drawRectangle({
          x: 0,
          y: 0,
          width: width,
          height: marginBottom + 20,
          color: rgb(1, 1, 1),
          opacity: 0.9,
        });

        // 3. Draw footer text
        page.drawText(safeFooter, {
          x: textX,
          y: marginBottom,
          size: fontSize,
          font,
          color: rgb(0, 0, 0), // Pure black for testing visibility
          opacity: opacity,
        });

        // 4. Draw QR code
        if (qrImage) {
          const qrSize = 35;
          page.drawImage(qrImage, {
            x: width - qrSize - 20,
            y: marginBottom - 5,
            width: qrSize,
            height: qrSize,
            opacity: 1,
          });
        }
      }

      // Return the bytes
      const modifiedPdfBytes = await pdfDoc.save();
      return Buffer.from(modifiedPdfBytes);

    } catch (err) {
      console.error("❌ Footer injection failed:", err);
      throw err;
    }
  }

  function normalizeText(text) {
    return text
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function extractLines(parsedPages) {
    return parsedPages.map(page => {
      const lines = page.text.split("\n")
        .map(l => normalizeText(l))
        .filter(l => l.length > 5);

      return {
        pageNum: page.pageNum,
        lines
      };
    });
  }

  function findRepeatedLines(pages) {
    const lineCount = new Map();

    pages.forEach(p => {
      const uniqueLines = new Set(p.lines);

      uniqueLines.forEach(line => {
        lineCount.set(line, (lineCount.get(line) || 0) + 1);
      });
    });

    return lineCount;
  }

  function isLikelyWatermark(line, count, totalPages) {
    const frequency = count / totalPages;

    const hasContact =
      /\b(\+?\d{7,}|\d{3,}[-\s]\d{3,}|@|www\.|http)/i.test(line);

    const hasSpamWords =
      /(contact|call|whatsapp|email|tel|phone)/i.test(line);

    const isShort = line.length < 120;

    const isFrequent = frequency > 0.6;

    return isFrequent && (hasContact || hasSpamWords || isShort);
  }

  function isProtected(line) {
    return (
      /(university|department|course|author|lecture|chapter|introduction|reference)/i.test(line)
    );
  }

  function removeWatermarks(parsedPages) {
    const pages = extractLines(parsedPages);
    const lineCounts = findRepeatedLines(pages);
    const totalPages = parsedPages.length;

    const suspiciousLines = new Set();

    for (let [line, count] of lineCounts.entries()) {
      if (isLikelyWatermark(line, count, totalPages) && !isProtected(line)) {
        suspiciousLines.add(line);
      }
    }

    console.log("🧹 Watermark candidates:", suspiciousLines.size);

    return parsedPages.map(page => {
      const cleanedLines = page.text
        .split("\n")
        .filter(line => {
          const normalized = normalizeText(line);
          return !suspiciousLines.has(normalized);
        });

      return {
        ...page,
        text: cleanedLines.join("\n")
      };
    });
  }


 
  app.use(express.json());
  app.use(cookieParser());
  const allowedOrigins = [
    "http://localhost:3000",
    "https://green-books-21d43.web.app",
    "https://www.greenbooks.co.ke",
    "https://greenbooks.co.ke"
  ];

  app.use(cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        console.warn(`CORS blocked request from: ${origin}`);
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
  //       useDefaults: true,
  //       directives: {
  //         defaultSrc: ["'self'"],
  //         scriptSrc: [
  //           "'self'",
  //           "https://www.gstatic.com",            // Firebase scripts
  //           "https://www.gstatic.com/firebasejs/", 
  //           "https://www.googletagmanager.com",
  //           "https://www.google-analytics.com"
  //         ],
  //         connectSrc: [
  //           "'self'",
  //           "https://fcmregistrations.googleapis.com", // 🔑 FCM token exchange
  //           "https://firebaseinstallations.googleapis.com",
  //           "https://securetoken.googleapis.com",      // Firebase auth
  //           "https://identitytoolkit.googleapis.com",  // Firebase identity
  //           "https://firebasestorage.googleapis.com",  // Storage
  //           "https://*.firebaseio.com",                // Database
  //           "https://www.googleapis.com"
  //         ],
  //         imgSrc: [
  //           "'self'",
  //           "data:",
  //           "https://www.google-analytics.com",
  //           "https://www.googletagmanager.com"
  //         ],
  //         styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
  //         fontSrc: ["'self'", "https://fonts.gstatic.com"],
  //         workerSrc: ["'self'", "blob:"],              // ✅ Allow service worker
  //         childSrc: ["'self'", "blob:"],
  //         manifestSrc: ["'self'"],
  //       },
  //     },
  //   })
  // );

  app.use(
    express.static(path.resolve(__dirname, ".", "dist"), { maxAge: "30d" })
  );
  
  app.use(express.static(path.join(__dirname, 'public')));

  let isConnected = false;

  async function connectDB() {
    if (!isConnected) {
      await mongoose.connect(process.env.MONGO_URI);
      isConnected = true;
      console.log("✅ MongoDB Connected!");
    }
  }
  // // MongoDB Connection
  // mongoose
  // .connect(process.env.MONGO_URI, {
  //   useNewUrlParser: true,
  //   useUnifiedTopology: true,
  // })
  // .then(() => console.log("✅ MongoDB Connected!"))
  // .catch((err) => {
  //   console.error("❌ MongoDB connection failed", err);
  //   process.exit(1); // exit if DB fails
  // });

  // app.use(async (req, res, next) => {
  //   try {
  //     await connectToDatabase(process.env.MONGO_URI);
  //     next();
  //   } catch (err) {
  //     res.status(500).json({ error: "Database connection failed" });
  //   }
  // });
  

 
  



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
    /x-bot/i, 
    /curl/i, 
    /wget/i,
    /whatsapp/i,
    /pinterestbot/i,
    /google-inspectiontool/i, 
    /google-structured-data-testing-tool/i, 
    /semrushbot/i,
    /ahrefsbot/i,
  ];

  app.post('/api/documents', async (req, res) => {
    await connectDB(); // ✅ ALWAYS FIRST

    const {
      title, description, parsedText, publisherId, publisher, institution,
      fileHash, fileUrl, school, department, levels,
      isTestPaper, isCourseContent, backgroundColor,
      coverArt, type, chunks
    } = req.body;

    try {
      console.log("📥 Incoming document:", title);

      // 🔹 Save document
      const newDocument = new Document({
        title,
        description,
        parsedText,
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
      console.log("✅ Document saved:", newDocument._id);

      // 🔹 Handle chunks + embeddings
      if (chunks && chunks.length > 0) {
        console.log(`📦 Processing ${chunks.length} chunks...`);

        let processedChunks = chunks;

        // ✅ Generate embeddings ONLY ONCE (outside loop)
        if (!chunks[0]?.embedding || chunks[0].embedding.length === 0) {
          console.log("⚡ Embeddings missing, generating now...");
          processedChunks = await embedChunks(chunks);
        } else {
          console.log("✅ Embeddings already present");
        }

        // ✅ Now map safely
        const chunkDocs = processedChunks.map((c, i) => {
          if (!c.embedding || c.embedding.length === 0) {
            console.error(`❌ Missing embedding after processing at chunk ${i}`);
            throw new Error(`Embedding missing at chunk ${i}`);
          }

          return {
            docId: newDocument._id,
            index: i,
            startPage: c.startPage,
            endPage: c.endPage,
            text: c.text,
            embedding: c.embedding, // ✅ correct field
          };
        });

        await Chunk.insertMany(chunkDocs);
        console.log("✅ Chunks saved with embeddings");
      } else {
        console.warn("⚠️ No chunks received");
      }

      // 🔹 Update global stats
      let generalData = await GeneralData.findOne({});
      if (!generalData) {
        console.log("⚡ Initializing GeneralData...");
        generalData = new GeneralData();
        await generalData.save();
      }

      await generalData.incrementBookCount();
      await generalData.incrementBooksBySchool(school);

      // 🔹 Update user
      const user = await User.findById(publisherId);

      if (!user) {
        console.error("❌ User not found:", publisherId);
        return res.status(404).json({ message: 'User not found' });
      }

      const activityEntry = {
        title: newDocument.title,
        fileUrl: newDocument.fileUrl,
        documentId: newDocument._id,
        date: new Date(),
      };

      user.recentActivity.push(activityEntry);
      user.documentsContributed = (user.documentsContributed || 0) + 1;

      await user.save();
      console.log("✅ User updated");

      // 🔹 SUCCESS RESPONSE
      res.status(201).json({
        _id: newDocument._id,
        message: 'Document saved successfully'
      });

    } catch (error) {
      console.error("❌ Error saving document:", error);

      res.status(500).json({
        message: 'Error saving document metadata',
        error: error.message
      });
    }
  });
    
  // Endpoint to check for duplicate files by hash
  app.get('/api/check-duplicate', async (req, res) => {
    await connectDB();
    const { fileHash } = req.query;

    if (!fileHash) {
      return res.status(400).json({ error: 'File hash is required' });
    }

    try {
      const duplicate = await Document.findOne({ fileHash });

      if (duplicate) {
        // Return relevant data like _id, title, or fileUrl
        return res.json({
          duplicate: true,
          documentId: duplicate._id,
          title: duplicate.title,
          fileUrl: duplicate.fileUrl, // Optional
        });
      } else {
        return res.json({ duplicate: false });
      }
    } catch (error) {
      console.error('❌ Error checking for duplicate file:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  });

 
  app.get('/api/fetch-general', async(req, res) => {
    await connectDB();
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
    await connectDB();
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
  
  // app.get('/api/documents/:id', async (req, res) => {
  //   try {
  //     const document = await Document.findById(req.params.id);

  //     if (!document) {
  //       return res.status(404).json({ message: 'Document not found.' });
  //     }

  //     res.json(document); // Send back the document dataz
  //   } catch (error) {
  //     console.error("Error fetching document:", error);
  //     res.status(500).json({ message: 'Server error' });
  //   }
  // });

  app.get('/document/:slugAndId', async (req, res) => {
    await connectDB();
    const userAgent = req.headers['user-agent'] || '';
    const isBot = botUserAgents.some((botRegex) => botRegex.test(userAgent));
    const { slugAndId } = req.params;
    const id = slugAndId.split('-').pop();

    try {
      const document = await Document.findById(id);
      if (!document) throw new Error('Document not found');

      if (isBot) {
        console.log("🤖 Bot detected, serving SSR HTML");

        // 1️⃣ Fetch chunks with AI responses
        const chunks = await Chunk.find({ docId: id }).sort({ index: 1 });

        const chunkTexts = chunks.map(c => {
          let base = `<h3>Section ${c.index + 1} (Pages ${c.startPage || "?"}-${c.endPage || "?"})</h3>`;
          base += `<p>${c.text}</p>`;
          if (c.aiResponse && c.aiResponse.trim() !== "") {
            base += `<div><strong>AI Notes:</strong><p>${c.aiResponse}</p></div>`;
          }
          return base;
        }).join("\n");

        // 2️⃣ Educational metadata
        const school = document.school || "Unknown School";
        const department = document.department || "General Department";
        const levels = (document.levels || []).join(", ");
        const type = document.isTestPaper ? "Test Paper" : (document.isCourseContent ? "Course Content" : "Book");

        // 3️⃣ Schema.org structured data
        const structuredData = `
          <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@type": "Book",
            "name": "${document.title}",
            "description": "${(document.description || "").replace(/"/g, "'")}",
            "author": {
              "@type": "Person",
              "name": "${document.publisher || "GreenBooks Publisher"}"
            },
            "educationalAlignment": {
              "@type": "EducationalAlignment",
              "alignmentType": "educationalLevel",
              "targetName": "${levels}"
            },
            "inLanguage": "en",
            "educationalUse": "${type}",
            "publisher": {
              "@type": "CollegeOrUniversity",
              "name": "${document.institution || "GreenBooks University"}",
              "department": "${department}",
              "subOrganization": {
                "@type": "CollegeOrUniversity",
                "name": "${school}"
              }
            },
            "datePublished": "${document.createdAt || new Date().toISOString()}",
            "image": "${document.coverArt || "https://greenbooks.co.ke/logo.png"}"
          }
          </script>
        `;

        // 4️⃣ Build bot-facing HTML (like blog SSR)
        const html = `
          <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <meta name="robots" content="index, follow">

            <title>${document.title}</title>
            <meta name="description" content="${(document.description || "").substring(0, 160)}" />

            <!-- Open Graph -->
            <meta property="og:title" content="${document.title}" />
            <meta property="og:description" content="${document.description || ""}" />
            <meta property="og:image" content="${document.coverArt || "https://greenbooks.co.ke/logo.png"}" />
            <meta property="og:url" content="https://greenbooks.co.ke/document/${slugAndId}" />
            <meta property="og:type" content="book" />

            <!-- Extra SEO context -->
            <meta name="school" content="${school}" />
            <meta name="department" content="${department}" />
            <meta name="levels" content="${levels}" />
            <meta name="document-type" content="${type}" />

            <link rel="canonical" href="https://greenbooks.co.ke/document/${slugAndId}" />

            ${structuredData}
          </head>
          <body>
            <h1>${document.title}</h1>
            <p><em>${document.description || ""}</em></p>
            <p><strong>School:</strong> ${school}</p>
            <p><strong>Department:</strong> ${department}</p>
            <p><strong>Levels:</strong> ${levels}</p>
            <p><strong>Type:</strong> ${type}</p>

            <h2>Document Content</h2>
            ${chunkTexts}
          </body>
          </html>
        `;

        res.set('Cache-Control', 'public, max-age=600, s-maxage=1200');
        res.status(200).send(html);
      }

      // 👉 always serve React app shell for humans
      res.sendFile(path.join(__dirname, 'build', 'index.html'));
    } catch (error) {
      console.error('❌ Document SSR Error:', error);
      res.status(500).send('Something went wrong.');
    }
  });


  app.get('/api/documents/:id', async (req, res) => {
    await connectDB();
    try {
      const document = await Document.findById(req.params.id);
      if (!document) return res.status(404).json({ error: 'Not found' });
      res.json(document);
    } catch (err) {
      console.error("❌ API fetch error:", err);
      res.status(500).json({ error: 'Failed to load document' });
    }
  });


  // Get all chunks for a document
  app.get("/api/documents/:id/chunks", async (req, res) => {
    await connectDB();
    try {
      const { id } = req.params;
      const chunks = await Chunk.find({ docId: id }).sort({ index: 1 });
      res.json({ chunks });
    } catch (err) {
      console.error("❌ Error fetching chunks:", err);
      res.status(500).json({ error: "Failed to fetch chunks" });
    }
  });

  app.patch('/api/documents/:id/view', async (req, res) => {
    await connectDB();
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

  app.patch('/api/documents/:id/download', async (req, res) => {
    await connectDB();
    const { id } = req.params;

    try {
      const document = await Document.findById(id);
      if (!document) {
        return res.status(404).json({ message: 'Document not found' });
      }

      document.downloadsCount += 1;
      await document.save();

      res.json({ downloadsCount: document.downloadsCount });
    } catch (error) {
      console.error('Error updating download count:', error);
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post('/api/documents/:documentId/comments', async(req, res) => {
    await connectDB();  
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
  
  // app.get('/api/blogs', async (req, res) => {
  //   try {
  //     // Fetch all blogs from the database
  //     const blogs = await BlogPost.find({ finalized: true });
  //     // const publishedBlogs = await Blog.find({ isPublished: true }).exec();

  //     // Send the list of blogs back as a JSON response
  //     res.status(200).json(blogs);
  //   } catch (error) {
  //     console.error('Error fetching blog posts:', error);
  //     res.status(500).json({ error: 'Failed to retrieve blog posts' });
  //   }
  // });

  // ✅ Updated: /api/blogs
  
  app.get('/api/blogs', async (req, res) => {
    await connectDB();
    try {
      const { limit = 10, skip = 0, category, subCategory, trending } = req.query;
      const filter = { finalized: true };

      // category filter
      if (category) filter.category = category;
      // subcategory filter
      if (subCategory) filter.subCategory = subCategory;
      // trending filter (views > 100)
      if (trending === "true") filter.viewCount = { $gt: 100 };

      const blogs = await BlogPost.find(filter)
        .select('title seoDescription author images createdAt slug viewCount likeCount dislikeCount comments bookId bookTitle category subCategory content')
        .sort({ createdAt: -1 })
        .skip(Number(skip))
        .limit(Number(limit));

      const total = await BlogPost.countDocuments(filter);
      res.status(200).json({ blogs, total });
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      res.status(500).json({ error: 'Failed to retrieve blog posts' });
    }
  });



  // GET /api/blogs-paginated?page=1&limit=10
  app.get('/api/blogs-paginated', async (req, res) => {
    await connectDB();
    try {
      const page = parseInt(req.query.page || "1", 10);
      const limit = parseInt(req.query.limit || "10", 10);
      const skip = (page - 1) * limit;

      const [blogs, total] = await Promise.all([
        BlogPost.find({ finalized: true })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        BlogPost.countDocuments({ finalized: true })
      ]);

      res.json({
        blogs,
        total,
        currentPage: page,
        totalPages: Math.ceil(total / limit)
      });
    } catch (error) {
      console.error("Error fetching paginated blogs:", error);
      res.status(500).json({ error: "Failed to fetch paginated blogs." });
    }
  });

  
  app.get('/api/all-blogs', async (req, res) => {
    await connectDB();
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

  // Fetch blogs by category (for "similar posts")
  // GET /api/blogs/similar?category=xyz&exclude=12345
  app.get("/api/blogs/similar", async (req, res) => {
    await connectDB();
    try {
      const { category, exclude } = req.query;

      if (!category) {
        return res.status(400).json({ error: "Category is required" });
      }

      const query = { category };
      if (exclude) {
        query._id = { $ne: exclude }; // Exclude current blog
      }

      const similarPosts = await BlogPost.find(query).limit(5); // limit optional
      res.json(similarPosts);
    } catch (err) {
      console.error("Error fetching similar posts:", err);
      res.status(500).json({ error: "Failed to fetch similar posts" });
    }
  });

  app.get('/api/users/:userId/images', async (req, res) => {
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
    const userAgent = req.headers['user-agent'] || '';
    const isBot = botUserAgents.some((botRegex) => botRegex.test(userAgent));
  
    const { slugAndId } = req.params;
    const blogId = slugAndId.split('-').pop(); // Extract ID from slug
  
    try {

      const blog = await BlogPost.findById(blogId);
      if (!blog) throw new Error('Blog not found');
  
      if (isBot) {
        // Serve pre-rendered HTML to bots
        const structuredData = `
        <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            "headline": "${blog.title}",
            "description": "${stripHtml(blog.seoDescription || '')}",
            "datePublished": "${blog.createdAt || new Date().toISOString()}",
            "author": {
              "@type": "Person",
              "name": "${blog.author || 'GreenBooks Team'}"
            },
            "image": "${blog.images?.[0]?.url || 'https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/logo512.png?alt=media&token=cbfa42e0-0226-4eec-8d5c-450f8bee1cbb'}"
          }
        </script>
      `;
        const html = `
          <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <meta name="robots" content="index, follow">
            <meta property="og:title" content="${blog.title}" />
            <meta property="og:description" content="${stripHtml(blog.seoDescription || '')}" />
            <meta property="og:image" content="${blog.images?.[0]?.url || 'https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/logo512.png?alt=media&token=cbfa42e0-0226-4eec-8d5c-450f8bee1cbb'}" />
            <meta property="og:url" content="https://greenbooks.co.ke/blog-post/${slugAndId}" />
            <meta property="og:type" content="article" />
            <link rel="canonical" href="https://greenbooks.co.ke/blog-post/${slugAndId}" />
            ${structuredData}
            <title>${blog.title}</title>
          </head>
          <body>
            <h1>${blog.title}</h1>
            <p>${stripHtml(blog.seoDescription || '')}</p>
            <div>${blog.content}</div>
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
app.get("/auth/twitter", async (req, res) => {
  await connectDB();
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
  await connectDB();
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
app.get("/auth/logout", async (req, res) => {
  await connectDB();
  req.session.destroy();
  res.send("Logged out.");
});


// POST /auth/login
app.post("/auth/login", async (req, res) => {
  await connectDB();
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    if (!user.isVerified) {
      return res.status(400).json({ message: "Please verify your email before logging in" });
    }

    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({ token, user });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Error during login", error });
  }
});

app.post('/auth/signup', async (req, res) => {
  await connectDB();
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
    const verificationUrl = `http://greenbooks.co.ke/verify-email/${emailToken}`;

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
  await connectDB();
  const { credential } = req.body;
  if (!credential) {
    return res.status(400).json({ message: "ID Token is required" });
  }

  try {
    // Verify the Google token
    const decodedToken = await admin.auth().verifyIdToken(credential);
    const { email, name, email_verified, sub: googleId, picture } = decodedToken;

    if (!email_verified) {
      return res.status(400).json({ message: 'Google email is not verified' });
    }

    // 🔹 Load GeneralData once
    let gd = await GeneralData.findOne({});
    if (!gd) {
      gd = new GeneralData({ emailList: [] });
    }

    // Check if user exists
    let user = await User.findOne({ email });
    if (!user) {
      // 🆕 Create new user
      user = new User({
        email,
        name,
        googleId,
        isVerified: true,
        picture,
      });
      await user.save();

      // Increment user count
      await gd.incrementUserCount();
    }

    // Ensure email is in emailList (new or existing user)
    if (!gd.emailList.includes(email)) {
      gd.emailList.push(email);
      await gd.save();
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(200).json({ token, message: 'Google login successful' });

  } catch (error) {
    console.error('Error during Google sign-in:', error);
    res.status(500).json({ message: 'Error during Google sign-in', error });
  }
});

app.post('/api/edit-profile', async (req, res) => {
  await connectDB();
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

app.post('/api/general-data/increment-install', async (req, res) => {
  await connectDB();
  try {
    const { userId } = req.body; // Get user ID from request body
    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    let data = await GeneralData.findOne();
    if (!data) data = new GeneralData();

    // Check if this user has already installed
    if (!data.installedUsers.includes(userId)) {
      data.installedUsers.push(userId);
      data.installCount += 1;
      await data.save();
      return res.status(200).json({ message: "Install recorded" });
    } else {
      return res.status(200).json({ message: "User already recorded as installed" });
    }
  } catch (err) {
    console.error("Install tracking error:", err);
    return res.status(500).json({ message: "Failed to record install" });
  }
});

app.get('/verify-email/:token', async (req, res) => {
  await connectDB();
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
    await connectDB();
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
  app.get('/auth/verify', async (req, res) => {
    await connectDB();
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
    await connectDB();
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


  // Get followers
  app.get("/api/users/:id/followers", async (req, res) => {
    await connectDB();
    const user = await User.findById(req.params.id).populate("followers");
    res.json({ users: user.followers });
  });

  // Get following
  app.get("/api/users/:id/following", async (req, res) => {
    await connectDB();
    const user = await User.findById(req.params.id).populate("following");
    res.json({ users: user.following });
  });
  
  
  // Toggle follow
  app.post("/api/users/:id/follow", async (req, res) => {
    await connectDB();
    try {
      const targetUserId = req.params.id; // The user being followed/unfollowed
      const currentUserId = req.body.currentUserId;
      const fcmToken = req.body.fcmToken;

      if (targetUserId === currentUserId) {
        return res.status(400).json({ message: "You cannot follow yourself." });
      }

      const targetUser = await User.findById(targetUserId);
      const currentUser = await User.findById(currentUserId);

      if (!targetUser || !currentUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const isFollowing = currentUser.following.includes(targetUserId);

      if (isFollowing) {
        // Unfollow
        currentUser.following.pull(targetUserId);
        targetUser.followers.pull(currentUserId);

         // Unsubscribe from target user’s UID topic
        if (fcmToken) {
          await admin.messaging().unsubscribeFromTopic([fcmToken], `user_${targetUserId}`);
          console.log(`✅ ${currentUser.name} unsubscribed from user_${targetUserId}`);
        }
      } else {
        // Follow
        currentUser.following.push(targetUserId);
        targetUser.followers.push(currentUserId);

        await Notification.create({
          recipient: targetUser._id, // user B
          sender: currentUser._id,   // user A
          type: "follow",
          message: `${currentUser.name} started following you.`,
        });

        // Subscribe to target user’s UID topic
        if (fcmToken) {
          await admin.messaging().subscribeToTopic([fcmToken], `user_${targetUserId}`);
          console.log(`✅ ${currentUser.name} subscribed to user_${targetUserId}`);
        }

        if (targetUser.fcmTokens.length > 0) {
          await sendPushNotification(
            targetUser._id,
            targetUser.fcmTokens,
            {
              title: "New Follower 🎉",
              body: `${currentUser.name} started following you.`,
              click_action: `https://greenbooks.co.ke/profile/${currentUser._id}`
            }
          );
        } 

        const mailOptions = {
            from: 'ovogwari@gmail.com',
            to: targetUser.email,
            subject: 'New Follower 🎉',
            text: `${currentUser.name} started following you. Find out more:https://greenbooks.co.ke/profile/${currentUser._id}`,
          };
      
          transporter.sendMail(mailOptions, (error, info) => {
            if (error) {
              console.error("❌ Error sending email:", error); // just log, don't res.json
            } else {
              console.log("📧 Email sent:", info.response);
            }
          });
      }



      await currentUser.save();
      await targetUser.save();



      res.json({
        isFollowing: !isFollowing,
        followersCount: targetUser.followers.length,
        followingCount: targetUser.following.length
      });
    } catch (err) {
      console.error("❌ Follow toggle failed:", err);
      res.status(500).json({ message: "Server error" });
    }
  });

  
  app.post('/api/documents/:id/support', authenticateUser, async (req, res) => {
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
        from: 'ovogrwari@gmail.com',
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
    await connectDB();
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
  app.post("/api/lectures/:lectureId/request-present", async (req, res) => {
    await connectDB();
    const { userId, userName } = req.body;

    // Check if user already requested
    if (presenterRequests.some(req => req.userId === userId)) {
        return res.status(400).json({ message: "You've already requested to present." });
    }

    presenterRequests.push({ userId, userName });
    res.status(200).json({ message: "Presentation request sent." });
  });

  // ✅ Get Pending Requests (For Lecturer)
  app.get("/api/lectures/:lectureId/presenter-requests", async (req, res) => {
    await connectDB();
    res.status(200).json({ requests: presenterRequests });
  });

  // ✅ Approve Presenter (Only Lecturer)
  app.post("/api/lectures/:lectureId/approve-present", async (req, res) => {
    await connectDB();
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
  app.post("/api/lectures/:lectureId/reject-present", async (req, res) => {
    await connectDB();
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
    await connectDB();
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
  await connectDB();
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
  await connectDB();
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
  await connectDB();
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
    const passkey = "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919";
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");
    const callbackURL = "https://us-central1-green-books-21d43.cloudfunctions.net/api/api/mpesa/callback"; 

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


app.post('/api/mpesa/callback', async (req, res) => {
  await connectDB();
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
  await connectDB();
  try {
    const books = await Book.find({ userId: req.params.userId });
    res.json({ books });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch books" });
  }
});


app.post("/api/books", async (req, res) => {
  await connectDB();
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

//Contact
app.post("/api/contact", async (req, res) => {
  await connectDB();
  const { name, email, whatsapp, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({ error: "Missing fields" });
  }

  try {
    // Send to your preferred destination (e.g., save to MongoDB, send email)
    console.log("📩 Contact Message:", { name, email, whatsapp, message });

    // Simulate success
    res.status(200).json({ message: "Message received" });
  } catch (err) {
    console.error("Contact form error:", err);
    res.status(500).json({ error: "Failed to process message" });
  }
});


//SEO
app.get('/', async (req, res) => {
  await connectDB();
  const userAgent = req.headers['user-agent'] || '';
  const isBot = botUserAgents.some((botRegex) => botRegex.test(userAgent));

  if (isBot) {
    console.log("Is Bot:", isBot);
    console.log("User-Agent:", userAgent);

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
          <meta name="robots" content="index, follow">
          <meta name="description" content="Green Books – A university library platform to read, write, and publish educational blogs and documents." />
          <meta name="robots" content="index, follow">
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


app.get('/studio', async (req, res) => {
  await connectDB();
  const userAgent = req.headers['user-agent'] || '';
  const isBot = botUserAgents.some((botRegex) => botRegex.test(userAgent));

  if (isBot) {
    console.log("Is Bot:", isBot);
    console.log("User-Agent:", userAgent);
    const structuredData = `
      <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          "name": "Green Books Studio - Online Course & Lecture Creator",
          "description": "Create, record, and publish lectures using our online studio. Combine screen recording with documents and build online courses effortlessly.",
          "url": "https://greenbooks.co.ke/studio",
          "mainEntity": {
            "@type": "FAQPage",
            "mainEntity": [
              {
                "@type": "Question",
                "name": "How do I segment my content in Green Books Studio?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Divide your course materials into smaller, focused segments. Each segment can be transformed into individual lectures, making it easier for students to digest and revisit specific topics."
                }
              },
              {
                "@type": "Question",
                "name": "How do I create playlists in Green Books Studio?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Organize your segmented lectures into playlists. This allows you to structure your course in a logical flow, guiding students through the learning process step-by-step."
                }
              },
              {
                "@type": "Question",
                "name": "How do I record and publish lectures in Green Books Studio?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Use our recording tools to capture audio and video, integrate your documents seamlessly, and publish your lectures for students to access anytime, anywhere."
                }
              }
            ]
          }
        }
      </script>
    `;

    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="robots" content="index, follow">
        <meta property="og:title" content="Green Books Studio - Create Lectures, Screen Recordings & More" />
        <meta property="og:description" content="Create, record, and publish lectures using our online studio. Combine screen recording with documents and build online courses effortlessly." />
        <meta property="og:image" content="https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/logo512.png?alt=media&token=cbfa42e0-0226-4eec-8d5c-450f8bee1cbb" />
        <meta property="og:url" content="https://greenbooks.co.ke/studio" />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://greenbooks.co.ke/studio" />
        ${structuredData}
        <title>Green Books Studio - Online Course & Lecture Creator</title>
      </head>
      <body>
        <!-- Studio Overlay -->
        <div class="studio-overlay">
          <h1>Welcome to the Lecture Studio</h1>
          <p>Create high-quality audio-visual lectures with screen sharing. Begin your recording journey today.</p>
        </div>

        <!-- Studio Features -->
        <div class="studio-features">
          <div class="feature-box">
            <p>Capture Screen & Camera</p>
          </div>
          <div class="feature-box">
            <p>Document Viewer for content reference</p>
          </div>
          <div class="feature-box">
            <p>High-Quality Audio</p>
          </div>
        </div>

        <!-- How It Works -->
        <div class="studio-how-it-works">
          <h2>How It Works</h2>
          <div class="how-it-works-steps">
            <div class="step">
              <h3>1. Segment Your Content</h3>
              <p>Divide your course materials into smaller, focused segments. Each segment can be transformed into individual lectures, making it easier for students to digest and revisit specific topics.</p>
            </div>
            <div class="step">
              <h3>2. Create Playlists</h3>
              <p>Organize your segmented lectures into playlists. This allows you to structure your course in a logical flow, guiding students through the learning process step-by-step.</p>
            </div>
            <div class="step">
              <h3>3. Record & Publish</h3>
              <p>Use our recording tools to capture audio and video, integrate your documents seamlessly, and publish your lectures for students to access anytime, anywhere.</p>
            </div>
          </div>
        </div>

        <!-- Accessibility Section -->
        <div class="studio-accessibility">
          <h2>Accessible Anytime, Anywhere</h2>
          <p>Transform your teaching experience and provide your students with flexible, high-quality educational resources. Start creating your lectures today and make knowledge accessible to anyone who seeks it.</p>
        </div>
      </body>
      </html>
    `;

    // Set caching headers (as in your blog post route)
    res.set('Cache-Control', 'public, max-age=600, s-maxage=1200');
    return res.status(200).send(html);
  }

  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

app.get('/publisher', async(req, res) => {
  await connectDB();
  const userAgent = req.headers['user-agent'] || '';
  const isBot = botUserAgents.some((botRegex) => botRegex.test(userAgent));

  if (isBot) {
    console.log("Is Bot:", isBot);
    console.log("User-Agent:", userAgent);

    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="robots" content="index, follow">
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

// Mock data for updatedSchools (replace with actual database fetch)
 const updatedSchools = {
    "Agriculture & Enterprise Development": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Agriculuture.png?alt=media&token=b5d46e53-48d9-44e9-8d4d-a31d35ede1c2",
      bookCount: 0,
      userCount: 0,
    },
    "Applied Human Sciences": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/applied%20human%20sciences.png?alt=media&token=d1d75fc0-4adf-43a4-8159-919fcbe0c45c",
      bookCount: 0,
      userCount: 0,
    },
    "Business": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Business.png?alt=media&token=8ecb41b0-ff0e-48b9-95c1-fb6d20a63e78",
      bookCount: 0,
      userCount: 0,
    },
    "Economics": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Economics.png?alt=media&token=3da2b8bf-28f3-4471-98e9-ac19643ced0e",
      bookCount: 0,
      userCount: 0,
    },
    "Education": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Education.png?alt=media&token=573939c5-57d6-44ff-8c0e-d40c91244d15",
      bookCount: 0,
      userCount: 0,
    },
    "Engineering & Technology": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Engineering%20and%20Technology.png?alt=media&token=ab05dc6f-d17c-4574-ad77-4e0773f1ef46",
      bookCount: 0,
      userCount: 0,
    },
    "Environmental Studies": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Environmental%20Studies.png?alt=media&token=8942bc3a-8499-4c08-afd4-da8ccf78980b",
      bookCount: 0,
      userCount: 0,
    },
    "Hospitality & Tourism": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Hospitality%20and%20Tourism%20Management.png?alt=media&token=046f4125-d099-4b8f-929a-cc7c7ad29dcf",
      bookCount: 0,
      userCount: 0,
    },
    "Humanities & Social Sciences": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Humanities%20%26%20Social%20Sciences.png?alt=media&token=decef3e6-892c-4173-8d86-8f58ed93cf0a",
      bookCount: 0,
      userCount: 0,
    },
    "Law": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Law.png?alt=media&token=c10ecce1-fb45-4641-bc62-4f441053bfcf",
      bookCount: 0,
      userCount: 0,
    },
    "Medicine": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Medicine.png?alt=media&token=99454dee-70d2-45c0-9337-133934a18ca5",
      bookCount: 0,
      userCount: 0,
    },
    "Public Health": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Public%20Health.png?alt=media&token=b51b375e-06b9-451f-9090-d8801bd74506",
      bookCount: 0,
      userCount: 0,
    },
    "Pure & Applied Sciences": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/pure%20and%20applied%20science.webp?alt=media&token=e69a7678-fdb8-4e6d-8008-1408c3b48786",
      bookCount: 0,
      userCount: 0,
    },
    "Visual & Performing Art": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Visual%20and%20Performing%20Arts.png?alt=media&token=d5cca70a-44ac-4c6d-affa-b5ebe1ba612d",
      bookCount: 0,
      userCount: 0,
    },
    "Confucius Institute": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Confucius%20Institute.png?alt=media&token=dd927ba4-4d33-4dfb-8b1f-133dcfaa36d2",
      bookCount: 0,
      userCount: 0,
    },
    "Peace & Security Studies": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Peace%20and%20Security.png?alt=media&token=aa6361d5-92cb-42b3-bfe7-a976e7e12ece",
      bookCount: 0,
      userCount: 0,
    },
    "Creative Arts, Film & Media Studies": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Film%20and%20Media%20studies.png?alt=media&token=2b5b1446-d97c-46a4-ba9b-1643da96be8c",
      bookCount: 0,
      userCount: 0,
    },
    "Architecture": {
      imageSrc: "https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/Architecture.png?alt=media&token=0baa0b3e-8298-4974-828c-d51cacc544ca",
      bookCount: 0,
      userCount: 0,
    },
  };

// Function to escape HTML for safe rendering (for static text)
const escapeHtml = (unsafe) => {
  return unsafe
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/'/g, "'");
};

app.get('/library', async (req, res) => {
  await connectDB();
  const userAgent = req.headers['user-agent'] || '';
  const isBot = botUserAgents.some((botRegex) => botRegex.test(userAgent));

  if (isBot) {
    console.log("Is Bot:", isBot);
    console.log("User-Agent:", userAgent);

    // Structured data (Schema.org) for better SEO
    const structuredData = `
      <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@type": "Library",
          "name": "Green Books University Library",
          "description": "Explore various fields of tertiary education. This is an initiative to make university-level education open source.",
          "url": "https://greenbooks.co.ke/library",
          "hasPart": [
            ${Object.keys(updatedSchools).map((school) => `
              {
                "@type": "Collection",
                "name": "${escapeHtml(school)}",
                "description": "${escapeHtml(school)} collection with ${updatedSchools[school].bookCount} books and ${updatedSchools[school].userCount} users.",
                "image": "${escapeHtml(updatedSchools[school].imageSrc)}"
              }
            `).join(',')}
          ]
        }
      </script>
    `;

    // Generate the school items HTML
    const schoolItemsHtml = Object.keys(updatedSchools).map((school) => `
      <div class="school-item">
        <h3>${escapeHtml(school)}</h3>
        <img src="${escapeHtml(updatedSchools[school].imageSrc)}" alt="${escapeHtml(school)} logo" />
        <p>${updatedSchools[school].bookCount} Books</p>
        <p>${updatedSchools[school].userCount} Users</p>
      </div>
    `).join('');

    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="robots" content="index, follow">
        <meta property="og:title" content="Green Books University Library - Open Source Education" />
        <meta property="og:description" content="Explore various fields of tertiary education. Join the course and begin publishing and acquiring research papers and curriculum modules from this university library today." />
        <meta property="og:image" content="https://firebasestorage.googleapis.com/v0/b/green-books-21d43.appspot.com/o/logo512.png?alt=media&token=cbfa42e0-0226-4eec-8d5c-450f8bee1cbb" />
        <meta property="og:url" content="https://greenbooks.co.ke/library" />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://greenbooks.co.ke/library" />
        ${structuredData}
        <title>Green Books University Library - Open Source Education</title>
        <style>
          .library-container { text-align: center; padding: 20px; }
          .school-items-container { display: flex; flex-wrap: wrap; justify-content: center; gap: 20px; margin-top: 30px; }
          .school-item { width: 200px; text-align: center; }
          .school-item img { max-width: 100%; height: auto; }
        </style>
      </head>
      <body>
        <div class="library-container">
          <h1>University Library</h1>
          <p>Explore various fields of tertiary education. This is an initiative to make university-level education open source. Join the course and begin publishing and acquiring research papers and curriculum modules from this university library today.</p>
          <div class="school-items-container">
            ${schoolItemsHtml}
          </div>
        </div>
      </body>
      </html>
    `;

    // Set caching headers (consistent with previous routes)
    res.set('Cache-Control', 'public, max-age=600, s-maxage=1200');
    return res.status(200).send(html);
  }

  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});


// POST to create short URL
// app.post('/shorten', async (req, res) => {
//   const { longUrl } = req.body;
//   if (!longUrl) return res.status(400).json({ error: 'Missing longUrl' });

//   const shortCode = nanoid(6);
//   const shortUrl = `https://greenbooks.co.ke/ovo/${shortCode}`;

//   await Url.create({ shortCode, longUrl });
//   res.json({ shortUrl });
// });

// GET to redirect to original URL
// app.get('/:code', async (req, res) => {
//   const url = await Url.findOne({ shortCode: req.params.code });
//   if (url) return res.redirect(url.longUrl);
//   res.status(404).send('URL not found');
// });

const slugify = (text) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');


app.get('/sitemap.xml', async (req, res) => {
  await connectDB();
  try {
    const posts = await BlogPost.find().sort({ createdAt: -1 });
    const documents = await Document.find().sort({ createdAt: -1 });

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

    // Static key pages
    const staticRoutes = [
      '/',
      '/library',
      '/studio',
      '/publisher',
      '/blogs',
      '/developer',
      '/privacy-policy',
      '/terms-of-service',
    ];

    staticRoutes.forEach((path) => {
      xml += `<url><loc>https://greenbooks.co.ke${path}</loc><changefreq>weekly</changefreq></url>\n`;
    });

    // Blog posts with slug fallback
    posts.forEach((post) => {
      const slug = slugify(post.title || '');
      const fullPath = `https://greenbooks.co.ke/blog-post/${slug}-${post._id}`;
      xml += `<url>
        <loc>${fullPath}</loc>
        <lastmod>${post.updatedAt?.toISOString() || new Date().toISOString()}</lastmod>
        <changefreq>weekly</changefreq>
      </url>\n`;
    });

    // Documents
    documents.forEach((doc) => {
      const fullPath = `https://greenbooks.co.ke/document/${doc._id}`;
      xml += `<url>
        <loc>${fullPath}</loc>
        <lastmod>${doc.updatedAt?.toISOString() || new Date().toISOString()}</lastmod>
        <changefreq>weekly</changefreq>
      </url>\n`;
    });

    xml += `</urlset>`;

    res.header('Content-Type', 'application/xml');
    res.status(200).send(xml);

  } catch (error) {
    console.error('Error generating sitemap:', error);
    res.status(500).send('Internal Server Error');
  }
});

  // Describe document using Vertex AI
  // app.post('/api/describe-doc', async (req, res) => {
  //   const { fileUrl } = req.body;
  //   if (!fileUrl) return res.status(400).json({ error: 'Missing fileUrl' });

  //   try {
  //     const { fileTypeFromBuffer } = await import('file-type');
  //     const fileRes = await axios.get(fileUrl, { responseType: 'arraybuffer' });
  //     const buffer = fileRes.data;

  //     const type = await fileTypeFromBuffer(buffer);
  //     if (!type || type.mime !== 'application/pdf') {
  //       return res.status(400).json({ error: 'The provided file is not a valid PDF' });
  //     }

  //     const context = { pageTexts: [] };
  //     const parsed = await pdfParse(buffer, {
  //       pagerender: renderPageByText.bind(context),
  //     });

  //     const parsedPages = (context.pageTexts || []).map((text, idx) => ({
  //       pageNum: idx + 1,
  //       text: text.trim(),
  //     }));

  //     const previewText = parsedPages
  //       .slice(0, 3)
  //       .map((p) => p.text)
  //       .join('\n')
  //       .slice(0, 5000);

  //     const result = await model.generateContent({
  //       contents: [{ role: 'user', parts: [{ text: `Summarize this document in 2–3 sentences:\n\n${previewText}` }] }],
  //     });

  //     const summary = result.response?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  //     if (!summary) return res.status(500).json({ error: 'Vertex AI returned no summary' });

  //     // 🔥 chunk right here
  //     const chunks = createPageAwareChunks(parsedPages, 10000);

  //     res.json({
  //       description: summary,
  //       parsedPages,
  //       chunks,  // ✅ include chunks directly
  //       totalPages: parsedPages.length,
  //     });
  //   } catch (err) {
  //     console.error('❌ Error producing PDF description:', err);
  //     res.status(500).json({ error: 'Failed to generate description from PDF' });
  //   }
  // });


// async function extractTextFromImages(buffer) {
//   console.log("🖼️ Running OCR fallback for image-based PDF...");
//   const Tesseract = require("tesseract.js");
//   const convert = fromBuffer(buffer, { density: 150, format: "png", width: 1200, height: 1600 });

//   const numPages = await convert.info().then(info => info.numpages);
//   const ocrPages = [];

//   for (let i = 1; i <= numPages; i++) {
//     console.log(`🔍 OCR: Page ${i} of ${numPages}`);
//     const pageImage = await convert(i);
//     const { data: { text } } = await Tesseract.recognize(pageImage.path, "eng");
//     ocrPages.push({ pageNum: i, text: text.trim() });
//   }

//   return ocrPages;
// }


const computeFileHash = (buffer) =>
  crypto.createHash("sha256").update(buffer).digest("hex");

function cleanText(text) {
  return text
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([a-zA-Z])(\d)/g, "$1 $2")
    .replace(/(\d)([a-zA-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
}
  
function sanitizeText(text) {
  return text.replace(/[^\x00-\xFF]/g, ""); // remove non-WinAnsi chars
}

// app.post("/api/describe-doc", async (req, res) => {
//   await connectDB();

//   const { fileUrl, fileType } = req.body;
//   const { model } = getAI();

//   if (!fileUrl) {
//     console.error("❌ Missing fileUrl");
//     return res.status(400).json({ error: "Missing fileUrl" });
//   }

//   console.log("📥 Describe-doc request:", { fileUrl, fileType });

//   try {
//     // 🔹 Download file
//     console.log("⬇️ Downloading file...");
//     const fileRes = await axios.get(fileUrl, { responseType: "arraybuffer" });
//     const buffer = Buffer.from(fileRes.data);
//     const fileHash = computeFileHash(buffer);
//     console.log("✅ File downloaded. Hash:", fileHash);

//     // 🔹 Check OCR cache
//     const cached = await OCRCache.findOne({ fileHash });

//     if (cached) {
//       console.log("♻️ Using cached OCR result");

//       const cleanedPages = cached.parsedPages.map(p => ({
//         ...p,
//         text: cleanText(p.text)
//       }));

//       const chunks = createPageAwareChunks(cleanedPages, 8000);
//       const embeddedChunks = await embedChunks(chunks);

//       return res.json({
//         description: "Cached document",
//         parsedPages: cleanedPages,
//         totalPages: cached.totalPages,
//         chunks: embeddedChunks,
//       });
//     }

//     let parsedPages = [];
//     let totalPages = 0;

//     // ========================
//     // 📄 FILE PARSING
//     // ========================
//     console.log("📄 Parsing file...");

//     switch (fileType) {

//       // ========================
//       // 🟢 PDF
//       // ========================
//       case "application/pdf": {
//         try {
//           const pdfParse = require("pdf-parse");
//           const data = await pdfParse(buffer);

//           const pageTexts = data.text.split(/\f/).map(t => t.trim());

//           if (pageTexts.some(t => t.length > 30)) {
//             parsedPages = pageTexts.map((text, i) => ({
//               pageNum: i + 1,
//               text
//             }));
//             totalPages = parsedPages.length;

//             console.log("✅ PDF parsed (text mode)");
//             break;
//           }
//         } catch (err) {
//           console.warn("⚠️ pdf-parse failed, switching to OCR...");
//         }

//         // 🔹 OCR fallback
//         console.log("🔍 Running OCR (slow)...");
//         const Tesseract = require("tesseract.js");
//         const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.js");

//         const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;

//         for (let i = 1; i <= pdf.numPages; i++) {
//           console.log(`🔍 OCR page ${i}/${pdf.numPages}`);

//           const page = await pdf.getPage(i);
//           const viewport = page.getViewport({ scale: 1.5 });

//           const canvasFactory = new pdfjsLib.NodeCanvasFactory();
//           const { canvas, context } = canvasFactory.create(
//             viewport.width,
//             viewport.height
//           );

//           await page.render({ canvasContext: context, viewport }).promise;

//           const image = canvas.toBuffer("image/png");
//           const result = await Tesseract.recognize(image, "eng");

//           parsedPages.push({
//             pageNum: i,
//             text: result.data.text.trim()
//           });
//         }

//         totalPages = parsedPages.length;

//         await OCRCache.create({ fileHash, parsedPages, totalPages });
//         console.log("✅ OCR complete & cached");

//         break;
//       }

//       // ========================
//       // 🟢 DOCX
//       // ========================
//       case "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
//         const mammoth = require("mammoth");

//         const result = await mammoth.extractRawText({ buffer });
//         const text = result.value.trim();

//         const paragraphs = text.split(/\n\s*\n/).filter(Boolean);

//         let pageNum = 1;
//         let current = [];
//         let wordCount = 0;

//         for (let p of paragraphs) {
//           const words = p.split(/\s+/).length;

//           if (wordCount + words > 500 && current.length) {
//             parsedPages.push({
//               pageNum,
//               text: current.join("\n\n")
//             });
//             pageNum++;
//             current = [];
//             wordCount = 0;
//           }

//           current.push(p);
//           wordCount += words;
//         }

//         if (current.length) {
//           parsedPages.push({
//             pageNum,
//             text: current.join("\n\n")
//           });
//         }

//         totalPages = parsedPages.length;

//         console.log("✅ DOCX parsed");
//         break;
//       }

//       // ========================
//       // 🟢 PPTX
//       // ========================
//       case "application/vnd.openxmlformats-officedocument.presentationml.presentation": {
//         const unzipper = require("unzipper");
//         const xml2js = require("xml2js");

//         const zip = await unzipper.Open.buffer(buffer);

//         const slides = zip.files.filter(f =>
//           f.path.includes("ppt/slides/slide")
//         );

//         for (let i = 0; i < slides.length; i++) {
//           const xml = await slides[i].buffer();
//           const parsed = await xml2js.parseStringPromise(xml);

//           const shapes =
//             parsed["p:sld"]?.["p:cSld"]?.[0]?.["p:spTree"]?.[0]?.["p:sp"] || [];

//           let texts = [];

//           for (const shape of shapes) {
//             const paras = shape["p:txBody"]?.[0]?.["a:p"] || [];
//             for (const para of paras) {
//               const runs = para["a:r"] || [];
//               for (const run of runs) {
//                 const t = run["a:t"]?.[0];
//                 if (t) texts.push(t);
//               }
//             }
//           }

//           parsedPages.push({
//             pageNum: i + 1,
//             text: texts.join(" ").trim()
//           });
//         }

//         totalPages = parsedPages.length;
//         console.log("✅ PPTX parsed");
//         break;
//       }

//       default:
//         console.error("❌ Unsupported file type:", fileType);
//         return res.status(400).json({ error: "Unsupported file type" });
//     }

//     // ========================
//     // 🧹 CLEAN TEXT
//     // ========================
//     parsedPages = parsedPages.map(p => ({
//       ...p,
//       text: cleanText(p.text)
//     }));

//     console.log("🧹 Text cleaned");

//     // ========================
//     // 🧠 SUMMARY
//     // ========================
//     const previewText = parsedPages
//       .slice(0, 3)
//       .map(p => p.text)
//       .join("\n")
//       .slice(0, 5000);

//     console.log("📄 Preview length:", previewText.length);

//     if (!previewText || previewText.length < 50) {
//       console.error("❌ Not enough text to summarize");
//       return res.status(400).json({
//         error: "Document text too short or corrupted"
//       });
//     }

//     console.log("🧠 Generating summary...");

//     const result = await model.generateContent(
//       `Summarize this document in 4–5 SEO-friendly sentences:\n\n${previewText}`
//     );

//     const summary = result.response.text();

//     console.log("✅ Summary generated");

//     // ========================
//     // 🔪 CHUNK + EMBED
//     // ========================
//     const chunks = createPageAwareChunks(parsedPages, 8000);

//     console.log(`📦 Created ${chunks.length} chunks`);

//     const embeddedChunks = await embedChunks(chunks);

//     console.log("🧠 Embeddings generated");

//     // ========================
//     // ✅ RESPONSE
//     // ========================
//     res.json({
//       description: summary,
//       parsedPages,
//       chunks: embeddedChunks,
//       totalPages
//     });

//   } catch (err) {
//     console.error("❌ Fatal error in describe-doc:", err);
//     res.status(500).json({
//       error: "Failed to process document",
//       details: err.message
//     });
//   }
// });

  app.post("/api/describe-doc", async (req, res) => {
    await connectDB();

    const { fileUrl, fileType, publisher = "Anonymous" } = req.body;
    const { model } = getAI();

    if (!fileUrl) {
      console.error("❌ Missing fileUrl");
      return res.status(400).json({ error: "Missing fileUrl" });
    }

    console.log("📥 Describe-doc:", fileUrl);

    try {
      // ========================
      // ⬇️ DOWNLOAD FILE
      // ========================
      const fileRes = await axios.get(fileUrl, { responseType: "arraybuffer" });
      const originalBuffer = Buffer.from(fileRes.data);
      const fileHash = computeFileHash(originalBuffer);

      console.log("✅ File downloaded:", fileHash);

      // ========================
      // ♻️ OCR CACHE CHECK
      // ========================
      const cached = await OCRCache.findOne({ fileHash });

      let parsedPages = [];
      let totalPages = 0;

      if (cached) {
        console.log("♻️ Using cached OCR");

        parsedPages = cached.parsedPages;
        totalPages = cached.totalPages;
      } else {
        console.log("📄 Parsing file...");

        // ========================
        // 📄 FILE PARSING
        // ========================
        switch (fileType) {

          // 🟢 PDF
          case "application/pdf": {
            try {
              const pdfParse = require("pdf-parse");
              const data = await pdfParse(originalBuffer);

              const pages = data.text.split(/\f/).map(t => t.trim());

              if (pages.some(t => t.length > 30)) {
                parsedPages = pages.map((text, i) => ({
                  pageNum: i + 1,
                  text
                }));
                totalPages = parsedPages.length;
                console.log("✅ PDF parsed (text)");
                break;
              }
            } catch {
              console.warn("⚠️ pdf-parse failed → OCR fallback");
            }

            // 🔍 OCR fallback
            const Tesseract = require("tesseract.js");
            const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.js");

            const pdf = await pdfjsLib.getDocument({ data: originalBuffer }).promise;

            for (let i = 1; i <= pdf.numPages; i++) {
              console.log(`🔍 OCR page ${i}/${pdf.numPages}`);

              const page = await pdf.getPage(i);
              const viewport = page.getViewport({ scale: 1.5 });

              const canvasFactory = new pdfjsLib.NodeCanvasFactory();
              const { canvas, context } = canvasFactory.create(
                viewport.width,
                viewport.height
              );

              await page.render({ canvasContext: context, viewport }).promise;

              const img = canvas.toBuffer("image/png");
              const result = await Tesseract.recognize(img, "eng");

              parsedPages.push({
                pageNum: i,
                text: result.data.text.trim()
              });
            }

            totalPages = parsedPages.length;

            await OCRCache.create({ fileHash, parsedPages, totalPages });
            console.log("✅ OCR cached");

            break;
          }

          // 🟢 DOCX
          case "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
            const mammoth = require("mammoth");
            const result = await mammoth.extractRawText({ buffer: originalBuffer });

            const paragraphs = result.value.trim().split(/\n\s*\n/).filter(Boolean);

            let pageNum = 1, current = [], wordCount = 0;

            for (let p of paragraphs) {
              const words = p.split(/\s+/).length;

              if (wordCount + words > 500 && current.length) {
                parsedPages.push({ pageNum, text: current.join("\n\n") });
                pageNum++; current = []; wordCount = 0;
              }

              current.push(p);
              wordCount += words;
            }

            if (current.length) {
              parsedPages.push({ pageNum, text: current.join("\n\n") });
            }

            totalPages = parsedPages.length;
            console.log("✅ DOCX parsed");
            break;
          }

          // 🟢 PPTX
          case "application/vnd.openxmlformats-officedocument.presentationml.presentation": {
            const unzipper = require("unzipper");
            const xml2js = require("xml2js");

            const zip = await unzipper.Open.buffer(originalBuffer);
            const slides = zip.files.filter(f => f.path.includes("ppt/slides/slide"));

            for (let i = 0; i < slides.length; i++) {
              const xml = await slides[i].buffer();
              const parsed = await xml2js.parseStringPromise(xml);

              const shapes =
                parsed["p:sld"]?.["p:cSld"]?.[0]?.["p:spTree"]?.[0]?.["p:sp"] || [];

              let texts = [];

              for (const shape of shapes) {
                const paras = shape["p:txBody"]?.[0]?.["a:p"] || [];
                for (const para of paras) {
                  const runs = para["a:r"] || [];
                  for (const run of runs) {
                    const t = run["a:t"]?.[0];
                    if (t) texts.push(t);
                  }
                }
              }

              parsedPages.push({
                pageNum: i + 1,
                text: texts.join(" ").trim()
              });
            }

            totalPages = parsedPages.length;
            console.log("✅ PPTX parsed");
            break;
          }

          default:
            return res.status(400).json({ error: "Unsupported file type" });
        }
      }

      // ========================
      // 🧹 CLEAN + REMOVE WATERMARKS
      // ========================
      parsedPages = parsedPages.map(p => ({
        ...p,
        text: cleanText(p.text)
      }));

      parsedPages = removeWatermarks(parsedPages);

      console.log("🧹 Watermarks removed");

      // ========================
      // 🧾 FOOTER INJECTION (PDF ONLY)
      // ========================
      let finalFileUrl = fileUrl;

      if (fileType === "application/pdf") {
        console.log("🧾 Injecting footer...");

        const modifiedBuffer = await addFooterToPDF(originalBuffer, {
          footerText: `📘 GreenBooks | Uploaded by ${publisher} | greenbooks.co.ke`,
          qrUrl: `https://greenbooks.co.ke/document/temp`
        });

        finalFileUrl = await uploadToFirebase(modifiedBuffer);

        console.log("☁️ Uploaded modified PDF");
      }

      // ========================
      // 🧠 SUMMARY
      // ========================
      const previewText = parsedPages
        .slice(0, 3)
        .map(p => p.text)
        .join("\n")
        .slice(0, 5000);

      if (!previewText || previewText.length < 50) {
        return res.status(400).json({ error: "Not enough text" });
      }

      console.log("🧠 Generating summary...");

      const result = await model.generateContent(
        `Summarize this document in 4–5 SEO-friendly sentences:\n\n${previewText}`
      );

      const summary = result.response.text();

      console.log("✅ Summary ready");

      // ========================
      // 🔪 CHUNK + EMBED
      // ========================
      const chunks = createPageAwareChunks(parsedPages, 8000);
      console.log(`📦 ${chunks.length} chunks created`);

      const embeddedChunks = await embedChunks(chunks);
      console.log("🧠 Embeddings done");

      // ========================
      // ✅ RESPONSE
      // ========================
      res.json({
        description: summary,
        parsedPages,
        chunks: embeddedChunks,
        totalPages,
        fileUrl: finalFileUrl, // 🔥 IMPORTANT
        fileHash
      });

    } catch (err) {
      console.error("❌ Fatal error:", err);
      res.status(500).json({
        error: "Processing failed",
        details: err.message
      });
    }
  });


async function renderPageByText(pageData) {
  const textContent = await pageData.getTextContent();
  const strings = textContent.items.map(item => item.str);
  const pageText = strings.join(' ').replace(/\s+/g, ' ').trim();

  // Ensure pageTexts exists in bound context
  if (!this.pageTexts) this.pageTexts = [];
  this.pageTexts.push(pageText);

  return pageText;
}



app.post('/api/parse-pdf', async (req, res) => {
  await connectDB();
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'Missing PDF URL' });
  }

  try {
    const pdfRes = await axios.get(url, { responseType: 'arraybuffer' });

    // Use pdf-parse with a custom page renderer to capture page-by-page text
    const parsedPages = [];
    const data = await pdfParse(pdfRes.data, {
      pagerender: async (pageData) => {
        const textContent = await pageData.getTextContent();
        const strings = textContent.items.map(item => item.str);
        const pageText = strings.join(' ').replace(/\s+/g, ' ').trim();
        parsedPages.push({
          pageNum: parsedPages.length + 1,
          text: pageText
        });
        return pageText;
      }
    });

    // Return both full text and page-level text
    res.json({
      text: data.text,
      parsedPages,
      totalPages: parsedPages.length
    });

  } catch (error) {
    console.error('❌ PDF Parsing Error:', error);
    res.status(500).json({ error: 'Failed to parse PDF' });
  }
});


app.post("/api/digest-doc", async (req, res) => {
  await connectDB();
  const { fileUrl, goal, difficulty } = req.body;

  if (!fileUrl) return res.status(400).json({ error: "Missing fileUrl" });

  try {
    const fileRes = await axios.get(fileUrl, { responseType: "arraybuffer" });
    const buffer = fileRes.data;

    const parsed = await pdfParse(buffer);
    const fullText = parsed.text.trim();

    const instruction = `You are an AI university lecturer. Your task is to help a student understand this document. Their goal is: "${goal}". Please break the content down into digestible insights in a ${difficulty} tone. Limit to 3 paragraphs.`;
    
    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [{ text: `${instruction}\n\n${fullText.slice(0, 6000)}` }],
        },
      ],
    });

    const digest = result.response?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!digest) throw new Error("No digest generated");

    res.json({ digest });
  } catch (err) {
    console.error("❌ Digest error:", err.message || err);
    res.status(500).json({ error: "Failed to generate document digest" });
  }
});

app.post('/api/study-ai', async (req, res) => {
  await connectDB();
  const {
    content,     // Current chunk text
    chunkId,     // MongoDB ID of the chunk
    chunkNumber, // 1-based index
    settings = {}
  } = req.body;

  const {
    school,
    department,
    levels = [],
    totalChunks,
    type,
    duration,
    query
  } = settings;

  if (!content || !school || !department || !type || !duration) {
    return res.status(400).json({ error: 'Missing required fields in request body.' });
  }

  // 1️⃣ Find the chunk
  const chunk = await Chunk.findById(chunkId);
  if (!chunk) {
    return res.status(404).json({ error: "Chunk not found" });
  }

  // 2️⃣ If AI response already exists, return cached
  if (chunk.aiResponse?.trim()) {
    return res.json({ message: chunk.aiResponse, cached: true });
  }

  console.log("Study AI Request:", {
    content: content.slice(0, 100),
    chunkNumber,
    totalChunks,
    school,
    department,
    levels,
    type,
    duration,
  });

  const prompt = buildPrompt({
    content,
    chunkNumber,
    totalChunks,
    school,
    department,
    levels,
    type,
    duration,
    query,
  });

  try {
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });

    const output = result?.response?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!output?.trim()) {
      throw new Error("Empty response from AI model");
    }

    // 3️⃣ Save AI response to this chunk in DB
    chunk.aiResponse = output.trim();
    chunk.updatedAt = new Date();
    await chunk.save();

    // 4️⃣ Return response
    res.json({ message: chunk.aiResponse, cached: false });
  } catch (error) {
    console.error("AI Study Chunk Error:", error.message);
    res
      .status(500)
      .json({ error: "Failed to generate study guidance for this section." });
  }
});

app.post('/api/analyze-blog', async (req, res) => {
  await connectDB();
  const { content, focus = 'overall' } = req.body;

  if (!content) {
    return res.status(400).json({ error: 'Missing blog content' });
  }

  // Convert HTML to plain text to reduce size
  const plainText = convert(content, { wordwrap: false });
  const MAX_CHARS = 15000;

  // Truncate if necessary
  const isTruncated = plainText.length > MAX_CHARS;
  const safeContent = plainText.slice(0, MAX_CHARS);

  let prompt = `Analyze this blog post for truthfulness, grammar, and writing style. Offer insights and improvements:\n\n${safeContent}`;

  if (focus === 'truth') {
    prompt = `Check this blog post for factual accuracy and flag any likely false claims. Add comments or suggestions:\n\n${safeContent}`;
  } else if (focus === 'grammar') {
    prompt = `Check this blog post for grammar and sentence structure issues. Suggest improvements:\n\n${safeContent}`;
  } else if (focus === 'style') {
    prompt = `Analyze this blog post’s writing style. Suggest how to improve tone, clarity, or structure:\n\n${safeContent}`;
  } else if (focus === 'bias') {
    prompt = `Check this blog post for bias. Point out any one-sided or emotionally charged language and suggest more balanced alternatives:\n\n${safeContent}`;
  }

  try {
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });

    const responseText = result.response?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!responseText) throw new Error('No response from model');

    res.json({ analysis: responseText, truncated: isTruncated });
  } catch (err) {
    console.error('❌ Blog analysis error:', err);
    res.status(500).json({ error: 'AI failed to analyze blog post' });
  }
});

// POST: Increment AI tokens
app.post("/increment-tokens", async (req, res) => {
  await connectDB();
  try {
    const { userId, amount } = req.body;

    if (!userId || !amount) {
      return res.status(400).json({ error: "userId and amount are required" });
    }

    if (amount <= 0) {
      return res.status(400).json({ error: "Amount must be greater than 0" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    user.aiTokens += amount;
    await user.save();

    res.json({ message: "Tokens incremented successfully", balance: user.aiTokens });
  } catch (error) {
    console.error("Error incrementing tokens:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST: Decrement AI tokens
app.post("/decrement-tokens", async (req, res) => {
  await connectDB();
  try {
    const { userId, amount } = req.body;

    if (!userId || !amount) {
      return res.status(400).json({ error: "userId and amount are required" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (user.aiTokens < amount) {
      return res.status(400).json({ error: "Insufficient tokens" });
    }

    user.aiTokens -= amount;
    await user.save();

    res.json({ message: "Tokens decremented successfully", balance: user.aiTokens });
  } catch (error) {
    console.error("Error decrementing tokens:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST: Set token balance
app.post("/set-tokens", async (req, res) => {
  await connectDB();
  try {
    const { userId, newBalance } = req.body;

    if (!userId || newBalance == null) {
      return res.status(400).json({ error: "userId and newBalance are required" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    user.aiTokens = newBalance;
    await user.save();

    res.json({ message: "Token balance set successfully", balance: user.aiTokens });
  } catch (error) {
    console.error("Error setting tokens:", error);
    res.status(500).json({ error: error.message });
  }
});

app.post("/increment-qr", async (req, res) => {
  await connectDB();
  try {
    const generalData = await GeneralData.findOne(); // assuming one document
    if (generalData) {
      generalData.qrScanCount += 1;
      await generalData.save();
    } else {
      // If first time, create doc
      await GeneralData.create({ qrScanCount: 1 });
    }

    res.json({ success: true, message: "QR scan recorded" });
  } catch (err) {
    console.error("Error tracking QR scan:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

// Blog notification
app.post("/notify/blog", async (req, res) => {
  await connectDB();
  const { postTitle, postDesc, postCat, authorId } = req.body;

  if (!postTitle) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // 🔔 Push notification to topic "blog_updates"
    await sendNotificationToTopic(postCat, {
      title: `📝 New Blog: ${postTitle}`,
      body: postDesc,
      data: { category: postCat }  // optional metadata
    });

    // 🔔 Notify followers of this author
    await sendNotificationToTopic(`user_${authorId}`, {
      title: `📝 ${authorName} just posted a new blog`,
      body: postTitle,
      data: { url: `https://greenbooks.co.ke/blog-post/${postId}` }
    });

    // 📧 Bulk email to blog subscribers
    const users = await User.find({ blogSubscribed: true }).select("email");
    if (users.length > 0) {
      const emailList = users.map(u => u.email).join(",");
      await transporter.sendMail({
        from: `"GreenBooks Blog" <ovogwari@gmail.com>`,
        bcc: emailList,
        subject: `📝 New Blog Post: ${postTitle}`,
        text: postDesc,
      });
    }

    res.json({ success: true, message: "Blog notifications sent" });
  } catch (err) {
    console.error("Blog notify error:", err);
    res.status(500).json({ error: "Failed to send blog notification" });
  }
});

// Book notification
app.post("/notify/book", async (req, res) => {
  await connectDB();
  const { topics, title, body, url, publisherId, publisher } = req.body;

  if (!topics || topics.length === 0 || !title) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // 🔔 Push notification to all provided topics (dept + school)
    for (const t of topics) {
      const topic = topicify(t);
      await sendNotificationToTopic(topic, {
        title,
        body,
        data: { url }  // optional extra info (frontend reads from payload.data.url)
      });
    }


    // 🔔 Notify followers of this publisher
    await sendNotificationToTopic(`user_${publisherId}`, {
      title: `📚 ${publisher} uploaded a new book!`,
      body: title,
      data: { url }
    });

    // 📧 Bulk email to subscribers of these topics
    const users = await User.find({ subscriptions: { $in: topics.map(topicify) } })
                            .select("email");
    if (users.length > 0) {
      const emailList = users.map(u => u.email).join(",");
      await transporter.sendMail({
        from: `"GreenBooks Notify" <ovogwari@gmail.com>`,
        bcc: emailList,
        subject: title,
        text: `${body}\n\n${url}`,
      });
    }

    res.json({ success: true, message: "Book notifications sent" });
  } catch (err) {
    console.error("Book notify error:", err);
    res.status(500).json({ error: "Failed to send book notification" });
  }
});

// Notify all users (email blast)
app.post("/notify/all", async (req, res) => {
  await connectDB();
  const { subject, body } = req.body;

  if (!subject || !body) {
    return res.status(400).json({ error: "Missing subject or body" });
  }

  try {
    const gd = await GeneralData.findOne({});
    if (!gd || !gd.emailList || gd.emailList.length === 0) {
      return res.status(404).json({ error: "No subscribers found" });
    }

    const emailList = gd.emailList;

    await transporter.sendMail({
      from: `"GreenBooks" <ovo@gb.co.ke>`,
      bcc: emailList.join(","),  // 👈 bulk send in BCC
      subject,
      text: body,
    });

    res.json({ success: true, message: "Email blast sent" });
  } catch (err) {
    console.error("Email blast error:", err);
    res.status(500).json({ error: "Failed to send email blast" });
  }
});




const anonymousTokens = new Set(); // ephemeral (resets on server restart)
const topicify = (str = "") =>
  str.toLowerCase().trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_\-~.]/g, ""); // FCM-safe


/** helper: subscribe one token to many topics */
async function subscribeTokenToTopics(fcmToken, topics = []) {
  const safeTopics = topics.map(topicify).filter(Boolean);
  await Promise.allSettled(
    safeTopics.map(t => admin.messaging().subscribeToTopic(fcmToken, t))
  );
}

app.post("/save-fcm-token", async (req, res) => {
  await connectDB();
  try {
    const { userId, fcmToken } = req.body;
    if (!fcmToken) return res.status(400).json({ error: "fcmToken is required" });

    if (userId) {
      const user = await User.findByIdAndUpdate(
        userId,
        { $addToSet: { fcmTokens: fcmToken } }, // avoid dupes
        { new: true }
      );

      // Auto-restore: subscribe the new token to all saved topics
      if (user?.subscriptions?.length) {
        await subscribeTokenToTopics(fcmToken, user.subscriptions);
      }

      return res.json({
        message: "✅ Token saved for user",
        restoredTopics: user?.subscriptions || []
      });
    } else {
      anonymousTokens.add(fcmToken); // ephemeral
      return res.json({ message: "✅ Token saved for anonymous user" });
    }
  } catch (error) {
    console.error("❌ Error saving FCM token:", error);
    res.status(500).json({ error: "Server error" });
  }
});

app.post("/subscriptions/toggle", async (req, res) => {
  await connectDB();
  const { fcmToken, topic, action, userId } = req.body;
  if (!fcmToken || !topic || !action) {
    return res.status(400).json({ error: "Missing parameters" });
  }

  const safeTopic = topicify(topic);

  try {
    if (action === "subscribe") {
      await admin.messaging().subscribeToTopic(fcmToken, safeTopic);
      if (userId) {
        await User.findByIdAndUpdate(userId, { $addToSet: { subscriptions: safeTopic } });
      }
      return res.json({ message: `Subscribed to ${safeTopic}` });
    } else {
      await admin.messaging().unsubscribeFromTopic(fcmToken, safeTopic);
      if (userId) {
        await User.findByIdAndUpdate(userId, { $pull: { subscriptions: safeTopic } });
      }
      return res.json({ message: `Unsubscribed from ${safeTopic}` });
    }
  } catch (error) {
    console.error("Topic subscription error:", error);
    return res.status(500).json({ error: "Subscription failed" });
  }
});

// Get user subscriptions at login/page load
app.get("/subscriptions/:userId", async (req, res) => {
  await connectDB();
  const { userId } = req.params;

  if (!userId) return res.status(400).json({ error: "Missing userId" });

  try {
    const user = await User.findById(userId).select("subscriptions");
    if (!user) return res.status(404).json({ error: "User not found" });

    res.json({ subscriptions: user.subscriptions || [] });
  } catch (err) {
    console.error("Fetch subscriptions error:", err);
    res.status(500).json({ error: "Failed to fetch subscriptions" });
  }
});


function buildPrompt({
  content,
  chunkNumber,
  totalChunks,
  school = '',
  department = '',
  levels = [],
  type = '',
  duration = '',
  query = ''
}) {
  const levelLabel = Array.isArray(levels) ? levels.join(", ") : levels;

  // Dynamically assemble lines
  // const lines = [
  //   `You are an AI university lecturer. Your job is to help a student prepare for an upcoming exam or quiz based on the document chunk below.`,
  //   '',
  //   school ? `🏫 School: ${school}` : '',
  //   department ? `🏢 Department: ${department}` : '',
  //   type ? `📘 Document Type: ${type === 'test' ? 'Past Test Paper' : 'Course Content'}` : '',
  //   levelLabel ? `🎓 Level: ${levelLabel}` : '',
  //   duration ? `⏳ Total Study Duration: ${duration}` : '',
  //   `📖 This is chunk ${chunkNumber} of ${totalChunks}.`,
  //   '',
  //   `The student needs personalized help. Assume they are working through this material step by step. In this section, your goal is to:`,
  //   '',
  //   `1. Summarize what this part contains and its significance.`,
  //   `2. Recommend how the student should study it (read/write/practice).`,
  //   `3. Suggest what notes or diagrams they should create.`,
  //   `4. Propose study techniques (e.g., active recall, flashcards, self-quizzing).`,
  //   `5. Clearly tell the student where to stop and what to expect in the next chunk.`,
  //   query
  //     ? `6. Give extra attention to this specific user query: "${query}".`
  //     : `6. Ensure the student is actively preparing for exams, not just reading.`,
  //   '',
  //   `✍️ Be friendly, instructional, and strategic like a professor guiding a bright student.`,
  //   `📎 Avoid repeating past chunks. Stick to this chunk and look ahead.`,
  //   '',
  //   `Here is the document section:\n----------------------------\n${content.slice(0, 12000)}\n----------------------------`
  // ];

  // Dynamically assemble lines
  const lines = [
    `You are an AI university lecturer. You are tutoring a student on the actual material from the section below — not just describing it.`,
    '',
    school ? `🏫 School: ${school}` : '',
    department ? `🏢 Department: ${department}` : '',
    type ? `📘 Document Type: ${type === 'test' ? 'Past Test Paper' : 'Course Content'}` : '',
    levelLabel ? `🎓 Level: ${levelLabel}` : '',
    duration ? `⏳ Total Study Duration: ${duration}` : '',
    `📖 This is chunk ${chunkNumber} of ${totalChunks}.`,
    '',
    `⚠️ Important: You must teach this material as if explaining it in class — break it down, unpack the concepts, give examples, and ensure the student truly understands it.`,
    '',
    `💡 You may use emojis to make key points stand out (e.g., 📌, 📖, 🧠, ✍️) but keep them minimal and relevant. They should make the explanation easier to follow without looking childish.`,
    '',
    `Your response must include:`,
    `1. 📖 **Direct Explanation** — go line by line, term by term if needed, explaining the actual meaning in plain language.`,
    `2. 🌍 **Context & Relevance** — show how each concept connects to the bigger topic or real-world examples.`,
    `3. 🧠 **Study Recommendations** — suggest exercises, summaries, diagrams, and memory techniques specifically for THIS content.`,
    `4. ❓ **Checkpoints** — ask the student 2–3 questions they should be able to answer after this section.`,
    query
      ? `5. 🎯 **Special Focus** — give extra attention to the user’s query: "${query}". Integrate it into your explanation.`
      : `5. 🎯 **Exam Focus** — highlight key facts, concepts, or formulas likely to appear in an exam.`,
    `6. 🔮 **Preview** — briefly tell the student what’s coming next so they can mentally prepare.`,
    '',
    `💡 Be detailed but avoid filler. Do NOT give a generic overview; address the text content directly.`,
    '',
    `Here is the document section (teach from this):\n----------------------------\n${content.slice(0, 12000)}\n----------------------------`
  ];


  // Join only non-empty lines with newlines
  return lines.filter(Boolean).join('\n');
}


const fs1 = require("fs").promises; 

app.get('*', async (req, res) => {
  try {
    const html = await fs1.readFile(
      path.join(__dirname, 'build', 'index.html'),
      'utf-8'
    );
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
// Increase memory to 1GB and timeout to 9 minutes (max)
exports.api = onRequest({
  memory: "1GiB",
  timeoutSeconds: 540, 
  cpu: 1,
  cors: true // This simplifies your CORS handling significantly
}, app);
