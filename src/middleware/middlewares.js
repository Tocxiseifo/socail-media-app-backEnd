import jwt from "jsonwebtoken"
import { userModel } from "../models/usermodel.js"

export const verifyUser = async(req , res , next) =>{
    const token = req.cookies.accessToken
    if (!token) {
        res.user = null
        return res.status(401).json({msg:"your token is invalid"})
    }
    try {
        const decoded = jwt.verify(token , process.env.JWT_SECRET_KEY)
        const user = await userModel.findById(decoded.id)
        if (!user) {
            return res.status(404).json({msg:"user not found"})            
        }
        req.user = user
        next()
    }catch (error) {
        console.error("VERIFY ERROR:", error);

        return res.status(401).json({
            msg: error.message
        });
    }
}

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