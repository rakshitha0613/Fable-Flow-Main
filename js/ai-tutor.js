// AI Tutor System - Frontend LLM Integration with localStorage
class AITutor {
    constructor() {
        this.apiKey = localStorage.getItem('llm_api_key') || '';
        this.provider = localStorage.getItem('llm_provider') || 'openai'; // openai, gemini, or ollama
        this.ollamaModel = localStorage.getItem('ollama_model') || 'llama3.1';
        this.chatHistory = JSON.parse(localStorage.getItem('chat_history') || '[]');
        this.currentPDFContent = '';
        this.currentSubject = 'General';
        this.sessionId = Date.now().toString();
    }

    // ============ CONFIGURATION ============
    
    setAPIKey(key, provider = 'openai') {
        this.apiKey = key;
        this.provider = provider;
        localStorage.setItem('llm_api_key', key);
        localStorage.setItem('llm_provider', provider);
    }

    setOllamaModel(model) {
        this.ollamaModel = model || 'llama3.1';
        localStorage.setItem('ollama_model', this.ollamaModel);
    }

    getAPIKey() {
        return this.apiKey;
    }

    isConfigured() {
        if (this.provider === 'ollama') return true;
        return this.apiKey !== '';
    }

    // ============ CHAT FUNCTIONALITY ============

    async chat(userMessage, includeContext = true) {
        if (!this.isConfigured()) {
            throw new Error('API key not configured. Please set your API key first.');
        }

        // Add user message to history
        this.chatHistory.push({
            role: 'user',
            content: userMessage,
            timestamp: new Date().toISOString()
        });

        // Build system prompt with context
        let systemPrompt = `You are an AI tutor helping students study effectively. 
Be concise, supportive, and encourage active learning. 
Subject: ${this.currentSubject}`;

        if (includeContext && this.currentPDFContent) {
            systemPrompt += `\n\nContext from study material:\n${this.currentPDFContent.substring(0, 3000)}`;
        }

        try {
            let response;
            
            if (this.provider === 'gemini') {
                response = await this.callGeminiAPI(systemPrompt, userMessage);
            } else if (this.provider === 'ollama') {
                response = await this.callOllamaAPI(systemPrompt, userMessage);
            } else {
                response = await this.callOpenAI(systemPrompt, userMessage);
            }

            // Add assistant response to history
            this.chatHistory.push({
                role: 'assistant',
                content: response,
                timestamp: new Date().toISOString()
            });

            // Save to localStorage (keep last 50 messages)
            if (this.chatHistory.length > 50) {
                this.chatHistory = this.chatHistory.slice(-50);
            }
            localStorage.setItem('chat_history', JSON.stringify(this.chatHistory));

            return response;

        } catch (error) {
            console.error('Chat error:', error);
            throw error;
        }
    }

    // ============ OPENAI API ============

    async callOpenAI(systemPrompt, userMessage) {
        const messages = [
            { role: 'system', content: systemPrompt },
            ...this.chatHistory.slice(-10).map(m => ({
                role: m.role,
                content: m.content
            }))
        ];

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: messages,
                temperature: 0.7,
                max_tokens: 1000
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'OpenAI API error');
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    // ============ GEMINI API ============

    async callGeminiAPI(systemPrompt, userMessage) {
        // Use gemini-2.0-flash (gemini-pro is deprecated and no longer available)
        const model = 'gemini-2.0-flash';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.apiKey}`;

        const contents = [
            {
                role: 'user',
                parts: [{ text: systemPrompt }]
            },
            {
                role: 'model',
                parts: [{ text: 'I understand. I will act as your AI tutor.' }]
            },
            ...this.chatHistory.slice(-10).map(m => ({
                role: m.role === 'user' ? 'user' : 'model',
                parts: [{ text: m.content }]
            }))
        ];

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: contents,
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 1000
                }
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Gemini API error');
        }

        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
    }

    // ============ OLLAMA API ============

    async callOllamaAPI(systemPrompt, userMessage) {
        const messages = [
            { role: 'system', content: systemPrompt },
            ...this.chatHistory.slice(-10).map(m => ({
                role: m.role,
                content: m.content
            }))
        ];

        const response = await fetch('http://localhost:11434/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: this.ollamaModel || 'llama3.1',
                stream: false,
                messages
            })
        });

        if (!response.ok) {
            throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        return data?.message?.content || 'No response from Ollama.';
    }

    // ============ PRACTICE QUESTIONS GENERATOR ============

    async generatePracticeQuestions(pdfContent, options = {}) {
        if (!this.isConfigured()) {
            throw new Error('API key not configured');
        }

        const {
            topic = 'the study material',
            difficulty = 'medium',
            count = 5,
            subject = this.currentSubject
        } = options;

        const prompt = `You are an expert educator. Generate ${count} ${difficulty} practice questions based on this material.

Material:
${pdfContent.substring(0, 3000)}

Topic: ${topic}
Subject: ${subject}

Return ONLY a valid JSON array with this exact format:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct": 0,
    "explanation": "Explanation why this is correct"
  }
]

