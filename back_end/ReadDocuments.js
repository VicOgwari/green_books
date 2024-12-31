const express = require('express');
const mongoose = require('mongoose');
const app = express();

// MongoDB Schema
const DocumentSchema = new mongoose.Schema({
  title: String,
  imageUrl: String,
  department: String,
  school: String,
  fileUrl: String
});

const Document = mongoose.model('Document', DocumentSchema);

// API route to fetch documents by school and department
app.get('/api/documents', async (req, res) => {
  const { school } = req.query;
  
  try {
    const documents = await Document.find({ school });
    res.json(documents);
  } catch (err) {
    res.status(500).json({ error: err.message });
    console.log(`Error: ${err.message}`)
  }
});

// MongoDB connection
mongoose.connect('mongodb://localhost:27017/schoolDocs', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  console.log('Connected to MongoDB');
}).catch(err => {
  console.error(err);
});

app.listen(3000, () => {
  console.log('Server is running on port 3000');
});
