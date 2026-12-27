import dotenv from "dotenv";
import express, { Request, Response, NextFunction } from "express";
import authRoutes from "./routes/auth-routes";
import userRoutes from "./routes/user-realted-routes";
import { sendError } from "./shared/utils/response-utils";
import connectDb from "./shared/config/db";
import cors from "cors";
import { initKafka } from "./utils/init-kafka";
import { logger } from "./shared/utils/winston-logger";
import cookieParser from "cookie-parser";
import profileRouter from "./routes/profile-routes";

dotenv.config();

const app = express();
const MONGODB_URI = process.env.MONGODB_URI;
const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(cookieParser());
app.use(express.json());

app.use("/api/v1/profile", profileRouter);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/user" , userRoutes);

app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    const statusCode = typeof err === "object" && err !== null && "statusCode" in err
        && typeof err.statusCode === "number"
        ? err.statusCode
        : 500;
    return sendError(res, { statusCode, error: err });
})

app.listen(PORT, async () => {
    await connectDb(MONGODB_URI || "");
    logger.info(`AUTH-SERVICE is running on PORT: 👤 ${PORT}`);
    await initKafka();
})