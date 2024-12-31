const express = require('express');
const { getStorage, ref, getDownloadURL } = require('firebase-admin/storage');
const CloudConvert = require('cloudconvert');
const fs = require('fs');
const path = require('path');
const cors = require('cors')
const { initializeApp, applicationDefault } = require('firebase-admin/app');


initializeApp({
    credential: applicationDefault(), // Or use service account key
    storageBucket: 'green-books-21d43.appspot.com' // Replace with your storage bucket URL
  });
  
  
const app = express();
app.use(cors())
  

app.post('/api/documents', async (req, res) => {
    const { title, description, publisherId, fileUrl, school, department, levels, isTestPaper, isCourseContent, fileHash, contributors, supportingDocuments } = req.body;
  
    try {
      const newDocument = {
        title,
        description,
        publisherId,
        fileUrl,
        school,
        department,
        levels,
        isTestPaper,
        isCourseContent,
        fileHash,
        contributors: contributors || [],
        supportingDocuments: supportingDocuments || [],
        datePublished: new Date(),
        commentsCount: 0,
        contributorsCount: 0
      };
  
      await db.collection('documents').add(newDocument);
      res.status(201).send('Document metadata saved successfully');
    } catch (error) {
      console.error('Error saving document metadata:', error);
      res.status(500).send('Error saving document metadata');
    }
  });
  
app.get('/api/documents/:id', async (req, res) => {
    const documentId = req.params.id;
  
    try {
      const docRef = db.collection('documents').doc(documentId);
      const doc = await docRef.get();
  
      if (!doc.exists) {
        return res.status(404).json({ error: 'No document found' });
      }
  
      res.json(doc.data());
    } catch (error) {
      console.error('Error retrieving document:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
  
  app.get('/api/check-duplicate', async (req, res) => {
    const { fileHash } = req.query;
  
    if (!fileHash) {
      return res.status(400).json({ error: 'File hash is required' });
    }
  
    try {
      const snapshot = await db.collection('documents').where('fileHash', '==', fileHash).get();
      const isDuplicate = !snapshot.empty;
      res.json(isDuplicate);
    } catch (error) {
      console.error('Error checking for duplicate file:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
  
  const upload1 = multer({dest: "uploads/"})
  const download1 = multer({dest: "converted.pdf/"})
app.post('/api/convert-to-pdf', upload1.single('file'), async (req, res) => {
   try {
     const inputFilePath = req.file.path;
     await convertToPDF(inputFilePath);
 
     // Respond with the PDF file or a link to download
     res.download('converted.pdf');
   } catch (error) {
     res.status(500).send('Error converting file');
     console.log(`Error: ${error.message}`)
   }
 });
 
 const key = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJhdWQiOiIxIiwianRpIjoiNjBhMWU1OTQ2MGEzMTIwYTYwNDY1N2E1MjBlYTk1OTMzM2M5MWY5N2JmOTYyZWNhNDI2NmMyOThmNmZlNzQ2NzJkZTJiOWEyNGE4MjIxNWQiLCJpYXQiOjE3MjYxNDI0NzUuNzU3MTc5LCJuYmYiOjE3MjYxNDI0NzUuNzU3MTgsImV4cCI6NDg4MTgxNjA3NS43NTM0MTYsInN1YiI6IjY5NTY2MDExIiwic2NvcGVzIjpbInRhc2sud3JpdGUiLCJ0YXNrLnJlYWQiLCJ3ZWJob29rLndyaXRlIiwid2ViaG9vay5yZWFkIiwicHJlc2V0LndyaXRlIiwicHJlc2V0LnJlYWQiXX0.VQD4wTinK8p47OZJB0uUvUjVVZvhPGDzxh30NpdYoYIM4FOQXs_vKcU56i3m_PNRDhbtw3o3rmE0M7f6AtmZepB94UomK_l6eKRcSf1jsOIsiXZjtGv3pf2Xs81GGzwkOrhyxCvmDHD5RKKGZvUkmELQqVbNtgjqd0W5PVoPhIdEwWdbRRmN_60n8CVr50KMsHSTlmd7V8c5sILcmDuaaQb31rqOxHO7DGMXKvGpqaTnfWE16dBlMYKFQTEuxNSN1aL9XtQRDVJOM-4l-Eckt8x50xHFDyif3YlL7puONefuBUCxB7a1tFilZ_1lPG7SoJdtz69L0QfOJAa-BVTBtok4dEyZIUbEaUkyKQWd60QuOad6UXliCDi8ecmK4MSeB1YPKbAhorC0fwZuzAntPy4peRu8WcgvVS4zt7qmv-gU0UzQFQWtEVYe7VuGHFYl8kqoVogQhKMiNnpS38RqdoRChBOb5OhnV00uRw6zffRd34a6OKLFlnqvbUpcQjYieJGzVTPLx55qRuSyqtvElwyHym6svl_J-KRryfA_cPJXl-eNxvHUBdEfiUbKpyrhCvb4FKDjJg4-5jAuYK5W-2OEyKxzs3AhyNEYTBHVPRQ3F_ppNEuXMYucNiZxwt71g8UN3gWdy80HS6rD1zicYUoIxetDovCKMQzvtFy_b6g'
 const cloudconvert = new CloudConvert(key);
 
 // Ensure the converted folder exists
 const convertedFolder = path.join(__dirname, 'converted');
 if (!fs.existsSync(convertedFolder)) {
   fs.mkdirSync(convertedFolder);
 }
 async function convertToPDF(inputFilePath) {
   try {
     // Upload the file to CloudConvert
     const upload = await cloudconvert.jobs.create({
       "tasks": {
         "import-1": {
           "operation": "import/url",
           "url": `file://${inputFilePath}`
         },
         "convert-1": {
           "operation": "convert",
           "input": "import-1",
           "output_format": "pdf"
         },
         "export-1": {
           "operation": "export/url",
           "input": "convert-1"
         }
       }
     });
 
     // Wait for the conversion to complete
     const jobId = upload.id;
     const result = await cloudconvert.jobs.wait(jobId);
 
     // Download the converted PDF
     const file = result.tasks.find(task => task.name === 'export-1');
     const response = await cloudconvert.download(file.result.files[0].url);
 
     // Write the PDF to the "converted" folder
     const pdfPath = path.join(convertedFolder, 'converted.pdf');
     fs.writeFileSync(pdfPath, response);
     console.log('Conversion successful!');
   } catch (error) {
     console.error('Error during conversion:', error);
   }
 }

app.listen(3500, () => {
  console.log('Server is running on port 3500');
});

