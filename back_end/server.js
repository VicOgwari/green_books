  // require('dotenv').config();
  // const functions = require("firebase-functions");
  const admin = require("firebase-admin");
  const express = require('express');
  const mongoose = require('mongoose');
  const CloudConvert = require('cloudconvert');
  const fs = require('fs');
  const path = require('path');
  // const multer = require('multer')
  const cors = require('cors')
  const { Readable } = require('stream');
  const authenticateUser = require('../src/Middleware/authenticateUser')
  const { initializeApp, applicationDefault } = require('firebase-admin/app');
  const { User, Document, BlogPost, GeneralData } = require('../src/Schema/DocumentSchema'); 

  initializeApp({
    storageBucket: 'green-books-21d43.appspot.com' 
  });



  const app = express();
  app.use(express.json());
  app.use(cors({ origin: 'http://localhost:3000' })); // or '*' to allow all origins
  app.use(express.json({ limit: "10mb" })); // Increase limit for JSON payloads 
  app.use(express.urlencoded({ limit: "10mb", extended: true })); // Increase limit for URL-encoded data

  // MongoDB connection
  // mongoose.connect(process.env.MONGO_URI)
  //   .then(() => console.log('Connected to MongoDB Atlas!'))
  //   .catch(err => console.error('Database connection error:', err));
  // MongoDB connection
  mongoose.connect('mongodb://localhost:27017/document-upload',
    { useNewUrlParser: true, useUnifiedTopology: true }).then(() => {
    console.log('Connected to MongoDB');
  }).catch(err => {
    console.error(err);
  });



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


//   const upload1 = multer({dest: "uploads/"})
//   const download1 = multer({dest: "converted.pdf/"})
// app.post('/api/convert-to-pdf', upload1.single('file'), async (req, res) => {
//    try {
//      const inputFilePath = req.file.path;
//      await convertToPDF(inputFilePath);
 
//      // Respond with the PDF file or a link to download
//      res.download('converted.pdf');
//    } catch (error) {
//      res.status(500).send('Error converting file');
//      console.log(`Error: ${error.message}`)
//    }
//  });
 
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

app.listen(3500, () => {
  console.log('Server is running on port 3500');
});

// exports.api = functions.https.onRequest(app);
