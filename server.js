const express = require("express");
const cors = require("cors");

const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");

const serviceAccount = require("./serviceAccountKey.json");

// Initialize Firebase
initializeApp({
    credential: cert(serviceAccount),
});

const db = getFirestore();
const messaging = getMessaging();

const app = express();

app.use(cors());
app.use(express.json());

// Test Route
app.get("/", (req, res) => {
    res.send("StudyHub Backend is Running!");
});

// Send Notification
app.post("/sendNotification", async (req, res) => {
    try {
        const { userId, username, title } = req.body;

        // Get all users
        const usersSnapshot = await db.collection("users").get();

        const tokens = [];

        usersSnapshot.forEach((doc) => {
            const data = doc.data();

            // Don't notify the person who posted
            if (doc.id !== userId && data.fcmToken) {
                tokens.push(data.fcmToken);
            }
        });

        if (tokens.length === 0) {
            return res.json({
                success: false,
                message: "No users to notify."
            });
        }

        const message = {
            notification: {
                title: "📚 New UPSC Post",
                body: `${username} posted: ${title}`
            },
            tokens: tokens
        };

        const response = await messaging.sendEachForMulticast(message);

        res.json({
            success: true,
            sent: response.successCount,
            failed: response.failureCount
        });

    } catch (error) {
        console.error("Error:", error);

        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});