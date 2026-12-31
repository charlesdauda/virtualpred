import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { allowedOrigins } from "./config/env.js";
import authRouter from "./routes/auth.js";
import paymentRouter from "./routes/payments.js";
import predictionRouter from "./routes/predictions.js";
import adminAuthRouter from "./routes/adminAuth.js";
import adminRouter from "./routes/admin.js";
import efootballRouter from "./routes/efootball.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin is not allowed by CORS"));
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: "8mb" }));
app.use(cookieParser());

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    error: "Too many attempts. Try again in a few minutes.",
  },
});

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/signup", authLimiter);
app.use("/api/auth/forgot-password", authLimiter);
app.use("/api/auth/reset-password", authLimiter);

app.use("/api/admin/auth/login", authLimiter);
app.use("/api/admin/auth/forgot-password", authLimiter);
app.use("/api/admin/auth/reset-password", authLimiter);

app.use("/api/auth", authRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/predictions", predictionRouter);
app.use("/api/efootball", efootballRouter);
app.use("/api/admin/auth", adminAuthRouter);
app.use("/api/admin", adminRouter);

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: "Something went wrong." });
});

export default app;