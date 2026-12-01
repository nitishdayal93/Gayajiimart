import http from 'http';
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import path from 'path';

import connectDB from './config/db.js';
import mongoose from 'mongoose';
import { initSocket } from './services/socket.service.js';

import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import categoryRoutes from './routes/category.routes.js';
import productRoutes from './routes/product.routes.js';
import cartRoutes from './routes/cart.routes.js';
import wishlistRoutes from './routes/wishlist.routes.js';
import addressRoutes from './routes/address.routes.js';
import orderRoutes from './routes/order.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import reviewRoutes from './routes/review.routes.js';
import couponRoutes from './routes/coupon.routes.js';
import bannerRoutes from './routes/banner.routes.js';
import deliveryRoutes from './routes/delivery.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import reportRoutes from './routes/report.routes.js';
import settingRoutes from './routes/setting.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import adminRoutes from './routes/admin.routes.js';
import agentRoutes from './routes/agent.routes.js';
import deliveryAgentRoutes from './routes/deliveryAgent.routes.js';
import inventoryRoutes from './routes/inventory.routes.js';
import Category from './models/category.model.js';
import Product from './models/product.model.js';

import { notFound, errorHandler } from './middleware/error.middleware.js';
import { generalLimiter } from './middleware/rateLimiter.js';

import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '.env') });

// Express app setup

const app = express();
const server = http.createServer(app);

// Init Socket.io
initSocket(server);

// Security & Middleware
app.use(helmet({
  crossOriginResourcePolicy: false,
}));
const parseOrigins = (val) =>
  (val || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const allowedOrigins = process.env.NODE_ENV === 'production'
  ? parseOrigins(process.env.FRONTEND_URL)
  : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000', 'http://127.0.0.1:3000', ...parseOrigins(process.env.FRONTEND_URL)];

const devCors = cors({
  origin: true,
  credentials: true
});

const prodCors = cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
});

app.use((req, res, next) => {
  // Webhooks are server-to-server and do not have an Origin.
  // They should bypass CORS blocking entirely.
  if (req.path === '/api/payments/razorpay/webhook') {
    return next();
  }

  if (process.env.NODE_ENV !== 'production') {
    return devCors(req, res, next);
  } else {
    return prodCors(req, res, next);
  }
});

app.use(compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
  threshold: 1024 // Only compress responses > 1KB
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// Rate Limiting behind reverse proxies (Render, Railway, Nginx, Cloudflare)
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}
app.use('/api', generalLimiter);

// Static Uploads Serving
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads'), {
  maxAge: '30d',
  etag: true
}));

// Serve robots.txt from backend
app.get('/robots.txt', (req, res) => {
  res.set('Cache-Control', 'public, max-age=3600'); // 1 hour cache
  const baseUrl = process.env.CLIENT_URL || 'https://gayajiimart.com';
  const robots = `User-agent: *
Allow: /
Allow: /shop
Allow: /categories
Allow: /category/
Allow: /product/
Allow: /about
Allow: /contact

Disallow: /admin/
Disallow: /account
Disallow: /cart
Disallow: /checkout
Disallow: /orders
Disallow: /wishlist
Disallow: /notifications
Disallow: /login
Disallow: /register

Sitemap: ${baseUrl}/sitemap.xml`;
  res.header('Content-Type', 'text/plain');
  res.status(200).send(robots);
});

// Dynamic XML Sitemap for SEO
app.get('/sitemap.xml', async (req, res) => {
  try {
    res.set('Cache-Control', 'public, max-age=3600'); // 1 hour cache
    const activeCategories = await Category.find({ status: 'active' }).select('slug updatedAt').lean();
    const activeProducts = await Product.find({ status: 'active' }).select('slug updatedAt').lean();
    const baseUrl = process.env.CLIENT_URL || 'https://gayajiimart.com';

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

    // Core pages
    const staticPages = ['', '/shop', '/categories', '/about', '/contact'];
    staticPages.forEach((path) => {
      xml += `  <url>\n    <loc>${baseUrl}${path}</loc>\n    <changefreq>daily</changefreq>\n    <priority>${path === '' ? '1.0' : '0.8'}</priority>\n  </url>\n`;
    });

    // Dynamic Active Category pages
    activeCategories.forEach((cat) => {
      xml += `  <url>\n    <loc>${baseUrl}/category/${cat.slug}</loc>\n    <lastmod>${cat.updatedAt ? cat.updatedAt.toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>\n`;
    });

    // Dynamic Active Product pages
    activeProducts.forEach((prod) => {
      xml += `  <url>\n    <loc>${baseUrl}/product/${prod.slug}</loc>\n    <lastmod>${prod.updatedAt ? prod.updatedAt.toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.6</priority>\n  </url>\n`;
    });

    xml += `</urlset>`;

    res.header('Content-Type', 'application/xml');
    res.status(200).send(xml);
  } catch (error) {
    res.status(500).end();
  }
});

// Routes
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin/payments', paymentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin/reviews', reviewRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/admin/coupons', couponRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/admin/banners', bannerRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/admin/delivery', deliveryRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin/notifications', notificationRoutes);
app.use('/api/admin/reports', reportRoutes);
app.use('/api', settingRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin/agents', agentRoutes);
app.use('/api/agent', deliveryAgentRoutes);
app.use('/api/admin', uploadRoutes);


// Error Handling
app.use(notFound);
app.use(errorHandler);

// Start Server after connecting to DB
const startServer = async () => {
  // Production Security Environment Validation
  if (process.env.NODE_ENV === 'production') {
    const requiredEnv = ['MONGO_URI', 'JWT_SECRET', 'FRONTEND_URL'];
    const missingEnv = requiredEnv.filter(envVar => !process.env[envVar]);
    if (missingEnv.length > 0) {
      console.error(`FATAL ERROR: Missing required production environment variables: ${missingEnv.join(', ')}`);
      process.exit(1);
    }
  }

  await connectDB();

  const PORT = process.env.PORT || 5000;
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`[Server] Port ${PORT} busy, retrying in 1s...`);
      setTimeout(() => {
        try { server.close(); } catch (_) {}
        server.listen(PORT, '0.0.0.0');
      }, 1000);
    } else {
      console.error('[Server Error]', err);
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Gaya Jii Mart Backend running with Socket.io on port ${PORT}`);
  });
};

if (process.env.NODE_ENV !== 'test' && !process.argv.some(arg => arg.includes('test'))) {
  startServer();
}

export { app, server, startServer };

// Graceful Shutdown Handling
const shutdown = () => {
  console.log('Received shutdown signal, closing server...');
  server.close(async () => {
    console.log('HTTP server closed.');
    try {
      await mongoose.connection.close(false);
      console.log('MongoDB connection closed.');
      process.exit(0);
    } catch (err) {
      console.error('Error during MongoDB connection closure:', err);
      process.exit(1);
    }
  });

  // Force close after 10 seconds if not gracefully closed
  setTimeout(() => {
    console.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
