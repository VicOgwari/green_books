const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // General user information
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  picture: { type: String, default: "" }, // Profile image URL
  university: { type: String, default: ""},
  school: { type: String, default: ""},
  department: { type: String, default: ""},
  bio: { type: String, default: 'No bio available' },
  isVerified: { type: Boolean, default: false },
  location: { type: String, default: 'Not available' },
  documentsContributed: { type: Number, default: 0 },
  videosContributed: { type: Number, default: 0 },
  badges: { type: Number, default: 0 },
  recentActivity: [{ title: String, date: Date }],
  aiTokens: { type: Number, default: 25 },
  // Authentication-related fields
  googleId: { type: String, unique: true, sparse: true }, // Sparse allows it to be optional
  passwordHash: { type: String }, // For password-based sign-in
  oauthProvider: { type: String }, // If signed in with another OAuth provider (e.g., Facebook, GitHub)
  
  // Social information
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  contributions: [
    {
      date: { type: Date },
      count: { type: Number },
      documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' }, // Optional
    },
  ], // Contribution tracker data
  recentActivity: [{
    title: { type: String, required: true },
    type: {type: String, require: true},
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    fileUrl: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  }],
  fcmTokens: { type: [String], default: [] },           // one per device/browser
  subscriptions: { type: [String], default: [] },       // topic IDs (slugged)
  emailNotificationsEnabled: { type: Boolean, default: true }, 

}, { timestamps: true });

const replySchema = new mongoose.Schema({
  text: { type: String, required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
  likes: { type: Number, default: 0 },
  dislikes: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

const commentSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
  },
  author: {
    type: String, // Display name or username
    required: true,
  },
  authorId: {
    type: mongoose.Schema.Types.ObjectId, // Reference to User
    ref: 'User',
    required: true,
  },
  likes: {
    type: Number,
    default: 0,
  },
  dislikes: {
    type: Number,
    default: 0,
  },
  replies: [
    {
      text: String,
      author: String,
      authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      likes: { type: Number, default: 0 },
      dislikes: { type: Number, default: 0 },
      createdAt: { type: Date, default: Date.now },
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // who gets the notification
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // who triggered it (optional for system)
  type: { 
    type: String, 
    enum: ["follow", "like", "comment", "reply", "mention", "system"], 
    required: true 
  },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});



const DocumentSchema = new mongoose.Schema({
    title: {
      type: String,
      required: true
    },
    type: {
      type: String,
      required: true
    },
    description: {
      type: String,
      required: true
    },
    parsedPages: [
      {
        pageNum: { type: Number, required: true },
        text: { type: String, default: "" }
      }
    ],
    publisherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    publisher: {
      type: String,
      ref: 'User',
      required: true
    },
    institution: {
      type: String,
    },
    fileUrl: {
      type: String, // URL to the file location
      required: true
    },
    coverArt: {
      type: String, 
    },
    backgroundColor: {
      type: String, 
    },
    school: {
      type: String, 
      required: true
    },
    department: {
      type: String, 
      required: false
    },
    levels: [String], 
    isTestPaper: {
      type: Boolean,
      default: false
    },
    isCourseContent: {
      type: Boolean,
      default: false
    },
    fileHash: { 
      type: String, 
      unique: true },
    contributors: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User'
        },
        role: String // E.g., "Publisher", "Collaborator", "Contributor"
      }
    ],
    supportingDocuments: [{
      file: Buffer, // File data
      addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      addedAt: Date
    }],
    datePublished: {
      type: Date,
      default: Date.now
    },
    commentsCount: { // New field to track the number of comments
      type: Number,
      default: 0
    },
    viewsCount: { // New field to track the number of comments
      type: Number,
      default: 0
    },
    downloadsCount: { // New field to track the number of comments
      type: Number,
      default: 0
    },
    contributorsCount: { // New field to track the number of contributors
      type: Number,
      default: 0
    },
    comments: [commentSchema], // Array of comments
  });
  
  const generalDataSchema = new mongoose.Schema({
    institutions: { type: [String], default: [] },
    schools: { type: [String], default: [] },
    departments: { type: [String], default: [] },
    bookCount: { type: Number, default: 0 },
    userCount: { type: Number, default: 0 },
    booksBySchool: { type: Map, of: Number, default: {} },
    usersBySchool: { type: Map, of: Number, default: {} },
    installCount: { type: Number, default: 0 },
    installedUsers: { type: [String], default: [] },
    qrScanCount: { type: Number, default: 0 },
    emailList: { type: [String], default: [] },
  });
  
  // Static method to update school and department
  generalDataSchema.statics.updateSchoolAndDepartment = async function (school, department) {
    const data = await this.findOne({}) || new this({});
    
    if (school && !data.schools.includes(school)) {
      data.schools.push(school);
    }
    
    if (department && !data.departments.includes(department)) {
      data.departments.push(department);
    }
  
    await data.save();
  };
  
  // Method to increment total user count
  generalDataSchema.methods.incrementUserCount = function () {
    this.userCount += 1;
    return this.save();
  };
  
  // Method to increment total book count
  generalDataSchema.methods.incrementBookCount = function () {
    this.bookCount += 1;
    return this.save();
  };
  
  // Method to increment book count for a specific school
  generalDataSchema.methods.incrementBooksBySchool = function (school) {
    if (!this.booksBySchool.has(school)) {
      this.booksBySchool.set(school, 1); // Initialize count if school is not already in the map
    } else {
      this.booksBySchool.set(school, this.booksBySchool.get(school) + 1); // Increment count
    }
    return this.save();
  };
  generalDataSchema.methods.incrementUsersBySchool = function (school) {
    if (!this.usersBySchool.has(school)) {
      this.usersBySchool.set(school, 1); // Initialize count if school is not already in the map
    } else {
      this.usersBySchool.set(school, this.usersBySchool.get(school) + 1); // Increment count
    }
    return this.save();
  };
  