Return ONLY the JSON array, no markdown, no additional text.`;

        try {
            let response;
            
            if (this.provider === 'gemini') {
                response = await this.callGeminiAPI('You are an expert educator generating practice questions.', prompt);
            } else if (this.provider === 'ollama') {
                response = await this.callOllamaAPI('You are an expert educator generating practice questions.', prompt);
            } else {
                response = await this.callOpenAI('You are an expert educator generating practice questions.', prompt);
            }

            // Extract JSON from response
            const jsonMatch = response.match(/\[[\s\S]*\]/);
            if (!jsonMatch) {
                throw new Error('Failed to parse questions from response');
            }

            const questions = JSON.parse(jsonMatch[0]);

            // Save generated questions to localStorage
            const savedQuestions = JSON.parse(localStorage.getItem('practice_questions') || '[]');
            savedQuestions.push({
                id: Date.now(),
                topic: topic,
                difficulty: difficulty,
                questions: questions,
                timestamp: new Date().toISOString()
            });
            localStorage.setItem('practice_questions', JSON.stringify(savedQuestions));

            return questions;

        } catch (error) {
            console.error('Question generation error:', error);
            throw error;
        }
    }

    // ============ STUDY RECOMMENDATIONS ============

    async getStudyRecommendations(userStats) {
        if (!this.isConfigured()) {
            throw new Error('API key not configured');
        }

        const {
            totalStudyTime = 0,
            averageFocus = 0,
            weakAreas = [],
            strongAreas = [],
            recentTopics = [],
            level = 1,
            xp = 0
        } = userStats;

        const prompt = `As an AI study coach, provide 5 personalized study recommendations.

User Statistics:
- Total Study Time: ${totalStudyTime} hours
- Average Focus: ${averageFocus}%
- Level: ${level}
- XP: ${xp}
- Weak Areas: ${weakAreas.join(', ') || 'None identified'}
- Strong Areas: ${strongAreas.join(', ') || 'None identified'}
- Recent Topics: ${recentTopics.join(', ') || 'None'}

Provide specific, actionable recommendations. Return ONLY a valid JSON array:
[
  {
    "title": "Short recommendation title",
    "description": "Detailed actionable advice",
    "priority": "high",
    "estimatedTime": "2 hours",
    "category": "focus|content|technique"
  }
]

Return ONLY the JSON array, no markdown.`;

        try {
            let response;
            
            if (this.provider === 'gemini') {
                response = await this.callGeminiAPI('You are an AI study coach providing personalized recommendations.', prompt);
            } else if (this.provider === 'ollama') {
                response = await this.callOllamaAPI('You are an AI study coach providing personalized recommendations.', prompt);
            } else {
                response = await this.callOpenAI('You are an AI study coach providing personalized recommendations.', prompt);
            }

            const jsonMatch = response.match(/\[[\s\S]*\]/);
            if (!jsonMatch) {
                throw new Error('Failed to parse recommendations');
            }

            const recommendations = JSON.parse(jsonMatch[0]);

            // Save recommendations
            localStorage.setItem('study_recommendations', JSON.stringify({
                recommendations: recommendations,
                generatedAt: new Date().toISOString()
            }));

            return recommendations;

        } catch (error) {
            console.error('Recommendations error:', error);
            throw error;
        }
    }

    // ============ CONTEXT MANAGEMENT ============

    setPDFContext(pdfContent) {
        this.currentPDFContent = pdfContent;
    }

    setSubject(subject) {
        this.currentSubject = subject;
    }

    clearHistory() {
        this.chatHistory = [];
        localStorage.removeItem('chat_history');
    }

    getChatHistory() {
        return this.chatHistory;
    }

    // ============ QUICK ANSWERS ============

    async explainConcept(concept) {
        return await this.chat(`Explain ${concept} in simple terms with an example.`, true);
    }

    async getSummary(text) {
        return await this.chat(`Provide a concise summary of this: ${text.substring(0, 2000)}`, false);
    }

    async getStudyTips(topic) {
        return await this.chat(`Give me 5 effective study tips for learning ${topic}.`, false);
    }
}

// Initialize global instance
window.aiTutor = new AITutor();
console.log('✅ AI Tutor System loaded');
