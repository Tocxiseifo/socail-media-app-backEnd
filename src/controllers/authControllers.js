import jwt from "jsonwebtoken"
import { userModel } from "../models/usermodel.js"
import bcrypt from 'bcryptjs'
export const register = async (req , res) => {
    try {
        const {email , username , displayName , password} = req.body
        const user = await userModel.findOne({
            $or:[
                {email},
                {username},
                {displayName}
            ]
        })
        if (user) {
            return res.status(404).json({msg:"this email or userName or displayName is used already"})
        }
        const hashPassword =await bcrypt.hash(password , 10)  

        const newUser = await userModel.create({email , username , displayName , password:hashPassword})
        const token = jwt.sign({id:newUser._id} , process.env.JWT_SECRET_KEY , {expiresIn:'1d'})
        return res.status(201).json({msg:"user made successfully" , user:{ id:newUser._id, username:newUser.username, email:newUser.email, displayName:newUser.displayName} , token})
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}

export const logIn = async (req , res) => {
    try {
        const {email , password} = req.body
        const user = await userModel.findOne({email})
        if (!user) {
            return res.status(400).json({msg:"email or password is wrong"})
        }
        const comperePassword = await bcrypt.compare(password , user.password)
        if (comperePassword) {
            const accessToken = jwt.sign({id:user._id} , process.env.JWT_SECRET_KEY , {expiresIn:'1d'})
            const refreshToken = jwt.sign({id:user._id} , process.env.JWT_SECRET_KEY , {expiresIn:'30d'})
            user.refreshToken = refreshToken
            await user.save()
            res.cookie("accessToken" ,accessToken , {
                httpOnly:true,
                secure:process.env.NODE_ENV === "production" ,
                sameSite:"lax",
                maxAge:24 * 60 * 60 * 1000 , //day
            })
            res.cookie("refreshToken" ,refreshToken , {
                httpOnly:true,
                secure:process.env.NODE_ENV === "production" ,
                sameSite:"lax",
                maxAge:30 * 24 * 60 * 60 * 1000 , //30 day
            })
            return res.status(200).json({user:{id:user._id ,username:user.username  , email:user.email} ,  msg:"user login successfully"})
        }else{
            return res.status(400).json({msg:'wrong email or password !'})   
        }
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}

export const getMe = async (req , res) => {
    try {
        const user = req.user
        return res.status(200).json({
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                displayName: user.displayName,
                avatar: user.avatar,
            },
        })
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}

export const logOut = async (req , res) => {
    try {
        const logOut = await userModel.findByIdAndUpdate(req.user._id , {$unset:{refreshToken: ''}} , {new:true})
        if (!logOut) {
            return res.status(404).json({msg:"couldn't find this user"})
        }
        res.clearCookie("accessToken", {
            httpOnly:true,
            secure:process.env.NODE_ENV === "production" ,
            sameSite:"lax",
        });
        res.clearCookie("refreshToken" , {
            httpOnly:true,
            secure:process.env.NODE_ENV === "production" ,
            sameSite:"lax",
        });
        return res.status(200).json({logout:logOut , msg:"user logged out successfully"})
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
} 