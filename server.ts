import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import path from 'path';
import cookieParser from 'cookie-parser';
import { fileURLToPath } from 'url';
import { connectDB, isConnectedToAtlas } from './backend/config/db';
import { initCronJobs } from './backend/jobs/cronJobs';
import { errorHandler } from './backend/middleware/errorHandler';

// Route imports
import authRoutes from './backend/routes/authRoutes';
import profileRoutes from './backend/routes/profileRoutes';
import opportunityRoutes from './backend/routes/opportunityRoutes';
import savedRoutes from './backend/routes/savedRoutes';
import notificationRoutes from './backend/routes/notificationRoutes';
import adminRoutes from './backend/routes/adminRoutes';
import feedbackRoutes from './backend/routes/feedbackRoutes';
import entrepreneurshipRoutes from './backend/routes/entrepreneurshipRoutes';
import scraperRoutes from './backend/routes/scraperRoutes';
import applicationRoutes from './backend/routes/applicationRoutes';
import welfareRoutes from './backend/routes/welfareRoutes';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Middleware
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// REST API Endpoints
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/welfare-schemes', welfareRoutes);
app.use('/api/saved', savedRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/entrepreneurship', entrepreneurshipRoutes);
app.use('/api/scraper', scraperRoutes);
app.use('/api/applications', applicationRoutes);

// Health Check API
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    application: 'VetriVazhi - Your Gateway to Opportunities',
    database: isConnectedToAtlas ? 'MongoDB Atlas (Connected)' : 'Local Development Store (Active)',
    timestamp: new Date().toISOString()
  });
});

// Explicit JSON 404 for API routes to prevent falling through to HTML SPA
app.all('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API route ${req.method} ${req.path} not found.`
  });
});

// Global Error Handler for API
app.use(errorHandler);

// Boot Server
async function startServer() {
  // Connect to Database (Atlas or fallback store)
  await connectDB();

  // Initialize background tasks & scheduler
  initCronJobs();

  if (!isProd) {
    // Mount Vite middleware in development mode
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    // Serve pre-built static assets in production
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`=======================================================`);
    console.log(` VetriVazhi - Your Gateway to Opportunities`);
    console.log(` Dev/Fullstack Server running on http://localhost:${PORT}`);
    console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`=======================================================`);
  });
}

startServer().catch(err => {
  console.error('[Server Startup Failure]:', err);
});
