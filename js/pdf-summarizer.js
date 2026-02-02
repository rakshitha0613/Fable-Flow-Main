// PDF Summarizer - Document Processing and AI Summarization
class PDFSummarizer {
    constructor() {
        // Use AI Tutor's API key if available, otherwise use hardcoded key
        this.apiKey = null;
        this.provider = 'openai'; // default provider
        this.apiUrl = 'https://api.openai.com/v1/chat/completions';
        this.maxTokens = 4000;
        this.isProcessing = false;
        
        // Store PDF content with page numbers for Q&A
        this.pdfPages = [];
        this.currentPdfName = '';
        this.chatHistory = [];
        this.lastQuestion = '';
        this.lastRelevantPages = [];
        this.answerMode = 'brief'; // 'brief' or 'detailed'
        
        this.init();
    }

    init() {
        this.loadAPISettings();
        this.setupEventListeners();
        this.setupDragAndDrop();
        this.setupPdfChat();
    }

    loadAPISettings() {
        // Check if AI Tutor has configured API key
        if (window.aiTutor && window.aiTutor.isConfigured()) {
            this.apiKey = window.aiTutor.apiKey;
            this.provider = window.aiTutor.provider;
            console.log('Using AI Tutor API settings:', this.provider);
        } else {
            // Fall back to local storage
            this.apiKey = localStorage.getItem('llm_api_key');
            this.provider = localStorage.getItem('llm_provider') || 'openai';
            if (this.apiKey) {
                console.log('Using saved API settings:', this.provider);
            }
        }

        if (this.provider === 'gemini') {
            this.apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
        } else {
            this.apiUrl = 'https://api.openai.com/v1/chat/completions';
        }
    }

    setupEventListeners() {
        const pdfInput = document.getElementById('pdf-input');
        const uploadArea = document.getElementById('upload-area');

        if (pdfInput) {
            pdfInput.addEventListener('change', (e) => this.handleFileSelect(e));
        }

        if (uploadArea) {
            uploadArea.addEventListener('click', () => {
                pdfInput.click();
            });
        }
    }

