import { verifySocketUser } from "../middleware/socketMiddleware.js"

let ioSocket = null
export const onlineUser = new Map() //we use map method here to save both of socketId and userId

export const initIo = (io) => {
    ioSocket = io
    ioSocket.use(verifySocketUser) 

    //===============connect to socket.io============
    ioSocket.on("connection", (socket) => {
        const userId = socket.user._id.toString();

        onlineUser.set(userId, socket.id);

        console.log("Connected:", socket.user.username);
        console.log("Map after set:", [...onlineUser.entries()]);

        socket.on("disconnect", () => {
            onlineUser.delete(userId);
            console.log("Map after delete:", [...onlineUser.entries()]);
        });
    });
}

export const getIo = () =>{
    if (ioSocket === null) {
       throw new Error("the io is not completed")
    }
    return ioSocket
}