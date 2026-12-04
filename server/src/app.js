import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import adminRoutes from './routes/adminRoutes.js';
import addressRoutes from './routes/addressRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js'
import  productRoutes from './routes/productRoutes.js'
import cartRoutes from './routes/cartRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import orderRoutes from "./routes/orderRoutes.js";
import couponRoutes from "./routes/couponRoutes.js"
import offerRoutes from './routes/offerRoutes.js'
import paymentRoutes from "./routes/paymentRoutes.js";
import walletRoutes from "./routes/walletRoutes.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import reviewRoutes from './routes/reviewRoutes.js';

const app = express();
app.use(express.static('public'));
app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'VisionHUB API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/addresses',addressRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/category',categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/reviews", reviewRoutes);
app.use('/api/coupon',couponRoutes);
app.use('/api/offers',offerRoutes)
app.use("/api/payments", paymentRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/invoices", invoiceRoutes);
  
app.use(notFound);
app.use(errorHandler);

export default app;