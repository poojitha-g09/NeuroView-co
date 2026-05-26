import express from 'express';
import * as dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';

import { connectDB } from './config/database.js'
import fileUpload from 'express-fileupload';

// Route imports
import postRoutes from './routes/postRoutes.js'
import dalleRoutes from './routes/dalleRoutes.js'
import summaryRoutes from './routes/summaryRoutes.js'
import summaryPostRoutes from './routes/summaryPostRoutes.js'
import authRoutes from './routes/authRoutes.js'
import collectionRoutes from './routes/collectionRoutes.js';
import userRoutes from './routes/userRoutes.js';

// Middleware imports
import errorMiddleware from './middleware/errorMiddleware.js';

dotenv.config();
const PORT = process.env.PORT || 8080;
const app = express();

/** 
 * SECURITY MIDDLEWARES
 */
// Set security HTTP headers
app.use(helmet());

// Basic Rate Limiting: 100 requests per 15 minutes
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes' }
});
app.use('/api', limiter);

// CORS
app.use(cors({
  origin: "*",
  credentials: true,
}));

// Body parser
app.use(express.json({ limit: '10mb' }));

// Data sanitization against NoSQL query injection
app.use(mongoSanitize());

// Prevent HTTP parameter pollution
app.use(hpp());

// File Upload
app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: "/tmp",
  })
);

/**
 * ROUTES
 */
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/collections', collectionRoutes);
app.use('/api/v1/posts', postRoutes);
app.use('/api/v1/generate', dalleRoutes);
app.use('/api/v1/summary', summaryRoutes);
app.use('/api/v1/summary-posts', summaryPostRoutes);

app.get('/', async (req, res) => {
  res.status(200).json({
    message: 'Welcome to NeuroView API v1',
  });
});

// 404 Handler
app.use((req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    res.status(404);
    next(error);
});

// Global Error Handler
app.use(errorMiddleware);

const startServer = async () => {
  try {
    connectDB();
    app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
  } catch (error) {
    console.log(error);
  }
};

startServer();