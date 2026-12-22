const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");

const router = express.Router();

function createToken(user) {
    return jwt.sign(
        { userId: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
}

function publicUser(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        skillCredits: user.skillCredits,
        role: user.role,
        emailVerified: user.emailVerified
    };
}

function randomOtp() {
    return String(crypto.randomInt(100000, 1000000));
}

function normalizeEmail(value) {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function otpMatches(user, otp) {
    return (
        Boolean(user) &&
        typeof otp === "string" &&
        otp.length > 0 &&
        Boolean(user.otp) &&
        user.otp === otp
    );
}

router.post("/register", async (req, res) => {
    try {
        const { name, password } = req.body;
        const email = normalizeEmail(req.body.email);

        if (typeof name !== "string" || !name.trim() || !email || typeof password !== "string" || !password) {
            return res.status(400).json({
                message: "Name, email and password are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: "User already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const otp = randomOtp();
        const isFirstUser = (await User.countDocuments()) === 0;

        const user = await User.create({
            name: name.trim(),
            email,
            password: hashedPassword,
            role: isFirstUser ? "admin" : "user",
            otp,
            otpExpires: new Date(Date.now() + 15 * 60 * 1000)
        });

        const token = createToken(user);

        res.status(201).json({
            message: "User registered. Verify email with the OTP shown (demo).",
            token,
            otp,
            user: publicUser(user)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/login", async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const { password } = req.body;

        if (!email || typeof password !== "string" || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const passwordMatch = await bcrypt.compare(password, user.password);

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (user.suspended) {
            return res.status(403).json({
                message: "This account has been suspended"
            });
        }

        const token = createToken(user);

        res.json({
            message: "Login successful",
            token,
            user: publicUser(user)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/google", async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const name = typeof req.body.name === "string" ? req.body.name.trim() : "";

        if (!email) {
            return res.status(400).json({
                message: "Google email is required"
            });
        }

        let user = await User.findOne({ email });

        if (!user) {
            const hashedPassword = await bcrypt.hash(
                `google-${Date.now()}`,
                10
            );
            const isFirstUser = (await User.countDocuments()) === 0;

            user = await User.create({
                name: name || email.split("@")[0],
                email,
                password: hashedPassword,
                googleId: email,
                emailVerified: true,
                role: isFirstUser ? "admin" : "user"
            });
        }

        if (user.suspended) {
            return res.status(403).json({
                message: "This account has been suspended"
            });
        }

        const token = createToken(user);

        res.json({
            message: "Google sign-in successful",
            token,
            user: publicUser(user)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/verify-otp", async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const { otp } = req.body;
        const user = await User.findOne({ email });

        if (!otpMatches(user, otp)) {
            return res.status(400).json({ message: "Invalid OTP" });
        }

        if (user.otpExpires && user.otpExpires < new Date()) {
            return res.status(400).json({ message: "OTP expired" });
        }

        user.emailVerified = true;
        user.otp = "";
        user.otpExpires = undefined;
        await user.save();

        res.json({ message: "Email verified successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/forgot-password", async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const otp = randomOtp();
        user.otp = otp;
        user.otpExpires = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();

        res.json({
            message: "Password reset OTP generated (demo).",
            otp
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/reset-password", async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const { otp, password } = req.body;
        const user = await User.findOne({ email });

        if (!otpMatches(user, otp)) {
            return res.status(400).json({ message: "Invalid OTP" });
        }

        if (typeof password !== "string" || password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        if (user.otpExpires && user.otpExpires < new Date()) {
            return res.status(400).json({ message: "OTP expired" });
        }

        user.password = await bcrypt.hash(password, 10);
        user.otp = "";
        user.otpExpires = undefined;
        await user.save();

        res.json({ message: "Password reset successful" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
