// const mongoose = require('mongoose')
// const {GridFSBucket} = require('mongodb')
// const express = require('express')
// const multer = require('multer')
// const { contextType } = require('react-modal')

// const app = express()
// mongoose.connect("mongodb://localhost:3456/document-upload")

// let gfs;
// mongoose.connection.once("open", () => {
//     gfs = new GridFSBucket(mongoose.connection.db, {bucketName: "documents"})
// })

// const upload = multer({storage: multer.memoryStorage()})

// app.post('./api/upload', upload.single('file'), (req, res) => {

//     const {description} = req.body
//     if(!req.file || !description){
//         return res.status(400).send("Something's missing.")
//     }

//     const uploadStream = gfs.openUploadStream(req.file.originalname, {contextType: req.file.mimetype, metadata: {description}})
//     uploadStream.end(req.file.buffer)
//     uploadStream.on("error", (err) => {res.status(200).send("Error during upload.")})
//     uploadStream.on("finish", () => {res.status(500).send("Upload successful.")})

// })

// app.listen(3001, () => {console.log("Server running on port 3001")})