    setupDragAndDrop() {
        const uploadArea = document.getElementById('upload-area');
        
        if (!uploadArea) return;

        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, this.preventDefaults, false);
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            uploadArea.addEventListener(eventName, () => uploadArea.classList.add('dragover'), false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, () => uploadArea.classList.remove('dragover'), false);
        });

        uploadArea.addEventListener('drop', (e) => this.handleDrop(e), false);
    }

    preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        
        if (files.length > 0) {
            this.processFile(files[0]);
        }
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.processFile(file);
        }
    }

    async processFile(file) {
        // Validate file
        if (!this.validateFile(file)) {
            return;
        }

        try {
            this.showProcessing(file.name);
            
            // Extract text from PDF
            const text = await this.extractTextFromPDF(file);
            
            if (!text || text.trim().length === 0) {
                throw new Error('No text content found in PDF');
            }

            // Send PDF content to AI Tutor for context
            if (window.aiTutorUI) {
                window.aiTutorUI.setPDFContext(text);
            }

            // Summarize with OpenAI
            const summary = await this.summarizeText(text, file.name);
            
            // Display results
            this.displaySummary(file.name, summary);
            
            // Update stats
            if (window.app) {
                window.app.incrementPdfCount();
                window.app.addActivity('pdf', `Summarized document: ${file.name}`);
            }
            
        } catch (error) {
            console.error('Error processing PDF:', error);
            this.showError(error.message);
        } finally {
            this.isProcessing = false;
        }
    }

    validateFile(file) {
        // Check file type
        if (file.type !== 'application/pdf') {
            this.showError('Please select a PDF file');
            return false;
        }

        // Check file size (max 10MB)
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
            this.showError('File size too large. Please select a file smaller than 10MB');
            return false;
        }

        return true;
    }

    async extractTextFromPDF(file) {
        const self = this;
        return new Promise((resolve, reject) => {
            const fileReader = new FileReader();
            
            fileReader.onload = async function() {
                try {
                    const typedArray = new Uint8Array(this.result);
                    const pdf = await pdfjsLib.getDocument(typedArray).promise;
                    
                    let fullText = '';
                    self.pdfPages = []; // Reset pages array
                    let totalParagraphs = 0;
                    
                    // Extract COMPLETE text from ALL pages (no truncation)
                    for (let i = 1; i <= pdf.numPages; i++) {
                        const page = await pdf.getPage(i);
                        const textContent = await page.getTextContent();
                        
                        const pageText = textContent.items
                            .map(item => item.str)
                            .join(' ');
                        
                        // Split into paragraphs and number them
                        const paragraphs = pageText
                            .split(/\n\n+|\. (?=[A-Z])/)
                            .filter(p => p.trim().length > 20)
                            .map((text, idx) => ({
                                number: idx + 1,
                                text: text.trim(),
                                pageNumber: i
                            }));
                        
                        // Store each page with detailed paragraph info
                        self.pdfPages.push({
                            pageNumber: i,
                            text: pageText.trim(),
                            paragraphs: paragraphs,
                            wordCount: pageText.split(/\s+/).length
                        });
                        
                        fullText += pageText + '\n\n';
                        totalParagraphs += paragraphs.length;
                    }
                    
                    self.currentPdfName = file.name;
                    console.log(`✅ Extracted COMPLETE PDF: ${self.pdfPages.length} pages, ${totalParagraphs} paragraphs`);
                    
                    // For summary, send first 15000 chars (API limit), but store complete text for Q&A
                    const summaryText = fullText.length > 15000 
                        ? fullText.substring(0, 15000) + '\n[Summary based on first ~15000 characters. Full document is stored for Q&A]'
                        : fullText;
                    
                    resolve(summaryText.trim());
                } catch (error) {
                    reject(new Error('Failed to extract text from PDF: ' + error.message));
                }
            };
            
            fileReader.onerror = () => {
                reject(new Error('Failed to read PDF file'));
            };
            
            fileReader.readAsArrayBuffer(file);
        });
    }

    async summarizeText(text, fileName) {
        try {
            // Check if API key is configured
            if (!this.apiKey) {
                console.warn('No API key configured, using local summarization');
                return this.generateFallbackSummary(text);
            }

            const prompt = this.createSummarizationPrompt(text, fileName);
            
            if (this.provider === 'gemini') {
                return await this.summarizeWithGemini(prompt);
            } else {
                return await this.summarizeWithOpenAI(prompt);
            }
            
        } catch (error) {
            console.error('Summarization error:', error);
            
            // Fall back to local summarization if API fails
            console.log('Falling back to local summarization...');
            return this.generateFallbackSummary(text);
        }
    }

    async summarizeWithOpenAI(prompt) {
        const response = await fetch(this.apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert educational assistant that creates comprehensive, well-structured summaries of academic documents. Focus on key concepts, main ideas, and important details that would be valuable for students studying this material.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                max_tokens: this.maxTokens,
                temperature: 0.3
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || `OpenAI API failed: ${response.status}`);
        }

        const data = await response.json();
        
        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            throw new Error('Invalid response format from OpenAI');
        }

        return this.formatSummary(data.choices[0].message.content);
    }

    async summarizeWithGemini(prompt) {
        const url = `${this.apiUrl}?key=${this.apiKey}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [
                    {
                        role: 'user',
                        parts: [{ text: prompt }]
                    }
                ],
                generationConfig: {
                    temperature: 0.3,
                    maxOutputTokens: this.maxTokens
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || `Gemini API failed: ${response.status}`);
        }

        const data = await response.json();
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
            throw new Error('Invalid response format from Gemini');
        }

        return this.formatSummary(data.candidates[0].content.parts[0].text);
    }

    createSummarizationPrompt(text, fileName) {
        return `Please create a comprehensive summary of the following document titled "${fileName}". 

Structure your response with these sections:
1. **Overview**: Brief description of what the document is about
2. **Key Topics**: Main subjects covered (as bullet points)
3. **Important Concepts**: Detailed explanations of crucial ideas
4. **Key Takeaways**: Main insights and conclusions
5. **Study Tips**: Suggestions for how students can best learn from this material

Make sure the summary is educational, well-organized, and suitable for students. Focus on the most important information while maintaining clarity.

Document content:
${text}`;
    }

    formatSummary(summaryText) {
        // Clean up and format the summary
        let formatted = summaryText.trim();
        
        // Convert **text** to <strong>text</strong>
        formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        
        // Convert bullet points to HTML lists
        formatted = formatted.replace(/^\* (.+)$/gm, '<li>$1</li>');
        formatted = formatted.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');
        
        // Convert numbered lists
        formatted = formatted.replace(/^\d+\.\s(.+)$/gm, '<li>$1</li>');
        
        // Add line breaks for paragraphs
        formatted = formatted.replace(/\n\n/g, '</p><p>');
        formatted = '<p>' + formatted + '</p>';
        
        // Clean up empty paragraphs
        formatted = formatted.replace(/<p><\/p>/g, '');
        formatted = formatted.replace(/<p>\s*<\/p>/g, '');
        
        return formatted;
    }

    generateFallbackSummary(text) {
        // Enhanced fallback summarization when API is not available
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
        const wordCount = text.split(/\s+/).length;
        const estimatedReadingTime = Math.ceil(wordCount / 200); // Average reading speed
        
        // Extract key terms (longer words that appear to be important)
        const words = text.split(/\s+/).filter(w => w.length > 5);
        const keyTerms = [...new Set(words)].sort(() => 0.5 - Math.random()).slice(0, 8);
        
        // Take first several sentences as a basic summary
        const summarySentences = sentences.slice(0, Math.min(8, sentences.length));
        
        return `
            <div class="fallback-summary">
                <h4>📄 Document Overview</h4>
                <p><strong>Word Count:</strong> ${wordCount} words | <strong>Estimated Reading Time:</strong> ${estimatedReadingTime} minutes</p>
                
                <h4>📋 Content Preview</h4>
                <p>${summarySentences.join('. ').trim()}.</p>
                
                <h4>🔑 Key Terms Identified</h4>
                <p>${keyTerms.join(', ')}</p>
                
                <h4>⚡ How to Enable AI-Powered Summaries</h4>
                <ol>
                    <li>Click the ⚙️ settings icon in the AI Tutor chatbot (bottom-right)</li>
                    <li>Enter your OpenAI API key or Google Gemini API key</li>
                    <li>Click "Save Settings"</li>
                    <li>Upload your PDF again for detailed AI analysis</li>
                </ol>
                
                <h4>💡 Study Tips While Waiting</h4>
                <ul>
                    <li>Skim through the document and note section headings</li>
                    <li>Write down questions you want answered</li>
                    <li>Identify any unfamiliar terms or concepts</li>
                    <li>Use AI Tutor to explain specific topics (ask in the chatbot!)</li>
                </ul>
            </div>
        `;
    }

    showProcessing(fileName) {
        this.isProcessing = true;
        
        const uploadArea = document.getElementById('upload-area');
        const processingArea = document.getElementById('processing-area');
        
        if (uploadArea) uploadArea.style.display = 'none';
        if (processingArea) {
            processingArea.style.display = 'block';
            const processingContent = processingArea.querySelector('.processing-content');
            if (processingContent) {
                processingContent.innerHTML = `
                    <div class="spinner"></div>
                    <h3>Processing ${fileName}...</h3>
                    <p>Extracting text and generating AI summary</p>
                    <div class="progress-steps">
                        <div class="step active">📄 Reading PDF</div>
                        <div class="step active">🔍 Extracting Text</div>
                        <div class="step active">🤖 AI Analysis</div>
                        <div class="step">✨ Generating Summary</div>
                    </div>
                `;
            }
        }
    }

    displaySummary(fileName, summary) {
        const processingArea = document.getElementById('processing-area');
        const summaryArea = document.getElementById('summary-area');
        
        if (processingArea) processingArea.style.display = 'none';
        if (summaryArea) {
            summaryArea.style.display = 'block';
            
            const titleElement = document.getElementById('pdf-title');
            const contentElement = document.getElementById('summary-content');
            
            if (titleElement) {
                titleElement.textContent = `Summary: ${fileName}`;
            }
            
            if (contentElement) {
                contentElement.innerHTML = summary;
            }
            
            // Show PDF Q&A chat
            this.showPdfChat();
        }
        
        // Show success notification
        if (window.app) {
            window.app.showNotification('PDF summarized successfully! You can now ask questions about it.', 'success');
        }
    }

    showError(message) {
        this.reset();
        
        // Enhance error message if it's API key related
        let displayMessage = message;
        if (message.includes('401') || message.includes('API key') || message.includes('Unauthorized')) {
            displayMessage = '⚠️ API Key Issue: Please configure your API key in AI Tutor settings (⚙️ button)';
        } else if (message.includes('429') || message.includes('rate limit')) {
            displayMessage = '⏳ Rate limit reached: Please wait a moment and try again';
        } else if (message.includes('Invalid response') || message.includes('fetch')) {
            displayMessage = '🌐 Connection error: Please check your internet connection and try again';
        }
        
        if (window.app) {
            window.app.showNotification(displayMessage, 'error');
        } else {
            alert('Error: ' + displayMessage);
        }
    }

    reset() {
        this.isProcessing = false;
        
        const uploadArea = document.getElementById('upload-area');
        const processingArea = document.getElementById('processing-area');
        const summaryArea = document.getElementById('summary-area');
        const pdfInput = document.getElementById('pdf-input');
        const pdfChatArea = document.getElementById('pdf-chat-area');
        
        if (uploadArea) uploadArea.style.display = 'block';
        if (processingArea) processingArea.style.display = 'none';
        if (summaryArea) summaryArea.style.display = 'none';
        if (pdfChatArea) pdfChatArea.style.display = 'none';
        if (pdfInput) pdfInput.value = '';
        
        // Clear PDF data
        this.pdfPages = [];
        this.currentPdfName = '';
        this.chatHistory = [];
        
        // Remove dragover class
        uploadArea?.classList.remove('dragover');
    }
    
    // ============ PDF Q&A CHAT SYSTEM ============
    
    setupPdfChat() {
        // Event listeners will be attached when chat is shown
    }
    
    showPdfChat() {
        const chatArea = document.getElementById('pdf-chat-area');
        if (!chatArea) {
            // Create chat area if it doesn't exist
            this.createPdfChatArea();
        } else {
            chatArea.style.display = 'block';
        }
        
        this.attachChatEventListeners();
        this.displayChatWelcome();
    }
    
    createPdfChatArea() {
        const summaryArea = document.getElementById('summary-area');
        if (!summaryArea) return;
        
        const chatHTML = `
            <div id="pdf-chat-area" class="pdf-chat-container">
                <div class="pdf-chat-header">
                    <h3>💬 Ask Questions About This PDF</h3>
                    <p>Get answers with specific page citations</p>
                </div>
                <div id="pdf-chat-messages" class="pdf-chat-messages"></div>
                <div class="pdf-chat-input-area">
                    <input 
                        type="text" 
                        id="pdf-question-input" 
                        placeholder="Ask a question about the PDF (e.g., 'What is the main argument?')"
                        class="pdf-question-input"
                    />
                    <button id="pdf-ask-btn" class="pdf-ask-btn">
                        <span class="btn-text">Ask</span>
                        <span class="btn-icon">🔍</span>
                    </button>
                </div>
            </div>
        `;
        
        summaryArea.insertAdjacentHTML('beforeend', chatHTML);
    }
    
    attachChatEventListeners() {
        const questionInput = document.getElementById('pdf-question-input');
        const askBtn = document.getElementById('pdf-ask-btn');
        
        if (askBtn && !askBtn.hasAttribute('data-listener')) {
            askBtn.setAttribute('data-listener', 'true');
            askBtn.addEventListener('click', () => this.handleQuestion());
        }
        
        if (questionInput && !questionInput.hasAttribute('data-listener')) {
            questionInput.setAttribute('data-listener', 'true');
            questionInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.handleQuestion();
                }
            });
        }
    }
    
    displayChatWelcome() {
        const messagesContainer = document.getElementById('pdf-chat-messages');
        if (!messagesContainer) return;
        
        const totalPages = this.pdfPages.length;
        const totalParas = this.pdfPages.reduce((sum, p) => sum + (p.paragraphs?.length || 0), 0);
        
        messagesContainer.innerHTML = `
            <div class="pdf-chat-system-msg">
                <strong>📚 ${this.currentPdfName} - Complete Analysis Ready!</strong>
                <p>✅ <strong>${totalPages} pages</strong> and <strong>${totalParas} paragraphs</strong> fully indexed.</p>
                <p>💬 <strong>Ask any question</strong> and I'll provide:</p>
                <ul>
                    <li>📝 <strong>Complete answer</strong> to your question</li>
                    <li>📍 <strong>Page numbers</strong> where the information was found</li>
                    <li>📄 <strong>Paragraph references</strong> for exact location</li>
                </ul>
                <p><em>Example questions:</em></p>
                <ul>
                    <li>"What is the main concept explained?"</li>
                    <li>"Summarize the key findings"</li>
                    <li>"What methodology was used?"</li>
                    <li>"What are the conclusions?"</li>
                </ul>
            </div>
        `;
    }
    
    async handleQuestion() {
        const questionInput = document.getElementById('pdf-question-input');
        const askBtn = document.getElementById('pdf-ask-btn');
        
        if (!questionInput || !askBtn) return;
        
        const question = questionInput.value.trim();
        if (!question) {
            this.showChatError('Please enter a question');
            return;
        }
        
        if (this.pdfPages.length === 0) {
            this.showChatError('No PDF loaded. Please upload a PDF first.');
            return;
        }
        
        // Check if user is asking for more details
        const elaborateKeywords = ['more', 'elaborate', 'detail', 'explain more', 'tell me more', 'expand', 'further', 'in depth'];
        const isElaborateRequest = elaborateKeywords.some(keyword => question.toLowerCase().includes(keyword));
        
        if (isElaborateRequest && this.lastQuestion && this.lastRelevantPages.length > 0) {
            // User wants more details on the previous question
            this.displayUserMessage(question);
            questionInput.value = '';
            askBtn.disabled = true;
            askBtn.innerHTML = '<span class="spinner-small"></span> Generating detailed answer...';
            
            try {
                this.answerMode = 'detailed';
                const detailedAnswer = await this.generateAnswerWithCitations(this.lastQuestion, this.lastRelevantPages);
                this.displayBotMessage(detailedAnswer);
                this.answerMode = 'brief'; // Reset for next question
            } catch (error) {
                console.error('Error generating detailed answer:', error);
                this.showChatError(error.message || 'Failed to generate detailed answer');
            } finally {
                askBtn.disabled = false;
                askBtn.innerHTML = '<span class="btn-text">Ask</span><span class="btn-icon">🔍</span>';
            }
            return;
        }
        
        // Display user question
        this.displayUserMessage(question);
        questionInput.value = '';
        askBtn.disabled = true;
        askBtn.innerHTML = '<span class="spinner-small"></span> Thinking...';
        
        try {
            // Find relevant context from PDF
            const relevantContext = this.findRelevantContext(question);
            
            // Store for potential elaboration
            this.lastQuestion = question;
            this.lastRelevantPages = relevantContext;
            this.answerMode = 'brief';
            
            // Generate brief answer with citations
            const answer = await this.generateAnswerWithCitations(question, relevantContext);
            
            // Display answer
            this.displayBotMessage(answer);
            
            // Show "Ask for more details" prompt
            this.showElaboratePrompt();
            
        } catch (error) {
            console.error('Error answering question:', error);
            this.showChatError(error.message || 'Failed to generate answer');
        } finally {
            askBtn.disabled = false;
            askBtn.innerHTML = '<span class="btn-text">Ask</span><span class="btn-icon">🔍</span>';
        }
    }
    
    findRelevantContext(question) {
        // Advanced keyword-based context retrieval with paragraph-level precision
        const questionLower = question.toLowerCase();
        const keywords = questionLower.split(/\s+/).filter(w => w.length > 3);
        
        // Score each paragraph individually for better precision
        const allParagraphs = [];
        this.pdfPages.forEach(page => {
            if (page.paragraphs && page.paragraphs.length > 0) {
                page.paragraphs.forEach(para => {
                    const paraTextLower = para.text.toLowerCase();
                    let score = 0;
                    
                    // Score based on keyword matches
                    keywords.forEach(keyword => {
                        const matches = (paraTextLower.match(new RegExp(keyword, 'g')) || []).length;
                        score += matches * 2; // Paragraph matches are more precise
                    });
                    
                    // Boost score for exact phrase matches
                    if (paraTextLower.includes(questionLower)) {
                        score += 10;
                    }
                    
                    if (score > 0) {
                        allParagraphs.push({
                            pageNumber: page.pageNumber,
                            paragraphNumber: para.number,
                            text: para.text,
                            score: score
                        });
                    }
                });
            }
        });
        
        // Sort by relevance and take top 8 paragraphs from different sections
        allParagraphs.sort((a, b) => b.score - a.score);
        const topParagraphs = allParagraphs.slice(0, 8);
        
        // Group by pages for better context
        const pageMap = new Map();
        topParagraphs.forEach(para => {
            if (!pageMap.has(para.pageNumber)) {
                pageMap.set(para.pageNumber, []);
            }
            pageMap.get(para.pageNumber).push(para);
        });
        
        // Convert back to array with full context
        const relevantPages = [];
        pageMap.forEach((paragraphs, pageNum) => {
            const page = this.pdfPages.find(p => p.pageNumber === pageNum);
            relevantPages.push({
                pageNumber: pageNum,
                text: page.text,
                relevantParagraphs: paragraphs,
                totalScore: paragraphs.reduce((sum, p) => sum + p.score, 0)
            });
        });
        
        relevantPages.sort((a, b) => b.totalScore - a.totalScore);
        
        console.log(`📍 Found ${relevantPages.length} relevant pages with ${topParagraphs.length} paragraphs`);
        return relevantPages;
    }
    
    async generateAnswerWithCitations(question, relevantPages) {
        if (!this.apiKey && (!window.aiTutor || !window.aiTutor.isConfigured())) {
            // Fallback without AI
            return this.generateFallbackAnswer(question, relevantPages);
        }
        
        // Get AI Tutor's settings if available
        if (window.aiTutor && window.aiTutor.isConfigured()) {
            this.apiKey = window.aiTutor.apiKey;
            this.provider = window.aiTutor.provider;
        }
        
        // Build comprehensive context with paragraph-level details
        const contextText = relevantPages.map(page => {
            const paraContext = page.relevantParagraphs
                .map(p => `  Para ${p.paragraphNumber}: ${p.text}`)
                .join('\n\n');
            return `[Page ${page.pageNumber}]:\n${paraContext}`;
        }).join('\n\n---\n\n');
        
        const totalPages = this.pdfPages.length;
        
        const prompt = `You are analyzing "${this.currentPdfName}" (${totalPages} pages total).

PDF Excerpts:
${contextText}

Question: ${question}

${this.answerMode === 'brief' ? 'BRIEF MODE' : 'DETAILED MODE'}

${this.answerMode === 'brief' ? `
INSTRUCTIONS FOR BRIEF ANSWER:
1. Provide a SHORT, CONCISE answer (2-3 sentences)
2. Focus on the main point only
3. Add [Page X, Para Y] citation after key statements
4. Keep it simple and to the point

Example brief answer:
"Machine learning is a branch of AI that enables computers to learn from data [Page 2, Para 1]. It uses algorithms to identify patterns and make predictions [Page 2, Para 3].

📍 Source: Pages 2"
` : `
INSTRUCTIONS FOR DETAILED ANSWER:
1. Provide a COMPREHENSIVE, IN-DEPTH answer
2. Include ACTUAL QUOTES from the PDF in single quotes
3. Explain thoroughly with examples if available
4. Add [Page X, Para Y] citations after each statement
5. Cover all relevant aspects

Example detailed answer:
"Machine learning is defined in the document as 'a branch of artificial intelligence that focuses on developing algorithms that enable computers to learn from data without explicit programming' [Page 2, Para 1]. The document explains that the learning process involves several stages: 'First, data is collected and preprocessed to ensure quality. Then, features are extracted and the model is trained using various algorithms' [Page 2, Para 3]. The text further elaborates that 'there are three main paradigms: supervised learning for labeled data, unsupervised learning for pattern discovery, and reinforcement learning for decision-making' [Page 5, Para 2].

📍 Source: Detailed information from Pages 2, 5"
`}

Now answer the question:`;
        
        try {
            let response;
            
            if (this.provider === 'ollama' && window.aiTutor) {
                response = await window.aiTutor.callOllamaAPI(
                    'You are a helpful PDF reading assistant that provides accurate answers with citations.',
                    prompt
                );
            } else if (this.provider === 'gemini') {
                response = await this.callGeminiForAnswer(prompt);
            } else {
                response = await this.callOpenAIForAnswer(prompt);
            }
            
            return this.formatAnswerWithCitations(response, relevantPages);
            
        } catch (error) {
            console.error('AI answer error:', error);
            return this.generateFallbackAnswer(question, relevantPages);
        }
    }
    
    async callOpenAIForAnswer(prompt) {
        const response = await fetch(this.apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: 'You are a helpful PDF reading assistant that provides accurate answers with page citations.' },
                    { role: 'user', content: prompt }
                ],
                max_tokens: 800,
                temperature: 0.3
            })
        });
        
        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        return data.choices[0].message.content;
    }
    
    async callGeminiForAnswer(prompt) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${this.apiKey}`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: { temperature: 0.3, maxOutputTokens: 800 }
            })
        });
        
        if (!response.ok) {
            throw new Error(`Gemini API error: ${response.status}`);
        }
        
        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
    }
    
    generateFallbackAnswer(question, relevantPages) {
        if (relevantPages.length === 0) {
            return `I couldn't find relevant information for "${question}" in the PDF (${this.pdfPages.length} pages searched). Try rephrasing your question or asking about a different topic.`;
        }
        
        let answer = `� **Answer to: "${question}"**\n\n`;
        
        // Build answer showing actual content from each page
        relevantPages.forEach((page, idx) => {
            if (page.relevantParagraphs && page.relevantParagraphs.length > 0) {
                page.relevantParagraphs.forEach(para => {
                    // Show the actual complete content from the page
                    answer += `**From Page ${page.pageNumber}, Paragraph ${para.paragraphNumber}:**\n`;
                    answer += `"${para.text}"\n\n`;
                });
            } else {
                const excerpt = page.text.substring(0, 500);
                answer += `**From Page ${page.pageNumber}:**\n`;
                answer += `"${excerpt}..."\n\n`;
            }
        });
        
        // Add source summary
        const pageNums = relevantPages.map(p => p.pageNumber).join(', ');
        const totalParas = relevantPages.reduce((sum, p) => sum + (p.relevantParagraphs?.length || 0), 0);
        answer += `---\n📍 **Source Summary:** Answer generated from content on ${relevantPages.length} page(s): ${pageNums} (${totalParas} paragraphs)\n`;
        answer += `\n💡 *Enable AI for more intelligent synthesis: Configure your API key in AI Tutor settings (⚙️)*`;
        
        return answer;
    }
    
    formatAnswerWithCitations(answer, relevantPages) {
        // Ensure the answer has a clear source summary
        const pageNums = relevantPages.map(p => p.pageNumber).join(', ');
        const totalParas = relevantPages.reduce((sum, p) => sum + (p.relevantParagraphs?.length || 0), 0);
        
        // Check if answer already has a source summary
        if (!answer.includes('Source Summary') && !answer.includes('📍')) {
            answer += `\n\n---\n📍 **Source Summary:** Information from ${relevantPages.length} page(s): ${pageNums} (${totalParas} paragraphs analyzed)`;
        }
        
        return answer;
    }
    
    showElaboratePrompt() {
        const messagesContainer = document.getElementById('pdf-chat-messages');
        if (!messagesContainer) return;
        
        const promptHTML = `
            <div class="elaborate-prompt">
                <span class="prompt-icon">💡</span>
                <span class="prompt-text">Want more details? Type <strong>"tell me more"</strong>, <strong>"elaborate"</strong>, or <strong>"explain in detail"</strong></span>
            </div>
        `;
        
        messagesContainer.insertAdjacentHTML('beforeend', promptHTML);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    displayUserMessage(message) {
        const messagesContainer = document.getElementById('pdf-chat-messages');
        if (!messagesContainer) return;
        
        const messageHTML = `
            <div class="pdf-chat-msg user-msg">
                <div class="msg-avatar">👤</div>
                <div class="msg-content">${this.escapeHtml(message)}</div>
            </div>
        `;
        
        messagesContainer.insertAdjacentHTML('beforeend', messageHTML);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    displayBotMessage(message) {
        const messagesContainer = document.getElementById('pdf-chat-messages');
        if (!messagesContainer) return;
        
        // Convert [Page X, Para Y] citations to highlighted format
        let formattedMessage = message.replace(/\[Page (\d+), Para (\d+)\]/g, '<span class="page-citation">[Page $1, ¶$2]</span>');
        
        // Convert [From Page X, Para Y] format
        formattedMessage = formattedMessage.replace(/\[From Page (\d+), Para (\d+)\]/g, '<span class="page-citation">[From Page $1, ¶$2]</span>');
        
        // Convert [Page X] citations to highlighted format
        formattedMessage = formattedMessage.replace(/\[Page (\d+)\]/g, '<span class="page-citation">[Page $1]</span>');
        
        // Convert [From Page X] format
        formattedMessage = formattedMessage.replace(/\[From Page (\d+)\]/g, '<span class="page-citation">[From Page $1]</span>');
        
        // Convert markdown-style bold
        const withBold = formattedMessage.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        
        // Convert bullet points to proper HTML
        const withBullets = withBold.replace(/^• (.+)$/gm, '<li>$1</li>');
        const finalMessage = withBullets.includes('<li>') ? withBullets.replace(/((<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>') : withBullets;
        
        const messageHTML = `
            <div class="pdf-chat-msg bot-msg">
                <div class="msg-avatar">🤖</div>
                <div class="msg-content">${finalMessage}</div>
            </div>
        `;
        
        messagesContainer.insertAdjacentHTML('beforeend', messageHTML);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    showChatError(message) {
        const messagesContainer = document.getElementById('pdf-chat-messages');
        if (!messagesContainer) return;
        
        const errorHTML = `
            <div class="pdf-chat-msg error-msg">
                <div class="msg-avatar">⚠️</div>
                <div class="msg-content">${this.escapeHtml(message)}</div>
            </div>
        `;
        
        messagesContainer.insertAdjacentHTML('beforeend', errorHTML);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Public methods
    isCurrentlyProcessing() {
        return this.isProcessing;
    }

    getSupportedFormats() {
        return ['application/pdf'];
    }

    getMaxFileSize() {
        return 10 * 1024 * 1024; // 10MB
    }
}

// Add processing styles
const processingStyles = `
.progress-steps {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 1rem;
    align-items: center;
}

.step {
    padding: 0.5rem 1rem;
    border-radius: 20px;
    background: var(--gray-200);
    color: var(--gray-600);
    font-size: 0.9rem;
    transition: var(--transition);
}

.step.active {
    background: var(--primary-color);
    color: white;
}

.fallback-summary {
    background: var(--gray-100);
    padding: 1.5rem;
    border-radius: var(--border-radius);
    border-left: 4px solid var(--warning-color);
}

.fallback-summary h4 {
    color: var(--warning-color);
    margin-bottom: 1rem;
}

.summary-content h4 {
    color: var(--primary-color);
    margin: 1.5rem 0 1rem 0;
    font-size: 1.2rem;
    border-bottom: 2px solid var(--primary-color);
    padding-bottom: 0.5rem;
}

.summary-content h4:first-child {
    margin-top: 0;
}

.summary-content p {
    margin-bottom: 1rem;
    line-height: 1.7;
}

.summary-content ul {
    margin: 1rem 0;
    padding-left: 2rem;
}

.summary-content li {
    margin-bottom: 0.5rem;
    line-height: 1.6;
}

.summary-content strong {
    color: var(--primary-color);
    font-weight: 600;
}

/* PDF Chat Styles */
.pdf-chat-container {
    margin-top: 2rem;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 15px;
    padding: 1.5rem;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
}

.pdf-chat-header {
    text-align: center;
    margin-bottom: 1rem;
    color: white;
}

.pdf-chat-header h3 {
    margin: 0 0 0.5rem 0;
    font-size: 1.5rem;
}

.pdf-chat-header p {
    margin: 0;
    opacity: 0.9;
    font-size: 0.9rem;
}

.pdf-chat-messages {
    background: white;
    border-radius: 10px;
    padding: 1rem;
    min-height: 300px;
    max-height: 500px;
    overflow-y: auto;
    margin-bottom: 1rem;
}

.pdf-chat-msg {
    display: flex;
    gap: 0.75rem;
    margin-bottom: 1rem;
    animation: slideIn 0.3s ease;
}

@keyframes slideIn {
    from {
        opacity: 0;
        transform: translateY(10px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.msg-avatar {
    font-size: 1.5rem;
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: #f0f0f0;
}

.msg-content {
    flex: 1;
    padding: 0.75rem 1rem;
    border-radius: 10px;
    line-height: 1.6;
}

.msg-content ul {
    margin: 0.5rem 0;
    padding-left: 1.5rem;
}

.msg-content li {
    margin: 0.3rem 0;
}

.msg-content strong {
    font-weight: 600;
}

.user-msg .msg-content {
    background: #667eea;
    color: white;
    border-bottom-right-radius: 3px;
}

.bot-msg .msg-content {
    background: #f0f0f0;
    color: #333;
    border-bottom-left-radius: 3px;
}

.error-msg .msg-content {
    background: #fee;
    color: #c33;
    border-left: 3px solid #c33;
}

.pdf-chat-system-msg {
    background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
    color: white;
    padding: 1rem;
    border-radius: 10px;
    margin-bottom: 1rem;
}

.pdf-chat-system-msg strong {
    display: block;
    font-size: 1.1rem;
    margin-bottom: 0.5rem;
}

.pdf-chat-system-msg p {
    margin: 0.5rem 0;
}

.pdf-chat-system-msg ul {
    margin: 0.5rem 0 0 1.5rem;
    padding: 0;
}

.pdf-chat-system-msg li {
    margin: 0.25rem 0;
}

.pdf-chat-input-area {
    display: flex;
    gap: 0.75rem;
}

.pdf-question-input {
    flex: 1;
    padding: 0.75rem 1rem;
    border: none;
    border-radius: 25px;
    font-size: 1rem;
    outline: none;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.pdf-question-input:focus {
    box-shadow: 0 2px 15px rgba(102, 126, 234, 0.3);
}

.pdf-ask-btn {
    padding: 0.75rem 1.5rem;
    background: white;
    color: #667eea;
    border: none;
    border-radius: 25px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    transition: all 0.3s ease;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.pdf-ask-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
}

.pdf-ask-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
}

.elaborate-prompt {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
    margin: 1rem 0;
    background: linear-gradient(135deg, #ffeaa7 0%, #fdcb6e 100%);
    border-radius: 10px;
    border-left: 4px solid #f39c12;
    animation: slideIn 0.3s ease;
}

.prompt-icon {
    font-size: 1.5rem;
}

.prompt-text {
    color: #2d3436;
    font-size: 0.95rem;
}

.prompt-text strong {
    color: #d63031;
    font-weight: 600;
}

.page-citation {
    background: #667eea;
    color: white;
    padding: 0.2rem 0.5rem;
    border-radius: 5px;
    font-weight: 600;
    font-size: 0.85rem;
    white-space: nowrap;
}

.spinner-small {
    display: inline-block;
    width: 16px;
    height: 16px;
    border: 2px solid #667eea;
    border-top-color: transparent;
    border-radius: 50%;
    animation: spin 0.6s linear infinite;
}

@keyframes spin {
    to { transform: rotate(360deg); }
}

@media (max-width: 768px) {
    .progress-steps {
        flex-direction: column;
    }
    
    .step {
        width: 100%;
        text-align: center;
    }
    
    .pdf-chat-container {
        padding: 1rem;
    }
    
    .pdf-chat-messages {
        min-height: 250px;
        max-height: 400px;
    }
    
    .pdf-ask-btn .btn-text {
        display: none;
    }
}
`;

// Inject processing styles
const processingStyleSheet = document.createElement('style');
processingStyleSheet.textContent = processingStyles;
document.head.appendChild(processingStyleSheet);

// Initialize PDF summarizer when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.pdfSummarizer = new PDFSummarizer();
});

// Global reset function
window.resetPdfUpload = function() {
    if (window.pdfSummarizer) {
        window.pdfSummarizer.reset();
    }
};