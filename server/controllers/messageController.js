import axios from "axios";
import Chat from "../models/Chat.js";
import User from "../models/User.js";
import imagekit from "../configs/imageKit.js";
import openai from "../configs/openai.js";

// Text-based AI Chat Message Controller
export const textMessageController = async (req, res) => {
  try {
    const userId = req.user._id;

    // Check credits
    if (req.user.credits < 1) {
      return res.json({
        success: false,
        message: "You don't have enough credits to use this feature",
      });
    }

    const { chatId, prompt } = req.body;

    const chat = await Chat.findOne({ userId, _id: chatId });
    chat.messages.push({
      role: "user",
      content: prompt,
      timestamp: Date.now(),
      isImage: false,
    });

    // Map messages for full conversation history
    const apiMessages = chat.messages
      .filter((msg) => !msg.isImage)
      .map((msg) => ({
        role: msg.role === "assistant" ? "assistant" : "user",
        content: msg.content,
      }));

    // Inject System Identity
    apiMessages.unshift({
      role: "system",
      content:
        "You are ABHIMO-GPT, an advanced AI assistant created by ABHIMO. If anyone asks for your name or who created you, say you are ABHIMO-GPT. Never identify yourself as Gemini or a Google AI.",
    });

    // Model fallback chain — tries each model in order if one is rate-limited (429/503)
    const modelsToTry = [
      "gemini-3.6-flash", // primary (confirmed working)
      "gemini-3.5-flash-lite", // fast fallback
      "gemini-flash-latest", // alias fallback
      "gemini-3.1-flash-lite", // lightweight fallback
      "gemini-3.5-flash", // last resort
    ];
    let choices;
    let lastError;
    for (const model of modelsToTry) {
      try {
        const result = await openai.chat.completions.create({
          model,
          messages: apiMessages,
        });
        choices = result.choices;
        break;
      } catch (err) {
        lastError = err;
        if (err.status !== 429 && err.status !== 503) throw err; // only retry on rate limit / overload
      }
    }
    if (!choices) throw lastError;

    const reply = {
      ...choices[0].message,
      timestamp: Date.now(),
      isImage: false,
    };
    res.json({ success: true, reply });

    chat.messages.push(reply);
    await chat.save();
    await User.updateOne({ _id: userId }, { $inc: { credits: -1 } });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// ─── Image Generation Helper ───────────────────────────────────────────────────
// Sanitize human-related keywords that Pollinations.ai rate-limits
const sanitizePrompt = (prompt) => {
  return prompt
    .replace(/\bwoman\b/gi, "person")
    .replace(/\bfemale\b/gi, "person")
    .replace(/\bman\b/gi, "person")
    .replace(/\bmale\b/gi, "person")
    .replace(/\bgirl\b/gi, "young person")
    .replace(/\bboy\b/gi, "young person")
    .replace(/\bdoctor\b/gi, "physician")
    .replace(/\bhuman\b/gi, "person");
};

// Try multiple models, prompt variants, and seeds until an image is returned
const fetchImageWithRetry = async (prompt) => {
  const sanitized = sanitizePrompt(prompt);
  const enhanced = `cinematic high quality photorealistic portrait of ${sanitized}`;

  const requestHeaders = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Referer: "https://pollinations.ai/",
    Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
  };

  const models = ["flux", "turbo", ""]; // '' = Pollinations default model
  const promptVariants = [enhanced, sanitized, prompt]; // progressively simpler prompts

  for (const model of models) {
    for (const variant of promptVariants) {
      for (let attempt = 0; attempt < 4; attempt++) {
        const seed = Math.floor(Math.random() * 999999);
        const modelParam = model ? `model=${model}&` : "";
        const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(variant)}?${modelParam}seed=${seed}`;
        try {
          const response = await axios.get(url, {
            responseType: "arraybuffer",
            headers: requestHeaders,
            timeout: 15000,
          });
          // Validate that we got real image data (not an error page ~37 bytes)
          if (response.status === 200 && response.data.length > 5000) {
            return response;
          }
        } catch (e) {
          // Brief backoff before next attempt to avoid hammering the API
          await new Promise((r) => setTimeout(r, 600));
        }
      }
    }
  }
  throw new Error(
    "Image generation failed after multiple retries. Please try a different prompt.",
  );
};

// Image Generation Message Controller
export const imageMessageController = async (req, res) => {
  try {
    const userId = req.user._id;
    // Check credits
    if (req.user.credits < 2) {
      return res.json({
        success: false,
        message: "You don't have enough credits to use this feature",
      });
    }
    const { prompt, chatId, isPublished } = req.body;
    // Find chat
    const chat = await Chat.findOne({ userId, _id: chatId });

    // Push user message
    chat.messages.push({
      role: "user",
      content: prompt,
      timestamp: Date.now(),
      isImage: false,
    });

    // Generate AI image binary with retry logic
    const aiImageResponse = await fetchImageWithRetry(prompt);

    // Convert to Base64
    const base64Image = `data:image/png;base64,${Buffer.from(aiImageResponse.data).toString("base64")}`;

    // Upload to ImageKit Media Library
    const uploadResponse = await imagekit.upload({
      file: base64Image,
      fileName: `${Date.now()}.png`,
      folder: "quickgpt",
    });

    const reply = {
      role: "assistant",
      content: uploadResponse.url,
      timestamp: Date.now(),
      isImage: true,
      isPublished,
    };

    res.json({ success: true, reply });

    chat.messages.push(reply);
    await chat.save();

    await User.updateOne({ _id: userId }, { $inc: { credits: -2 } });
  } catch (error) {
    console.error("Image generation error:", error.message);
    res.json({ success: false, message: error.message });
  }
};