const blogSchema = new mongoose.Schema({
  category: {
    type: String,
    required: true,
  },
  subCategory: {
    type: String,
    required: false,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  content: {
    type: String,
    required: true,
  },
  seoDescription: {
    type: String,
    required: false,
  },
  backgroundColor: {
    type: String,
    required: true,
  },
  fontSize: {
    type: Number,
    required: true,
  },
  images: [
    {
        url: { type: String, required: true },
        altText: { type: String, default: 'Blog image' },
    }
  ],
  author: {
    type: String,
    required: true,
  },
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  bookId: { type: mongoose.Schema.Types.ObjectId, ref: "Book", default: null },
  bookTitle: {
    type: String,
    required: false,
    default: null,
  },
  viewCount: {
    type: Number,
    default: 0,
  },
  commentCount: {
    type: Number,
    default: 0,
  },
  likeCount: {
    type: Number,
    default: 0,
  },
  likedBy: [
    {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    }
  ],
  dislikedBy: [
    {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    }
  ],
  dislikeCount: {
    type: Number,
    default: 0,
  },
  tags: [
    {
      type: String,
    },
  ],
  isPublished: {
    type: Boolean,
    default: false,
  },
  finalized: {
    type: Boolean,
    default: false,
  },
  publishDate: {
    type: Date,
    default: null,
  },
  comments: [
    {
      text: { type: String, required: true },
      author: { type: String, required: true }, // Optional: could also be user ID
      authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      timestamp: { type: Date, default: Date.now },
    },
  ],
}, { timestamps: true });

// Increment view count
blogSchema.methods.incrementViewCount = function () {
  this.viewCount += 1;
  return this.save();
};

// Increment and decrement like/dislike counts
blogSchema.methods.incrementLikeCount = function () {
  this.likeCount += 1;
  return this.save();
};

blogSchema.methods.incrementDislikeCount = function () {
  this.dislikeCount += 1;
  return this.save();
};

// Toggle finalized status
blogSchema.methods.toggleFinalized = function () {
  this.finalized = !this.finalized;
  return this.save();
};

// Update comment count
blogSchema.methods.updateCommentCount = function (count) {
  this.commentCount = count;
  return this.save();
};

// Publish blog post
blogSchema.methods.publish = function () {
  this.isPublished = true;
  this.publishDate = new Date();
  return this.save();
};

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // Owner of the book
});


const messageSchema = new mongoose.Schema({
  lectureId: String,
  userId: String,
  userName: String,
  message: String,
  timestamp: { type: Date, default: Date.now },
});

const lectureSchema = new mongoose.Schema({
  _id: String, // Lecture ID
  participants: [
    {
      userId: String,
      name: String,
      joinedAt: { type: Date, default: Date.now },
    },
  ],
});

const chunkSchema = new mongoose.Schema({
  docId: { type: mongoose.Schema.Types.ObjectId, ref: "Document", required: true },
  index: { type: Number, required: true },
  startPage: { type: Number, required: true },
  endPage: { type: Number, required: true },
  text: { type: String, required: true },
  embedding: {      // vector representation
    type: [Number],     
    required: true
  },
  aiResponse: { type: String, default: "" },
  updatedAt: { type: Date, default: Date.now }
});

const OCRCacheSchema = new mongoose.Schema({
  fileHash: { type: String, required: true, unique: true },
  parsedPages: { type: Array, required: true },
  totalPages: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});


// Create a general data schema model
const GeneralData = mongoose.model('GeneralData', generalDataSchema)
// Create a model from the schema
const Document = mongoose.model('Document', DocumentSchema);

// Comment Model (optional)
const Comment = mongoose.model('Comment', commentSchema);

// Reply Model (optional)
const Reply = mongoose.model('Reply', replySchema);

// User Model
const User = mongoose.model('User', userSchema);

const BlogPost = mongoose.model('Blog', blogSchema);
const Lecture = mongoose.model('Lecture', lectureSchema);
const Message = mongoose.model('Message', messageSchema);
const Book = mongoose.model("Book", bookSchema);
const Notification = mongoose.model("Notification", notificationSchema);
const Chunk = mongoose.model("Chunk", chunkSchema);
const OCRCache = mongoose.model("OCRCache", OCRCacheSchema);


// Exporting the models
module.exports = {
  User,
  Document,
  Comment,
  Reply,
  GeneralData,
  BlogPost,
  Lecture,
  Message,
  Book,
  Notification,
  Chunk, 
  OCRCache
};