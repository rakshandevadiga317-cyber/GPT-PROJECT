
# GPT-PROJECT
An AI-powered GPT chatbot that enables intelligent conversations, provides instant responses, and delivers a seamless user experience using modern web technologies.

# ABHIMO-GPT

ABHIMO-GPT is a professional, full-stack AI chatbot application. Designed with a sleek monochrome aesthetic, it supports text conversations and high-quality image generation.

## Features

* **Database Storage**: Securely stores users, conversations, messages, and all relevant chatbot history in MongoDB.
* **Backend API**: Robust Express.js backend for sending questions and receiving real-time AI responses using Gemini and Pollinations AI.
* **Error Handling & Validation**: Comprehensive input validation and resilient error handling (including automatic AI model fallback chains and rate-limit bypassing).
* **Loading States**: Real-time loading indicators while the chatbot is processing and generating requests.
* **Responsive Design**: A fully responsive interface that works flawlessly across both desktop and mobile screens.
* **Premium Branding**: Custom ABHIMO-GPT professional vector graphics and system identity prompts.

## Tech Stack
* **Frontend**: React.js, Tailwind CSS, Vite
* **Backend**: Node.js, Express.js
* **Database**: MongoDB, Mongoose
* **AI Models**: Google Gemini (Text), Pollinations AI (Images)
* **Media Storage**: ImageKit

## Database Schema

The application uses MongoDB (via Mongoose) with three main collections:

* **User**: Stores user details (`name`, `email`, hashed `password`) and credit balance (`credits`).
* **Chat**: Manages conversations, containing the `userId`, conversation `name`, and an array of `messages` (recording role, content, timestamp, and image flags).
* **Transaction**: Tracks user payments and credit purchases, storing `userId`, `planId`, `amount`, `credits`, and `isPaid` status.

---

## Getting Started

Follow these steps to set up the project locally.

### 1. Prerequisites
* Node.js (v18 or higher)
* MongoDB database URI
* ImageKit API keys
* Gemini API Key

### 2. Environment Variables

#### Backend (`server/.env`)
Create a `.env` file in the `server` directory and add the following keys:
```env
PORT=3000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
GEMINI_API_KEY=your_gemini_api_key

IMAGEKIT_URL_ENDPOINT=your_imagekit_url_endpoint
IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
```

#### Frontend (`client/.env`)
Create a `.env` file in the `client` directory:
```env
VITE_SERVER_URL=http://localhost:3000
```

### 3. Installation & Run Commands

#### Starting the Backend
Open a terminal, navigate to the server folder, install dependencies, and start the development server:
```bash
cd server
npm install
npm run dev
```

#### Starting the Frontend
Open a second terminal, navigate to the client folder, install dependencies, and start the React application:
```bash
cd client
npm install
npm run dev
```

### 4. Usage
Once both servers are running, open the local URL provided by Vite (usually `http://localhost:5173`) in your browser to interact with ABHIMO-GPT!

