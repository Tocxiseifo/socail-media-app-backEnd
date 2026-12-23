import jwt from "jsonwebtoken"
import { userModel } from "../models/usermodel.js"
console.log("VERIFY USER MIDDLEWARE");
export const verifyUser = async (req, res, next) => {
    const token = req.cookies.accessToken;

    console.log("TOKEN:", !!token);

    if (!token) {
        return res.status(401).json({ msg: "your token is invalid" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
        console.log("DECODED:", decoded);

        const user = await userModel.findById(decoded.id);
        console.log("USER:", user?._id);

        if (!user) {
            return res.status(404).json({ msg: "user not found" });
        }

        req.user = user;
        console.log("NEXT");
        next();
    } catch (error) {
        console.error(error);
        return res.status(401).json({ msg: error.message });
    }
};

// For public read routes (post detail, comments): guests are allowed through
// with req.user = null, while signed-in users still get personalized fields.
export const verifyUserOptional = async (req, res, next) => {
    const token = req.cookies?.accessToken
    if (!token) {
        req.user = null
        return next()
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY)
        req.user = await userModel.findById(decoded.id)
    } catch {
        req.user = null
    }
    next()
}