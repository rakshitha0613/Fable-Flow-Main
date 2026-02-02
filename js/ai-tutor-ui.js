// AI Tutor UI Component
class AITutorUI {
    constructor(aiTutor) {
        this.aiTutor = aiTutor;
        this.isOpen = false;
        this.isTyping = false;
        this.init();
    }

    init() {
        try {
            console.log('🔧 AI Tutor UI init started...');
            this.injectHTML();
            console.log('✅ HTML injected');
            this.attachEventListeners();
            console.log('✅ Event listeners attached');
            this.loadChatHistory();
            console.log('✅ Chat history loaded');
            this.checkConfiguration();
            this.updateProviderUI(this.aiTutor.provider);
            console.log('✅ AI Tutor UI fully initialized');
        } catch (error) {
            console.error('❌ AI Tutor UI initialization error:', error);
            alert('AI Tutor failed to initialize: ' + error.message);
        }
    }

    injectHTML() {
        // Check if container already exists
        if (document.querySelector('.ai-tutor-container')) {
            console.log('AI Tutor container already exists');
            return;
        }
        
        const container = document.createElement('div');
        container.className = 'ai-tutor-container';
        container.innerHTML = `
            <!-- Floating Action Button -->
            <button class="ai-tutor-fab" id="aiTutorFab" title="AI Tutor">
                💬
            </button>

            <!-- Chat Window -->
            <div class="ai-chat-window" id="aiChatWindow">
                <!-- Header -->
                <div class="ai-chat-header">
                    <h3>💬 AI Study Tutor</h3>
                    <div class="ai-header-actions">
                        <button class="ai-header-btn" id="aiSettingsBtn" title="Settings">⚙️</button>
                        <button class="ai-header-btn" id="aiClearBtn" title="Clear Chat">🗑️</button>
                        <button class="ai-header-btn" id="aiCloseBtn" title="Close">✖️</button>
                    </div>
                </div>

                <!-- Messages Area -->
                <div class="ai-chat-messages" id="aiChatMessages">
                    <div class="ai-welcome-message">
                        <h4>Welcome to AI Study Tutor! 👋</h4>
                        <p>Ask me anything about your studies</p>
                    </div>
                </div>

                <!-- Quick Actions -->
                <div class="ai-quick-actions">
                    <button class="ai-quick-action" data-action="tips">Study Tips</button>
                    <button class="ai-quick-action" data-action="explain">Explain Concept</button>
                    <button class="ai-quick-action" data-action="questions">Practice Questions</button>
                    <button class="ai-quick-action" data-action="recommend">Get Recommendations</button>
                </div>

                <!-- Input Area -->
                <div class="ai-chat-input-area">
                    <div class="ai-chat-input-wrapper">
                        <input 
                            type="text" 
                            class="ai-chat-input" 
                            id="aiChatInput" 
                            placeholder="Ask me anything..."
                            autocomplete="off"
                        />
                        <button class="ai-send-btn" id="aiSendBtn">
                            <span>➤</span>
                        </button>
                    </div>
                </div>
            </div>

            <!-- Settings Modal -->
            <div class="ai-settings-modal" id="aiSettingsModal">
                <div class="ai-settings-content">
                    <h2>⚙️ AI Tutor Settings</h2>
                    
                    <div class="ai-setting-group">
                        <label>LLM Provider</label>
                        <select id="aiProviderSelect">
                            <option value="openai">OpenAI (GPT)</option>
                            <option value="gemini">Google Gemini</option>
                            <option value="ollama">Ollama (Local)</option>
                        </select>
                    </div>

                    <div class="ai-setting-group">
                        <label>API Key</label>
                        <input 
                            type="password" 
                            id="aiApiKeyInput" 
                            placeholder="Enter your API key"
                        />
                        <small>Your key is stored locally and never sent anywhere except the LLM provider</small>
                    </div>

                    <div class="ai-setting-group" id="aiOllamaModelGroup">
                        <label>Ollama Model</label>
                        <input 
                            type="text" 
                            id="aiOllamaModelInput" 
                            placeholder="llama3.1"
                        />
                        <small>Requires Ollama running locally on http://localhost:11434</small>
                    </div>

                    <div class="ai-setting-group">
                        <label>Current Subject</label>
                        <select id="aiSubjectSelect">
                            <option value="General">General</option>
                            <option value="Mathematics">Mathematics</option>
                            <option value="Physics">Physics</option>
                            <option value="Chemistry">Chemistry</option>
                            <option value="Computer Science">Computer Science</option>
                            <option value="English">English Literature</option>
                            <option value="History">History</option>
                        </select>
                        <small>Helps AI provide more relevant responses</small>
                    </div>

                    <div class="ai-settings-actions">
                        <button class="ai-btn ai-btn-primary" id="aiSaveSettingsBtn">Save Settings</button>
                        <button class="ai-btn ai-btn-secondary" id="aiCancelSettingsBtn">Cancel</button>
                    </div>

                    <div class="ai-setting-group" style="margin-top: 25px; padding-top: 25px; border-top: 1px solid rgba(255,255,255,0.1);">
                        <small>
                            <strong>Get API Keys:</strong><br>
                            • OpenAI: <a href="https://platform.openai.com/api-keys" target="_blank" style="color: #667eea;">platform.openai.com/api-keys</a><br>
                            • Gemini: <a href="https://makersuite.google.com/app/apikey" target="_blank" style="color: #667eea;">makersuite.google.com/app/apikey</a>
                        </small>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(container);
    }

    attachEventListeners() {
        // Toggle chat window
        const fab = document.getElementById('aiTutorFab');
        const closeBtn = document.getElementById('aiCloseBtn');
        
        if (!fab || !closeBtn) {
            console.error('AI Tutor UI elements not found');
            return;
        }
        
        fab.addEventListener('click', () => this.toggleChat());
        closeBtn.addEventListener('click', () => this.toggleChat());

        // Settings
        document.getElementById('aiSettingsBtn').addEventListener('click', () => this.openSettings());
        document.getElementById('aiSaveSettingsBtn').addEventListener('click', () => this.saveSettings());
        document.getElementById('aiCancelSettingsBtn').addEventListener('click', () => this.closeSettings());

        const providerSelect = document.getElementById('aiProviderSelect');
        if (providerSelect) {
            providerSelect.addEventListener('change', (e) => this.updateProviderUI(e.target.value));
        }

        // Clear chat
        document.getElementById('aiClearBtn').addEventListener('click', () => this.clearChat());

        // Send message
        document.getElementById('aiSendBtn').addEventListener('click', () => this.sendMessage());
        document.getElementById('aiChatInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });

        // Quick actions
        document.querySelectorAll('.ai-quick-action').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleQuickAction(e.target.dataset.action));
        });

        // Close modal on outside click
        document.getElementById('aiSettingsModal').addEventListener('click', (e) => {
            if (e.target.id === 'aiSettingsModal') this.closeSettings();
        });
    }

    toggleChat() {
        this.isOpen = !this.isOpen;
        const chatWindow = document.getElementById('aiChatWindow');
        if (chatWindow) {
            chatWindow.classList.toggle('open');
        } else {
            console.error('AI Chat Window not found');
        }
    }

    openSettings() {
        const modal = document.getElementById('aiSettingsModal');
        const providerSelect = document.getElementById('aiProviderSelect');
        const apiKeyInput = document.getElementById('aiApiKeyInput');
        const subjectSelect = document.getElementById('aiSubjectSelect');
        const ollamaModelInput = document.getElementById('aiOllamaModelInput');

        providerSelect.value = this.aiTutor.provider;
        apiKeyInput.value = this.aiTutor.apiKey;
        subjectSelect.value = this.aiTutor.currentSubject;
        if (ollamaModelInput) {
            ollamaModelInput.value = this.aiTutor.ollamaModel || 'llama3.1';
        }

        this.updateProviderUI(providerSelect.value);

        modal.classList.add('open');
    }

    closeSettings() {
        document.getElementById('aiSettingsModal').classList.remove('open');
    }

    saveSettings() {
        const provider = document.getElementById('aiProviderSelect').value;
        const apiKey = document.getElementById('aiApiKeyInput').value;
        const subject = document.getElementById('aiSubjectSelect').value;
        const ollamaModel = document.getElementById('aiOllamaModelInput')?.value?.trim();

        if (provider === 'ollama') {
            this.aiTutor.setAPIKey('', provider);
            this.aiTutor.setOllamaModel(ollamaModel || 'llama3.1');
            this.aiTutor.setSubject(subject);
            this.showSystemMessage('Ollama settings saved! ✅');
            this.closeSettings();
            return;
        }

        if (apiKey) {
            this.aiTutor.setAPIKey(apiKey, provider);
            this.aiTutor.setSubject(subject);
            this.showSystemMessage('Settings saved successfully! ✅');
            this.closeSettings();
        } else {
            alert('Please enter an API key');
        }
    }

    updateProviderUI(provider) {
        const apiKeyGroup = document.getElementById('aiApiKeyInput')?.closest('.ai-setting-group');
        const ollamaGroup = document.getElementById('aiOllamaModelGroup');

        if (provider === 'ollama') {
            if (apiKeyGroup) apiKeyGroup.style.display = 'none';
            if (ollamaGroup) ollamaGroup.style.display = 'block';
        } else {
            if (apiKeyGroup) apiKeyGroup.style.display = 'block';
            if (ollamaGroup) ollamaGroup.style.display = 'none';
        }
    }

    checkConfiguration() {
        if (this.aiTutor.provider === 'ollama') {
            return;
        }

        if (!this.aiTutor.isConfigured()) {
            setTimeout(() => {
                this.showSystemMessage('⚠️ Please configure your API key in settings to use the AI Tutor.');
            }, 1000);
        }
    }

    async sendMessage() {
        const input = document.getElementById('aiChatInput');
        const message = input.value.trim();

        if (!message || this.isTyping) return;

        if (!this.aiTutor.isConfigured()) {
            this.showSystemMessage('Please configure your API key in settings first.');
            this.openSettings();
            return;
        }

        // Add user message to UI
        this.addMessage('user', message);
        input.value = '';

        // Show typing indicator
        this.showTyping();

        try {
            const response = await this.aiTutor.chat(message);
            this.hideTyping();
            this.addMessage('assistant', response);
        } catch (error) {
            this.hideTyping();
            this.addMessage('assistant', `❌ Error: ${error.message}`, true);
        }
    }

    addMessage(role, content, isError = false) {
        const messagesContainer = document.getElementById('aiChatMessages');
        
        // Remove welcome message if exists
        const welcome = messagesContainer.querySelector('.ai-welcome-message');
        if (welcome) welcome.remove();

        const messageDiv = document.createElement('div');
        messageDiv.className = `ai-message ${role}`;
        
        const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        
        messageDiv.innerHTML = `
            <div class="ai-message-avatar">${role === 'user' ? '👤' : '🎓'}</div>
            <div class="ai-message-content ${isError ? 'error' : ''}">
                ${this.formatMessage(content)}
                <div class="ai-message-time">${time}</div>
            </div>
        `;

        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    formatMessage(content) {
        // Basic markdown-like formatting
        return content
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>')
            .replace(/`(.*?)`/g, '<code>$1</code>');
    }

    showSystemMessage(message) {
        const messagesContainer = document.getElementById('aiChatMessages');
        const systemDiv = document.createElement('div');
        systemDiv.style.textAlign = 'center';
        systemDiv.style.padding = '10px';
        systemDiv.style.opacity = '0.7';
        systemDiv.style.fontSize = '14px';
        systemDiv.textContent = message;
        messagesContainer.appendChild(systemDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    showTyping() {
        this.isTyping = true;
        const messagesContainer = document.getElementById('aiChatMessages');
        const typingDiv = document.createElement('div');
        typingDiv.className = 'ai-message assistant';
        typingDiv.id = 'typingIndicator';
        typingDiv.innerHTML = `
            <div class="ai-message-avatar">🎓</div>
            <div class="ai-message-content">
                <div class="ai-typing-indicator">
                    <div class="ai-typing-dot"></div>
                    <div class="ai-typing-dot"></div>
                    <div class="ai-typing-dot"></div>
                </div>
            </div>
        `;
        messagesContainer.appendChild(typingDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    hideTyping() {
        this.isTyping = false;
        const typing = document.getElementById('typingIndicator');
        if (typing) typing.remove();
    }

    async handleQuickAction(action) {
        switch (action) {
            case 'tips':
                this.sendQuickMessage('Give me 5 effective study tips for my current subject');
                break;
            case 'explain':
                const concept = prompt('What concept would you like me to explain?');
                if (concept) this.sendQuickMessage(`Explain ${concept} in simple terms with an example`);
                break;
            case 'questions':
                await this.generatePracticeQuestions();
                break;
            case 'recommend':
                await this.getRecommendations();
                break;
        }
    }

    sendQuickMessage(message) {
        document.getElementById('aiChatInput').value = message;
        this.sendMessage();
    }

    async generatePracticeQuestions() {
        if (!this.aiTutor.isConfigured()) {
            this.openSettings();
            return;
        }

        if (!this.aiTutor.currentPDFContent) {
            this.showSystemMessage('⚠️ Please upload a PDF first to generate questions.');
            return;
        }

        this.showSystemMessage('🔄 Generating practice questions...');

        try {
            const questions = await this.aiTutor.generatePracticeQuestions(
                this.aiTutor.currentPDFContent,
                { count: 5, difficulty: 'medium' }
            );
            
            this.showSystemMessage(`✅ Generated ${questions.length} practice questions! Check the Practice section.`);
            
            // Display first question as sample
            if (questions.length > 0) {
                const q = questions[0];
                this.addMessage('assistant', `Sample Question:\n\n${q.question}\n\nA) ${q.options[0]}\nB) ${q.options[1]}\nC) ${q.options[2]}\nD) ${q.options[3]}`);
            }
        } catch (error) {
            this.addMessage('assistant', `❌ Error generating questions: ${error.message}`, true);
        }
    }

    async getRecommendations() {
        if (!this.aiTutor.isConfigured()) {
            this.openSettings();
            return;
        }

        this.showSystemMessage('🔄 Analyzing your study patterns...');

        try {
            // Get user stats from app
            const userData = window.app ? window.app.userData : {
                stats: { totalStudyTime: 0, averageFocus: 0, level: 1, xp: 0 }
            };

            const recommendations = await this.aiTutor.getStudyRecommendations(userData.stats);
            
            let message = '📊 Personalized Study Recommendations:\n\n';
            recommendations.forEach((rec, i) => {
                message += `${i + 1}. **${rec.title}** (${rec.priority} priority)\n${rec.description}\n⏱️ ${rec.estimatedTime}\n\n`;
            });

            this.addMessage('assistant', message);
        } catch (error) {
            this.addMessage('assistant', `❌ Error getting recommendations: ${error.message}`, true);
        }
    }

    clearChat() {
        if (confirm('Clear chat history?')) {
            this.aiTutor.clearHistory();
            const messagesContainer = document.getElementById('aiChatMessages');
            messagesContainer.innerHTML = `
                <div class="ai-welcome-message">
                    <h4>Chat cleared! 🧹</h4>
                    <p>Start a new conversation</p>
                </div>
            `;
        }
    }

    loadChatHistory() {
        const history = this.aiTutor.getChatHistory();
        if (history.length > 0) {
            const messagesContainer = document.getElementById('aiChatMessages');
            messagesContainer.innerHTML = '';
            
            history.forEach(msg => {
                this.addMessage(msg.role, msg.content);
            });
        }
    }

    // Public method to set PDF context
    setPDFContext(pdfContent) {
        this.aiTutor.setPDFContext(pdfContent);
        this.showSystemMessage('📄 PDF content loaded for context-aware answers!');
    }
}

// Initialize when DOM is ready or immediately if already loaded
function initializeAITutorUI() {
    console.log('🚀 initializeAITutorUI called, readyState:', document.readyState);
    
    if (window.aiTutor && !window.aiTutorUI) {
        try {
            console.log('Creating new AITutorUI instance...');
            window.aiTutorUI = new AITutorUI(window.aiTutor);
            console.log('✅ AI Tutor UI initialized');
            
            // Double check button exists
            setTimeout(() => {
                const fab = document.getElementById('aiTutorFab');
                if (fab) {
                    console.log('✅ FAB button found in DOM, visibility:', fab.offsetWidth > 0 ? 'VISIBLE' : 'HIDDEN');
                } else {
                    console.error('❌ FAB button NOT in DOM after initialization!');
                }
            }, 500);
        } catch (error) {
            console.error('❌ AI Tutor UI initialization failed:', error);
        }
    } else if (!window.aiTutor) {
        console.error('❌ AI Tutor core not found. Make sure ai-tutor.js loads before ai-tutor-ui.js');
    } else {
        console.log('ℹ️ AI Tutor UI already initialized');
    }
}

// Try initialization on DOMContentLoaded
if (document.readyState === 'loading') {
    console.log('DOM still loading, adding DOMContentLoaded listener');
    document.addEventListener('DOMContentLoaded', initializeAITutorUI);
} else {
    // DOM already loaded, initialize immediately
    console.log('DOM already loaded, initializing immediately');
    initializeAITutorUI();
}
