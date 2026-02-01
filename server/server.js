require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const rateLimit = require('express-rate-limit');
const { OpenAI } = require('openai');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();

// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:8000',
    credentials: true
}));
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
});
app.use(limiter);

// Initialize LLM clients
let openaiClient = null;
let geminiClient = null;

if (process.env.OPENAI_API_KEY) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

if (process.env.GEMINI_API_KEY) {
    geminiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

// In-memory storage for sessions
const chatSessions = new Map();

// ============ CHAT ENDPOINT ============
app.post('/api/chat', async (req, res) => {
    try {
        const { message, sessionId, pdfContent = '', subject = 'General' } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        // Initialize or get session
        if (!chatSessions.has(sessionId)) {
            chatSessions.set(sessionId, []);
        }

        const messages = chatSessions.get(sessionId);
        
        // Build system prompt
        let systemPrompt = `You are an AI tutor helping students study effectively. 
Be concise, supportive, and encourage active learning. 
Subject: ${subject}`;

        if (pdfContent) {
            systemPrompt += `\n\nContext from study material:\n${pdfContent.substring(0, 2000)}`;
        }

        // Add user message
        messages.push({ role: 'user', content: message });

        // Get LLM response
        let response;
        const provider = process.env.LLM_PROVIDER || 'openai';

        if (provider === 'gemini' && geminiClient) {
            response = await getGeminiResponse(systemPrompt, messages);
        } else if (openaiClient) {
            response = await getOpenAIResponse(systemPrompt, messages);
        } else {
            return res.status(500).json({ error: 'No LLM provider configured' });
        }

        // Add assistant response to history
        messages.push({ role: 'assistant', content: response });

        // Keep only last 10 messages to save memory
        if (messages.length > 20) {
            chatSessions.set(sessionId, messages.slice(-20));
        }

        res.json({ response, sessionId });

    } catch (error) {
        console.error('Chat error:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============ PRACTICE QUESTIONS ENDPOINT ============
app.post('/api/generate-questions', async (req, res) => {
    try {
        const { pdfContent, topic = 'the study material', difficulty = 'medium', count = 5, subject = 'General' } = req.body;

        if (!pdfContent) {
            return res.status(400).json({ error: 'PDF content is required' });
        }

        const prompt = `You are an expert educator. Generate ${count} ${difficulty} practice questions based on this material.
Return a JSON array with objects like: {"question": "...", "options": ["a", "b", "c", "d"], "correct": 0, "explanation": "..."}

Material:
${pdfContent.substring(0, 3000)}

Topic: ${topic}
Subject: ${subject}
Format: Return ONLY valid JSON array, no markdown.`;

        let response;
        const provider = process.env.LLM_PROVIDER || 'openai';

        if (provider === 'gemini' && geminiClient) {
            response = await geminiClient.getGenerativeModel({ model: 'gemini-pro' })
                .generateContent(prompt);
            response = response.response.text();
        } else if (openaiClient) {
            const result = await openaiClient.chat.completions.create({
                model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7
            });
            response = result.choices[0].message.content;
        } else {
            return res.status(500).json({ error: 'No LLM provider configured' });
        }

        // Parse JSON response
        const jsonMatch = response.match(/\[[\s\S]*\]/);
        const questions = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

        res.json({ questions });

    } catch (error) {
        console.error('Questions generation error:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============ STUDY RECOMMENDATIONS ENDPOINT ============
app.post('/api/recommendations', async (req, res) => {
    try {
        const { userStats, weakAreas = [], strongAreas = [], recentTopics = [], subject = 'General' } = req.body;

        const prompt = `As an AI study coach, provide 5 personalized study recommendations.
User stats: ${JSON.stringify(userStats)}
Weak areas: ${weakAreas.join(', ')}
Strong areas: ${strongAreas.join(', ')}
Recent topics: ${recentTopics.join(', ')}
Subject: ${subject}

Provide specific, actionable recommendations in a JSON array format:
[{"title": "...", "description": "...", "priority": "high/medium/low", "estimatedTime": "X hours"}]
Return ONLY valid JSON array.`;

        let response;
        const provider = process.env.LLM_PROVIDER || 'openai';

        if (provider === 'gemini' && geminiClient) {
            response = await geminiClient.getGenerativeModel({ model: 'gemini-pro' })
                .generateContent(prompt);
            response = response.response.text();
        } else if (openaiClient) {
            const result = await openaiClient.chat.completions.create({
                model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7
            });
            response = result.choices[0].message.content;
        } else {
            return res.status(500).json({ error: 'No LLM provider configured' });
        }

        const jsonMatch = response.match(/\[[\s\S]*\]/);
        const recommendations = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

        res.json({ recommendations });

    } catch (error) {
        console.error('Recommendations error:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============ HELPER FUNCTIONS ============

async function getOpenAIResponse(systemPrompt, messages) {
    const response = await openaiClient.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        messages: [
            { role: 'system', content: systemPrompt },
            ...messages
        ],
        temperature: 0.7,
        max_tokens: 1000
    });
    return response.choices[0].message.content;
}

async function getGeminiResponse(systemPrompt, messages) {
    const model = geminiClient.getGenerativeModel({ model: 'gemini-pro' });
    
    const conversationHistory = [
        { role: 'user', parts: [{ text: systemPrompt }] },
        { role: 'model', parts: [{ text: 'I understand. I will act as your AI tutor.' }] },
        ...messages.map(m => ({
            role: m.role === 'user' ? 'user' : 'model',
            parts: [{ text: m.content }]
        }))
    ];

    const result = await model.generateContent({
        contents: conversationHistory
    });

    return result.response.text();
}

// ============ HEALTH CHECK ============
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        providers: {
            openai: !!openaiClient,
            gemini: !!geminiClient
        }
    });
});

// ============ START SERVER ============
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Fable-Flow Backend running on port ${PORT}`);
    console.log(`📚 LLM Provider: ${process.env.LLM_PROVIDER || 'openai'}`);
    if (openaiClient) console.log('✅ OpenAI configured');
    if (geminiClient) console.log('✅ Gemini configured');
});
