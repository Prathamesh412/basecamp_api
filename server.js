
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import connectDB from './db/index.js';
import healthCheckRoutes from './routes/healthCheck.routes.js';
import authRoutes from './routes/auth.routes.js';

import testLogger from './logger/logger.js';

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;

//middlewares
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(cors({
    origin: 'http://localhost:3000',// Adjust this to your client's origin
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', "OPTIONS"],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
}));

app.use(cookieParser());
app.use((req, res, next) => {
    console.log('Is req.cookies defined? ', !!req.cookies);
    console.log('The cookies are:', req.cookies);
    next();
});


// Routes
app.use('/api/v1/health', healthCheckRoutes);
app.use('/api/v1/auth', authRoutes);

app.get('/', (req, res) => {
  res.send('Hello World!');
});

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running on localhost:${PORT}`);
        testLogger.info(`Server started on port ${PORT}`);
    });
}).catch(err => {
    console.log("Failed to connect to the database", err);
    process.exit(1);
});