import jwt from "jsonwebtoken"
import { userModel } from "../models/usermodel.js"

export const verifyUser = async(req , res , next) =>{
    const token = req.cookies.accessToken
    console.log("Cookies:", req.cookies);
    console.log("Access Token:", req.cookies.accessToken);
    if (!token) {
        res.user = null
        console.log(req.method, req.originalUrl);
        console.log(req.cookies);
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
    } catch (error) {
        req.user = null; 
        res.status(401).json({msg:"Token invalid"});        
    }
}