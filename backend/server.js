const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/user");
const skillRoutes = require("./routes/skills");
const matchingRoutes = require("./routes/matching");
const sessionRoutes = require("./routes/sessions");
const reviewRoutes = require("./routes/reviews");
const adminRoutes = require("./routes/admin");
const notificationRoutes = require("./routes/notifications");
const progressRoutes = require("./routes/progress");
const communityRoutes = require("./routes/community");
const reportRoutes = require("./routes/reports");
const walletRoutes = require("./routes/wallet");
const leaderboardRoutes = require("./routes/leaderboard");
const recommendationRoutes = require("./routes/recommendations");
const messageRoutes = require("./routes/messages");
const Category = require("./models/Category");
const Message = require("./models/Message");
const User = require("./models/User");
const jwt = require("jsonwebtoken");
const { canAccessRoom } = require("./utils/rooms");
const { DEFAULT_CATEGORIES } = require("./utils/categories");

const CLIENT_ORIGINS = (
    process.env.CLIENT_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173"
).split(",");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: CLIENT_ORIGINS,
        methods: ["GET", "POST"]
    }
});

app.use(cors({ origin: CLIENT_ORIGINS }));
app.use(express.json({ limit: "100kb" }));
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/matching", matchingRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/community", communityRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/messages", messageRoutes);

app.get("/", (req, res) => {
    res.json({
        message: "SkillXchange Backend is running!"
    });
});

io.use(async (socket, next) => {
    try {
        const decoded = jwt.verify(
            socket.handshake.auth?.token,
            process.env.JWT_SECRET
        );
        const user = await User.findById(decoded.userId).select("name suspended");

        if (!user || user.suspended) {
            return next(new Error("Unauthorized"));
        }

        socket.userId = String(user._id);
        socket.userName = user.name;
        next();
    } catch {
        next(new Error("Unauthorized"));
    }
});

io.on("connection", (socket) => {
    socket.on("join_room", async (room) => {
        try {
            if (await canAccessRoom(socket.userId, room)) {
                socket.join(room);
            }
        } catch (error) {
            console.error(error);
        }
    });

    socket.on("send_message", async (data) => {
        try {
            const room = data?.room;
            const text = typeof data?.text === "string" ? data.text.trim().slice(0, 2000) : "";

            if (!text || !socket.rooms.has(room)) return;

            await Message.create({
                room,
                sender: socket.userName,
                text
            });

            io.to(room).emit("receive_message", {
                room,
                sender: socket.userName,
                text
            });
        } catch (error) {
            console.error(error);
        }
    });
});

async function seedCategories() {
    const count = await Category.countDocuments();
    if (!count) {
        await Category.insertMany(
            DEFAULT_CATEGORIES.map((name) => ({ name }))
        );
    }
}

mongoose
    .connect(process.env.MONGO_URI)
    .then(async () => {
        console.log("MongoDB connected successfully!");
        await seedCategories();

        const port = process.env.PORT || 5000;

        server.listen(port, () => {
            console.log(`Server running on http://localhost:${port}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    });
