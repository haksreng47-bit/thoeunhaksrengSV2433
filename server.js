const express = require('express');
require('dotenv').config();
const axios = require('axios');
const PORT = 4000;
const app = express();
const path = require('path');
const bodyParser= require("body-parser");
const fs= require("fs");
const FormData= require("form-data");

// Data support text UNICODE
app.use(bodyParser.urlencoded({ extended: true}));
app.use(bodyParser.json());

// Access to Public Folder
app.use(express.static(path.join(__dirname, 'public')));

// Get Welcome to Nodejs
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Check Verification BOT_TOKEN and CHAT_ID
if (!process.env.BOT_TOKEN || !process.env.CHAT_ID) {
  console.log("Invalid BOT_TOKEN or CHAT_ID");
  process.exit(1);
}else {
  console.log("BOT_TOKEN and CHAT_ID Load successfully");
  console.log(`BOT_TOKEN: ${process.env.BOT_TOKEN}`);
  console.log(`CHAT_ID: ${process.env.CHAT_ID}`);
}

// Check Connection Telegram BOT
async function checkTelegram() {
  try {
    const response = await axios.get(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/getMe`);
    if (response.data.ok) {
      console.log("Telegram Bot connected successfully!:");
      console.log("Bot Name:", response.data.result.username);
    }
    await axios.post(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`, {
      chat_id: process.env.CHAT_ID,
      text: "Welcome to Telegram BOT using Nodejs!",
    });
    console.log("Test message sent to Telegram successfully!");
  } catch (error) {
    console.log("Nodejs cannot connected to Telegram Bot:", error.message);
  }
}
// 📸 Function to send image to Telegram (FIXED VERSION)
async function sendImageToTelegram(imagePath, caption = "") {
  try {
    // Get the absolute file path
    const absolutePath = path.join(__dirname, "public", imagePath);

    // Check if file exists
    if (!fs.existsSync(absolutePath)) {
      console.log("❌ Image file not found:", absolutePath);
      return { success: false, message: "Image file not found" };
    }

    // Create form data
    const formData = new FormData();
    formData.append("chat_id", process.env.CHAT_ID);
    formData.append("photo", fs.createReadStream(absolutePath));
    formData.append("caption", caption);

    // Send photo using multipart/form-data
    const response = await axios.post(
      `https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendPhoto`,
      formData,
      {
        headers: formData.getHeaders(),
      },
    );
    if (response.data.ok) {
      console.log("✅ Image sent to Telegram successfully!");
      return { success: true, message: "Image sent successfully" };
    } else {
      console.log("❌ Failed to send image:", response.data);
      return { success: false, message: "Failed to send image" };
    }
  } catch (error) {
    console.log(
      "❌ Error sending image:",
      error.response?.data || error.message,
    );
    return { success: false, message: "Failed to send image" };
  }
}

// Call function checkTelegram
checkTelegram();

// Startup Server nodejs (moved after checkTelegram)
app.listen(PORT, () => {
  console.log(`Server is running with http://localhost:${PORT}`);
});

app.post("/send", async(req, res) => {
  const { fullname, email, position, description } = req.body;
  const message = `*SENT NOTIFICATION*\nfullname: ${fullname}\nemail: ${email}\nposition: ${position}\ndescription: ${description}`;
  
  try {
    await axios.post(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`, {
      chat_id: process.env.CHAT_ID,
      text: message,
      parse_mode: "Markdown",
    });
    // Create Function sent text & images
    await sendImageToTelegram(
      "/Images/vanda.jpg",
      "Thanks for sent your images.");
    return res.send("Input text on form sent to telegram successfully!");
  } catch (error) {
    console.error("Telegram Error:", error.response?.data || error.message);
    res.status(500).json({ success: false, message: "Message sent to telegram error!" });
  }
});