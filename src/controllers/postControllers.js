import { commentModel } from "../models/commentModel.js"
import { likeModel } from "../models/likeModel.js"
import { notificationModel } from "../models/notificationModel.js"
import { postModel } from "../models/postmodel.js"
import { getIo, onlineUser } from "../socket/socket.js"

//====================create post=====================
export const createPost = async (req , res) => {
    try {
        if (!req.user._id) {
            return res.status(401).json({msg:'unauthorized'})
        }
        const {content , Image = []} = req.body
        const createPost = await postModel.create({ author:req.user._id ,content , Image})
        await createPost.populate(
            "author",
            "username displayName avatar"
        );
        return res.status(201).json({msg:"post created successfully" , post:createPost})
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}

//====================fetch all posts=====================
export const getFeed = async (req , res) => {
    try {
        const getAllFeed = await postModel.find().sort({ createdAt: -1 }).populate('author' , 'username displayName avatar').lean()
        const feedWithLikeStatute = await Promise.all(
            getAllFeed.map(async(post) =>{
                if (!req.user) {
                    return {
                        ...post,
                        likedByMe: false,
                    };
                }
                const liked =   await likeModel.findOne({
                    post:post._id,
                    user:req.user._id
                }) 
                return {
                    ...post,
                    likedByMe:!!liked,
                }
            })
        )
        return res.status(200).json({msg:"feeds fetched successfully" , feeds:feedWithLikeStatute})
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}

//====================fetch specific post=====================
export const getPost = async (req , res) => {
    try {
        const {id} = req.params
        const getPostById = await postModel.findById(id).populate('author' , 'displayName username avatar')
        if (!getPostById) {
            return res.status(400).json({msg:"couldn't find this user"})
        }
        // Personalize like state for signed-in viewers, matching getFeed.
        let likedByMe = false
        if (req.user) {
            const liked = await likeModel.exists({ post: getPostById._id, user: req.user._id })
            likedByMe = Boolean(liked)
        }
        return res.status(200).json({msg:"post fetched successfully" , post:{ ...getPostById.toObject(), likedByMe }})
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}

//====================edit post=====================
export const editPost = async (req , res) => {
    try{
        if (!req.user._id) {
            return res.status(401).json({msg:'unauthorized'})
        }
        const {content , Image} = req.body
        const {id} = req.params 
        const getPostById = await postModel.findByIdAndUpdate(id , {content , Image} , {new:true})
        if (!getPostById) {
            return res.status(400).json({msg:"couldn't find this user"})
        }
        return res.status(200).json({msg:"post edited successfully" , editedPost:getPostById})
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}
//====================delete post=====================
export const deletePost = async (req , res) => {
    try{
        if (!req.user._id) {
            return res.status(401).json({msg:'unauthorized'})
        }
        const {id} = req.params 
        const getPostById = await postModel.findByIdAndDelete(id)
        if (!getPostById) {
            return res.status(400).json({msg:"couldn't find this user"})
        }
        return res.status(200).json({msg:"post deleted successfully" , deletedPost:getPostById})
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}

//====================create like=====================
export const createLike = async (req , res) => {
    try {
        if (!req.user) {
            return res.status(401).json({msg:'unauthorized'})
        }
        const {id} = req.params
        const post = await postModel.findById(id)
        if (!post) {
            return res.status(404).json({msg:"this post not found"})
        }
        const getLike = await likeModel.findOne({
            user:req.user._id ,
            post:post._id
        })
        if (getLike) {
            return res.status(409).json({msg:"user already liked this post"})
        }
        const like = await likeModel.create({
            user:req.user._id,
            post:post._id
        })
        post.likeCount += 1 
        await post.save();
        if(post.author.toString() !== req.user._id.toString()){ //use toString() function to convert the object into string so you can compare between them
            const notification =  await notificationModel.create({
                recipient:post.author,
                type:"like",
                sender:req.user._id,
                targetId:post._id    
            })
            const socketId = onlineUser.get(post.author.toString())
            if (socketId) {
                const io = getIo()
                await notification.populate('sender' , 'username displayName avatar')
                io.to(socketId).emit("notification" ,notification)
            }
        }
        res.status(201).json({msg:"you like this post" , likeCount: post.likeCount ,likedByMe: true}) 
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}

//====================delete like=====================
export const deleteLike = async (req , res) => {
    try {
        if (!req.user._id) {
            return res.status(401).json({msg:'unauthorized'})
        }
        const {id} = req.params
        const post = await postModel.findById(id)
        if (!post) {
            return res.status(404).json({msg:"couldn't find this post"})
        }
        const getLike = await likeModel.findOne({
            user:req.user._id ,
            post:post._id
        })
        if (!getLike) {
            return res.status(404).json({msg:"you can't remove cause u already remove your like"})
        }
        const removeLike = await likeModel.findByIdAndDelete(getLike._id)
        post.likeCount-- 
        await post.save();
        res.status(200).json({msg:"you like this post"  , likeCount: post.likeCount , likedByMe: false}) 
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}

//====================create comment=====================
export const createComment = async (req , res) => {
    try {
        if (!req.user) {
            return res.status(401).json({msg:'unauthorized'})
        }
        const {id} = req.params
        const {content} = req.body
        const post = await postModel.findById(id)
        if (!post) {
            return res.status(404).json({msg:"couldn't find this post"})
        }
        const createComment = await commentModel.create({
            post:post._id,
            author:req.user._id,
            content:content
        })
        await createComment.populate('author' , 'displayName username avatar')
        post.commentCount += 1
        await post.save()
        if(post.author.toString() !== req.user._id.toString()){ //use toString() function to convert the object into string so you can compare between them
            const notification = await notificationModel.create({
                recipient:post.author,
                type:"comment",
                sender:req.user._id,
                targetId:post._id    
            })
            const socketId = onlineUser.get(post.author.toString())
            if (socketId) {
                const io = getIo()
                await notification.populate('sender' , 'username displayName avatar')
                io.to(socketId).emit("notification" ,notification)
            }
        }
        res.status(201).json({msg:"comment added successfully" , comment:createComment , commentCount: post.commentCount})
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}

//====================fetch all comment=====================
export const getComments = async (req , res) => {
    try {
        const {id} = req.params
        const getAllComment = await commentModel.find({post: id}).populate("author", "username displayName avatar").sort({ createdAt: -1 })
        res.status(200).json({msg:"comment fetched successfully" , comments:getAllComment})
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}

//====================edit comment=====================
export const editComment = async (req , res) => {
    try {
        if (!req.user) {
            return res.status(401).json({msg:'unauthorized'})
        }
        const {id} = req.params
        const {content} = req.body
        const post = await postModel.findById(id)
        if (!post) {
            return res.status(404).json({msg:"couldn't find this post"})
        }
        const editComment = await commentModel.findByIdAndUpdate(id , {content})
        res.status(200).json({msg:"comment edited successfully" , editedComment:editComment})
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}

//====================delete comment=====================
export const deleteComment = async (req , res) => {
    try {
        if (!req.user) {
            return res.status(401).json({msg:'unauthorized'})
        }
        const {id} = req.params
        const comment = await commentModel.findById(id)
        if (!comment) {
            return res.status(404).json({ msg: "Comment not found" });
        }
        if (comment.author.toString() !== req.user._id.toString()) {
            return res.status(403).json({msg:"you aren't allow to delete this comment"})   
        }
        const post = await postModel.findById(comment.post)
        if (!post) {
            return res.status(404).json({msg:"couldn't find this post"})
        }
        await comment.deleteOne()
        post.commentCount = Math.max(0, post.commentCount - 1);
        await post.save()
        res.status(200).json({msg:"comment deleted successfully"})
    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: error.message });
    }
}