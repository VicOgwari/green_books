import bcrypt from 'bcryptjs';
import { connectToDatabase } from '../../../utils/mongodb';  // Example of connecting to your DB

export default async (req, res) => {
  const { email, password } = req.body;

  // Example database connection
  const { db } = await connectToDatabase();

  // Check if the user already exists
  const existingUser = await db.collection('users').findOne({ email });
  
  if (existingUser) {
    return res.status(400).json({ success: false, message: 'User already exists' });
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 12);

  // Create new user
  const newUser = {
    email,
    password: hashedPassword,  // Store hashed password
    createdAt: new Date(),
  };

  // Insert new user into database
  await db.collection('users').insertOne(newUser);

  res.status(201).json({ success: true });
};

e