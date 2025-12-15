# 🎨 יוצר דפי צביעה | AI Coloring Page Generator

Generate beautiful coloring pages for kids using Google Gemini AI. Simply enter any subject and get a printable A4 coloring page!

![Demo](https://img.shields.io/badge/Node.js-20+-green) ![License](https://img.shields.io/badge/license-MIT-blue)

## ✨ Features

- **AI-Powered Generation** - Creates black & white line art coloring pages
- **Hebrew Interface** - Full RTL support with Hebrew UI
- **Print Ready** - Optimized for A4 single-page printing
- **Recent Images** - Quick access to last 10 generated images (no API calls)
- **Rate Limiting** - Built-in protection (5 images per 5 minutes)
- **Docker Support** - Easy deployment with docker-compose

## 📸 Screenshot

<img width="1264" height="892" alt="image" src="https://github.com/user-attachments/assets/0f27c6ce-b2ef-4806-87e9-f96476168fa9" />

<img width="1009" height="906" alt="image" src="https://github.com/user-attachments/assets/23cb3e19-ce6f-4b25-87e5-b0c5a05d9ffa" />


## ⚠️ Important: API Key Requirements

This application uses **Google AI Studio (Gemini API)** for image generation.

> **The free tier will NOT work!** Image generation requires a **paid subscription** (Tier 1 or higher).

### Estimated Costs

| Model | Cost per Image |
|-------|----------------|
| gemini-2.0-flash-exp-image-generation | ~$0.04 - $0.08 |

*Costs may vary. Check [Google AI Studio pricing](https://ai.google.dev/pricing) for current rates.*

## 🚀 Quick Start

### Prerequisites

- Node.js 20+ (or Docker)
- Google AI Studio API key with **paid tier**

### 1. Get Your API Key

1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Create a new API key
3. **Enable billing** on your Google Cloud project
4. Upgrade to **Tier 1** (pay-as-you-go)

### 2. Setup

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/coloring-page-generator.git
cd coloring-page-generator

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env and add your API key
# GEMINI_API_KEY=your_api_key_here
```

### 3. Run

```bash
npm start
```

Open http://localhost:3000

## 🐳 Docker

```bash
# Build and run
docker-compose up -d --build

# View logs
docker-compose logs -f
```

Make sure your `.env` file contains your API key.

## 📁 Project Structure

```
├── server.js          # Express backend + Gemini API
├── public/
│   ├── index.html     # Hebrew UI
│   ├── style.css      # Light theme styling
│   └── app.js         # Frontend logic
├── generated/         # Saved images (persisted)
├── Dockerfile
├── docker-compose.yml
└── .env.example       # Template for API key
```

## 🔧 Configuration

| Variable | Description | Required |
|----------|-------------|----------|
| `GEMINI_API_KEY` | Google AI Studio API key | ✅ Yes |
| `PORT` | Server port (default: 3000) | No |

## 📝 License

MIT License - feel free to use for personal or commercial projects.

## 🙏 Credits

- Powered by [Google Gemini AI](https://ai.google.dev/)
- Built with ❤️ for kids who love coloring
