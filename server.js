require('dotenv').config();
const express = require('express');
const { GoogleGenAI } = require('@google/genai');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Gemini with API key
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Create generated images folder if it doesn't exist
const GENERATED_DIR = path.join(__dirname, 'generated');
if (!fs.existsSync(GENERATED_DIR)) {
    fs.mkdirSync(GENERATED_DIR, { recursive: true });
}

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Rate limiting configuration
const RATE_LIMIT_MAX = 5;  // Max requests
const RATE_LIMIT_WINDOW = 5 * 60 * 1000;  // 5 minutes in ms
const rateLimitMap = new Map();

// Rate limiter middleware for generate endpoint
function rateLimiter(req, res, next) {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();

    if (!rateLimitMap.has(ip)) {
        rateLimitMap.set(ip, []);
    }

    // Filter out old timestamps
    const timestamps = rateLimitMap.get(ip).filter(t => now - t < RATE_LIMIT_WINDOW);

    if (timestamps.length >= RATE_LIMIT_MAX) {
        const oldestRequest = Math.min(...timestamps);
        const waitTime = Math.ceil((RATE_LIMIT_WINDOW - (now - oldestRequest)) / 1000 / 60);
        return res.status(429).json({
            error: `הגעת למגבלת היצירות. נסה שוב בעוד ${waitTime} דקות.`,
            retryAfter: waitTime
        });
    }

    timestamps.push(now);
    rateLimitMap.set(ip, timestamps);
    next();
}

// Clean up old rate limit entries periodically
setInterval(() => {
    const now = Date.now();
    for (const [ip, timestamps] of rateLimitMap.entries()) {
        const valid = timestamps.filter(t => now - t < RATE_LIMIT_WINDOW);
        if (valid.length === 0) {
            rateLimitMap.delete(ip);
        } else {
            rateLimitMap.set(ip, valid);
        }
    }
}, 60000);  // Clean every minute

// Helper function to sanitize filename
function sanitizeFilename(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .substring(0, 50);
}

// Helper function to save image with metadata
function saveGeneratedImage(imageData, subject) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const sanitizedSubject = sanitizeFilename(subject);
    const filename = `${timestamp}_${sanitizedSubject}`;

    // Save image
    const imagePath = path.join(GENERATED_DIR, `${filename}.png`);
    const imageBuffer = Buffer.from(imageData, 'base64');
    fs.writeFileSync(imagePath, imageBuffer);

    // Save metadata (prompt)
    const metadataPath = path.join(GENERATED_DIR, `${filename}.json`);
    const metadata = {
        subject: subject,
        timestamp: new Date().toISOString(),
        imagePath: `${filename}.png`
    };
    fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

    console.log(`Saved image: ${filename}.png`);
    return filename;
}

// Generate coloring page endpoint (with rate limiting)
app.post('/api/generate', rateLimiter, async (req, res) => {
    try {
        const { subject } = req.body;

        if (!subject || subject.trim() === '') {
            return res.status(400).json({ error: 'יש להזין נושא לדף הצביעה' });
        }

        console.log(`Generating coloring page for: ${subject}`);

        const prompt = `Create a children's coloring page illustration of ${subject}. 
        The image MUST be:
        - Black and white line art ONLY - absolutely no colors, no shading, no gray tones, no gradients
        - Pure black outlines on a pure white background
        - Clean, bold outlines suitable for coloring with crayons or markers
        - Simple enough for children to color but detailed enough to be interesting  
        - In a cute, friendly cartoon style
        - Centered composition with good proportions
        - No text, no watermarks, no signatures
        
        This is a printable coloring page that children will color in themselves, so it must have only black lines on white.`;

        // Use Gemini 2.0 Flash with image generation capability
        console.log('Generating image with gemini-2.0-flash-exp-image-generation...');

        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash-exp-image-generation',
            contents: prompt,
            config: {
                responseModalities: ['image', 'text'],
            }
        });

        // Check for image in the response
        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    const imageData = part.inlineData.data;
                    const mimeType = part.inlineData.mimeType || 'image/png';

                    // Save the image and metadata
                    const savedFilename = saveGeneratedImage(imageData, subject);

                    console.log('Success! Image generated and saved.');
                    res.json({
                        success: true,
                        image: `data:${mimeType};base64,${imageData}`,
                        subject: subject,
                        savedAs: savedFilename
                    });
                    return;
                }
            }
        }

        throw new Error('לא נוצרה תמונה. נסה שוב.');

    } catch (error) {
        console.error('Generation error:', error.message?.substring(0, 300));

        if (error.message?.includes('API key') || error.message?.includes('API_KEY')) {
            return res.status(401).json({ error: 'מפתח API לא תקין.' });
        }
        if (error.message?.includes('quota') || error.message?.includes('QUOTA') || error.status === 429) {
            return res.status(429).json({ error: 'חרגת ממכסת ה-API. המתן ונסה שוב.' });
        }
        if (error.message?.includes('blocked') || error.message?.includes('safety') || error.message?.includes('SAFETY')) {
            return res.status(400).json({ error: 'הנושא נחסם על ידי מסנני בטיחות. נסה נושא אחר.' });
        }

        res.status(500).json({
            error: 'יצירת התמונה נכשלה. נסה שוב.',
            details: error.message?.substring(0, 150)
        });
    }
});

// Get recent generated images (last 5)
app.get('/api/recent', (req, res) => {
    try {
        const files = fs.readdirSync(GENERATED_DIR);
        const jsonFiles = files.filter(f => f.endsWith('.json'));

        // Sort by timestamp (newest first) and take last 5
        const recent = jsonFiles
            .map(f => {
                const content = JSON.parse(fs.readFileSync(path.join(GENERATED_DIR, f), 'utf8'));
                content.filename = f.replace('.json', '');
                return content;
            })
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            .slice(0, 10);

        res.json({ success: true, images: recent });
    } catch (error) {
        console.error('Error getting recent images:', error);
        res.json({ success: true, images: [] });
    }
});

// Serve saved images
app.get('/api/image/:filename', (req, res) => {
    try {
        const filename = req.params.filename;
        const imagePath = path.join(GENERATED_DIR, `${filename}.png`);

        if (fs.existsSync(imagePath)) {
            const imageData = fs.readFileSync(imagePath);
            const base64 = imageData.toString('base64');
            res.json({
                success: true,
                image: `data:image/png;base64,${base64}`
            });
        } else {
            res.status(404).json({ error: 'התמונה לא נמצאה' });
        }
    } catch (error) {
        res.status(500).json({ error: 'טעינת התמונה נכשלה' });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Coloring Page Generator is running!' });
});

// Start server
app.listen(PORT, () => {
    console.log(`🎨 Coloring Page Generator running at http://localhost:${PORT}`);
    console.log(`📁 Images saved to: ${GENERATED_DIR}`);
    console.log(`   Open your browser and start creating!`);
});
