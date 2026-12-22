import jwt from 'jsonwebtoken'
import { userModel } from '../models/usermodel.js'

export const verifySocketUser = async (socket , next) => {
    const headerValue = socket.handshake.headers.cookie
    if (!headerValue) {
        socket.user = null
        return next(new Error("Authentication failed"))
    }
    
    // console.log(cookie);
    const cookies = Object.fromEntries(
    headerValue
        .split("; ")
        .map((item) => item.split("="))
    );
    console.log(cookies);
    const token = cookies.accessToken
    if (!token) {
        socket.user = null
        return next(new Error("stop token is filed"))
    }
    try {
        const decoded = jwt.verify(token , process.env.JWT_SECRET_KEY)
        const userToken = await userModel.findById(decoded.id)
        if (!userToken) {
            return next(new Error("user not found"))
        }
        socket.user = userToken
        next()
    } catch (error) {
        socket.user = null; 
        return next(new Error("Token invalid"))
    }
}