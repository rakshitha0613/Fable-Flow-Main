# 🤖 AI Tutor Integration - Setup Guide

## ✨ Features Added

### 1. **AI Study Tutor Chatbot** 💬
- Real-time conversational AI assistance
- Context-aware responses using uploaded PDF content
- Chat history saved in localStorage
- Support for OpenAI (GPT) and Google Gemini

### 2. **Practice Question Generator** 📝
- Automatically generates practice questions from PDF materials
- Multiple difficulty levels (easy, medium, hard)
- Customizable question count
- Includes correct answers and explanations

### 3. **Personalized Study Recommendations** 🎯
- AI analyzes your study patterns
- Provides actionable study tips
- Priority-based recommendations
- Time estimates for each recommendation

### 4. **Quick Actions** ⚡
- Get study tips instantly
- Explain complex concepts
- Generate practice questions
- Get personalized recommendations

---

## 🚀 Setup Instructions

### Step 1: Get Your API Key

#### **Option A: OpenAI (Recommended)**
1. Go to [https://platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Sign up or log in
3. Click **"Create new secret key"**
4. Copy the API key (starts with `sk-...`)
5. **Important**: Add credits to your account (minimum $5)

#### **Option B: Google Gemini (Free)**
1. Go to [https://makersuite.google.com/app/apikey](https://makersuite.google.com/app/apikey)
2. Sign in with Google account
3. Click **"Create API key"**
4. Copy the API key
5. **Free tier**: 60 requests per minute

### Step 2: Configure the AI Tutor

1. Open **Fable-Flow** in your browser
2. Look for the **🤖 floating button** in the bottom-right corner
3. Click it to open the AI Tutor chat window
4. Click the **⚙️ Settings** button
5. Enter your configuration:
   - **LLM Provider**: Choose `OpenAI` or `Gemini`
   - **API Key**: Paste your API key
   - **Current Subject**: Select your study subject
6. Click **Save Settings**

### Step 3: Start Using

✅ **Your API key is stored locally** in your browser's localStorage  
✅ **No backend server needed** - all processing happens client-side  
✅ **Your data never leaves your device** except API calls to OpenAI/Gemini  

---

## 🎯 How to Use

### **Chat with AI Tutor**
1. Click the 🤖 button to open chat
2. Type your question in the input field
3. Press Enter or click the send button
4. Get instant AI-powered responses!

**Example Questions:**
- "Explain photosynthesis in simple terms"
- "Give me 5 study tips for calculus"
- "What's the difference between RAM and ROM?"
- "Help me understand Newton's laws of motion"

### **Generate Practice Questions**
1. Upload a PDF document first
2. Click **"Practice Questions"** quick action
3. AI generates 5 questions from your material
4. Questions are saved in localStorage

### **Get Study Recommendations**
1. Click **"Get Recommendations"** quick action
2. AI analyzes your study stats
3. Receive 5 personalized recommendations
4. Follow the priority and time estimates

### **Context-Aware Learning**
- Upload PDFs to enable context-aware responses
- AI will reference your study materials
- Ask specific questions about uploaded content
- Get explanations based on your documents

---

## 💾 Data Storage (localStorage)

All data is stored locally in your browser:

| Key | Description |
|-----|-------------|
| `llm_api_key` | Your API key (encrypted in browser) |
| `llm_provider` | Selected provider (openai/gemini) |
| `chat_history` | Last 50 chat messages |
| `practice_questions` | Generated questions |
| `study_recommendations` | AI recommendations |

**To clear data**: Use browser's Developer Tools > Application > Local Storage

---

## ⚙️ Configuration Options

### **Available Settings**

```javascript
// In Settings Modal:
- Provider: 'openai' or 'gemini'
- API Key: Your secret key
- Subject: Current study subject
```

### **Customize AI Behavior**

Edit `js/ai-tutor.js` to customize:

```javascript
// Change temperature (creativity)
temperature: 0.7  // 0.0 = precise, 1.0 = creative

// Change max response length
max_tokens: 1000  // Increase for longer responses

// Change model
model: 'gpt-4'  // Or 'gpt-3.5-turbo', 'gemini-pro'
```

---

## 📊 API Usage & Costs

### **OpenAI Pricing** (as of 2024)
- GPT-3.5-Turbo: ~$0.002 per 1K tokens (~750 words)
- GPT-4: ~$0.03 per 1K tokens
- Average chat: 100-500 tokens (~$0.001-0.01)

### **Gemini Pricing**
- Free tier: 60 requests/minute
- No cost for basic usage
- Rate limited

### **Estimate Your Costs**
- 100 chat messages: ~$0.20-2.00 (OpenAI)
- 50 questions generated: ~$0.50-5.00
- 20 recommendations: ~$0.20-2.00

**Tip**: Start with Gemini (free) then upgrade to GPT-4 for better quality

---

## 🔒 Security & Privacy

✅ **Local Storage Only**: API keys stored in browser localStorage  
✅ **No Backend**: Direct API calls from your browser  
✅ **No Data Upload**: PDFs processed locally, only text sent to LLM  
✅ **HTTPS**: All API calls use secure HTTPS  
⚠️ **Keep API Key Secret**: Don't share your API key  
⚠️ **Browser Storage**: Clear on shared computers  

---

## 🛠️ Troubleshooting

### **Error: "API key not configured"**
- Click ⚙️ Settings and enter your API key
- Make sure you clicked "Save Settings"

### **Error: "No LLM provider configured"**
- Check that your API key is valid
- Verify you have credits (OpenAI) or quota (Gemini)

### **Error: "Failed to parse response"**
- Try regenerating your request
- Check your internet connection
- Verify API key is still valid

### **Chat history not loading**
- Check browser's localStorage
- Clear cache and reload page
- Re-enter API key in settings

### **PDF context not working**
- Make sure PDF uploaded successfully
- Check that PDF contains extractable text
- Verify AI Tutor is configured

### **Slow responses**
- Normal for GPT-4 (10-30 seconds)
- Use GPT-3.5-Turbo for faster responses
- Check your internet speed

---

## 🎨 Customization

### **Change Chatbot Appearance**

Edit `css/ai-tutor.css`:

```css
/* Change chatbot colors */
.ai-chat-header {
    background: linear-gradient(135deg, #YOUR_COLOR_1, #YOUR_COLOR_2);
}

/* Change message bubbles */
.ai-message.user .ai-message-content {
    background: #YOUR_COLOR;
}

/* Change position */
.ai-tutor-container {
    bottom: 20px;
    right: 20px;  /* Change to left: 20px for left side */
}
```

### **Add Custom Quick Actions**

Edit `js/ai-tutor-ui.js`:

```javascript
// In injectHTML() method, add:
<button class="ai-quick-action" data-action="custom">Your Action</button>

// In handleQuickAction() method, add:
case 'custom':
    this.sendQuickMessage('Your custom prompt here');
    break;
```

---

## 📚 Advanced Usage

### **Programmatic Access**

```javascript
// Access AI Tutor globally
const aiTutor = window.aiTutor;

// Send a message
const response = await aiTutor.chat("Your message here");

// Generate questions
const questions = await aiTutor.generatePracticeQuestions(pdfText, {
    count: 10,
    difficulty: 'hard',
    topic: 'Physics'
});

// Get recommendations
const recommendations = await aiTutor.getStudyRecommendations({
    totalStudyTime: 50,
    averageFocus: 85,
    level: 15
});

// Set PDF context
aiTutor.setPDFContext("Your PDF text here");

// Clear history
aiTutor.clearHistory();
```

### **Custom Prompts**

```javascript
// Quick methods
await aiTutor.explainConcept("Quantum Entanglement");
await aiTutor.getSummary("Long text to summarize...");
await aiTutor.getStudyTips("Machine Learning");
```

---

## 🔄 Updates & Maintenance

### **Update API Key**
Settings > Enter new key > Save

### **Switch Providers**
Settings > Change provider > Enter new key > Save

### **Clear Chat History**
Click 🗑️ button in chat header

### **Export Chat History**
```javascript
// In browser console
const history = localStorage.getItem('chat_history');
console.log(JSON.parse(history));
```

---

## 📞 Support

### **Issues**
- Check browser console for errors (F12)
- Verify API key is valid
- Ensure sufficient API credits/quota

### **Feature Requests**
- Edit source files in `js/` folder
- Customize as needed
- Restart server to see changes

---

## 🎉 Enjoy Learning with AI!

Your AI tutor is now ready to help you study smarter, not harder! 🚀

**Quick Tips:**
- Upload PDFs for context-aware help
- Use quick actions for common tasks
- Ask follow-up questions for deeper understanding
- Generate practice questions to test yourself
- Get recommendations when feeling stuck

**Happy Learning! 📚✨**
