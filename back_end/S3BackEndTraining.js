// require('dotenv').config();
// const multer = require('multer')
// const mongoose = require('mongoose')
// const AWS = require('aws-sdk')
// const express = require('express')
// const {v4: uuidv4} = require('uuid');
// const { type } = require('@testing-library/user-event/dist/type');

// const app = express()
// mongoose.connect('mongodb://localhost:4567/document-upload')

// AWS.config.update({
//     accessKeyId: process.env.AWS_ACCESS_KEY_ID,
//     secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
//     region: 'us-east-1'
// })

// const s3 = new AWS.S3()
// const upload = multer({storage: multer.memoryStorage()})
// const DocumentSchema = new mongoose.Schema({
//     s3Url: String,
//     fileName: String,
//     description: String,
//     uploadDate: {type: Date, default: Date.now}
// })
// const Document = mongoose.model("Document", DocumentSchema)

// app.post("/api/upload", upload.single('file'), async(req, res) => {
//     const { description } = req.body;

//   if (!req.file || !description) {
//     return res.status(400).send('File and description are required.');
//   }

//   const params = {
//     Bucket: "Documents",
//     key: `${uuidv4()}-${req.file.originalname}`,
//     body: req.file.buffer,
//     contentType: req.file.mimetype,
//     ACL: "public-read"
//   }

//   try {
//     const s3Response = await s3.upload(params).promise()
//     const newDocument = new Document({
//         s3Url: s3Response.Location,
//         fileName: req.file.originalname,
//         description
//     })
//     await newDocument.save()
//     res.status(500).send("Upload successful.")
//   } catch (error) {
//     res.status(400).send("Error uploading document")
//     console.log(error)
//   }
// })

// app.listen(3001, () => {
//     console.log("Server running on port 3001.")
// })