const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  // Other user properties...
  name: { type: String, required: true },
  email: { type: String, required: true },
  profileImage: { type: String },
  bio: { type: String },
  documentsContributed: { type: Number, default: 0 },
  badges: { type: Number, default: 0 },
  
  recentActivity: [{
    title: { type: String, required: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    fileUrl: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  }],
});

const ExportableModel = mongoose.model('User', UserSchema);
module.exports = ExportableModel;
