import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { sendError, sendResponse } from "../utils/response-utils";
import { ApiError } from "../utils/api-error";

export interface IAuthRequest extends Request {
    userId?: mongoose.Types.ObjectId;
}

export const authMiddleware = async (req: IAuthRequest, res: Response, next: NextFunction) => {
    try {
        const headers = req.headers.authorization;
        if (!headers) {
            console.log("Headers not present !")
            throw ApiError(StatusCodes.UNAUTHORIZED, "Unauthorized - Headers not found !");
        }

        const token = headers.split(" ")[1];
        if (!token) {
            return sendError(res, {
                statusCode: StatusCodes.UNAUTHORIZED,
                message: "JWT Token not found !",
            })
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: mongoose.Types.ObjectId }
        if (!decoded.userId) {
            return sendError(res, {
                statusCode: StatusCodes.CONFLICT,
                message: "Token not decoded !",
            })
        }

        req.userId = decoded.userId;
        next();
    } catch (error: any) {

        console.log(" AUTH ERROR:", error);

        if (typeof error?.statusCode === "number") {
            return sendError(res, {
                statusCode: error.statusCode,
                message: error.message || "Authentication failed",
            });
        }

        if (error?.name === "TokenExpiredError") {
            return sendError(res, {
                statusCode: 401,
                message: "jwt expired"
            });
        }
        

        if (error?.name === "JsonWebTokenError") {
            return sendError(res, {
                statusCode: 401,
                message: "invalid token"
            });
        }

        return sendError(res, {
            statusCode: 500,
            message: error.message || "Authentication failed"
        });
    }
}