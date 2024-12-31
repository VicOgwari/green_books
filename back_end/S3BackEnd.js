require('dotenv').config(); // Load environment variables from .env file
const express = require('express');
const multer = require('multer');
const mongoose = require('mongoose');
const AWS = require('aws-sdk');
const { v4: uuidv4 } = require('uuid');
const {convertToPdf} = require('../src/ConvertToPdf')

const app = express();


// MongoDB connection
mongoose.connect('mongodb://localhost:27017/document-upload');

// AWS S3 Configuration
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: 'us-east-1',  // Change to your preferred region
});

const s3 = new AWS.S3();

// Multer storage engine (in memory)
const upload = multer({ storage: multer.memoryStorage() });

// MongoDB Schema for Metadata
const DocumentSchema = new mongoose.Schema({
  s3Url: String,
  fileName: String,
  description: String,
  uploadDate: { type: Date, default: Date.now }
});

const Document = mongoose.model('Document', DocumentSchema);

// POST route for uploading documents to S3
app.post('/api/upload', upload.single('file'), async (req, res) => {
  const { description } = req.body;

  if (!req.file || !description) {
    return res.status(400).send('File and description are required.');
  }

  // Set up S3 upload parameters
  const params = {
    Bucket: 'your-s3-bucket-name', // Replace with your S3 bucket name
    Key: `${uuidv4()}-${req.file.originalname}`, // Unique file name in S3
    Body: req.file.buffer,
    ContentType: req.file.mimetype,
    ACL: 'public-read', // Makes the file publicly accessible
  }; 

  // Upload file to S3
  try {
    const s3Response = await s3.upload(params).promise();

    // Save file metadata (including S3 URL) to MongoDB
    const newDocument = new Document({
      s3Url: s3Response.Location, // S3 file URL
      fileName: req.file.originalname,
      description
    });

    await newDocument.save();

    res.status(200).json({
      message: 'Document uploaded successfully!',
      document: newDocument
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error uploading document.');
  }
});


const upload1 = multer({dest: "uploads/ "})
app.post('/api/convert-to-pdf', upload1.single('file'), async (req, res) => {
  try {
    const inputFilePath = req.file.path;
    await convertToPdf(inputFilePath);

    // Respond with the PDF file or a link to download
    res.download('converted.pdf');
  } catch (error) {
    res.status(500).send('Error converting file');
  }
});

app.listen(3001, () => {
  console.log('Server is running on port 3001');
});
