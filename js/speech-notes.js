// Speech-to-Text Notes System
class SpeechToTextNotes {
    constructor(app) {
        this.app = app;
        this.recognition = null;
        this.isListening = false;
        this.currentNote = '';
        this.notes = this.loadNotes();
        this.shouldRestart = false;
        this.init();
    }

    init() {
        // Check browser support
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = true;
            this.recognition.interimResults = true;
            this.recognition.lang = 'en-US';

            this.recognition.maxAlternatives = 1;
            this.recognition.onstart = () => this.handleStart();

            this.recognition.onresult = (event) => this.handleResult(event);
            this.recognition.onerror = (event) => this.handleError(event);
            this.recognition.onend = () => this.handleEnd();
        }
        
        this.renderNotes();
    }

    async requestMicPermission() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            return false;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop());
            return true;
        } catch (error) {
            console.error('Microphone permission error:', error);
            return false;
        }
    }

    loadNotes() {
        const saved = localStorage.getItem('speechNotes');
        return saved ? JSON.parse(saved) : [];
    }

    saveNotes() {
        localStorage.setItem('speechNotes', JSON.stringify(this.notes));
    }

    async startListening() {
        if (!this.recognition) {
            alert('Speech recognition is not supported in your browser. Please use Chrome, Edge, or Safari.');
            return;
        }

        if (this.isListening) return;

        const micGranted = await this.requestMicPermission();
        if (!micGranted) {
            const status = document.getElementById('speech-status');
            if (status) {
                status.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Microphone access denied';
                status.style.color = '#ff6b6b';
            }
            return;
        }

        this.isListening = true;
        this.shouldRestart = true;
        this.currentNote = '';
        try {
            this.recognition.start();
        } catch (error) {
            console.error('Speech recognition start error:', error);
        }
        this.updateUI();
        
        // Show status
        const status = document.getElementById('speech-status');
        if (status) {
            status.innerHTML = '<i class="fas fa-microphone"></i> Listening... Speak now!';
            status.style.color = '#ff6b6b';
        }
    }

    stopListening() {
        if (!this.recognition) return;

        this.isListening = false;
        this.shouldRestart = false;
        this.recognition.stop();
        
        // Save note if there's content
        if (this.currentNote.trim()) {
            this.saveCurrentNote();
        }
        
        this.updateUI();
    }

    handleResult(event) {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalTranscript += transcript + ' ';
            } else {
                interimTranscript += transcript;
            }
        }

        this.currentNote += finalTranscript;
        
        // Update live transcript
        const transcriptElement = document.getElementById('live-transcript');
        if (transcriptElement) {
            transcriptElement.innerHTML = `
                <div style="color: #333;">${this.currentNote}</div>
                <div style="color: #999; font-style: italic;">${interimTranscript}</div>
            `;
        }

        this.updateUI();
    }

    handleStart() {
        const status = document.getElementById('speech-status');
        if (status) {
            status.innerHTML = '<i class="fas fa-microphone"></i> Listening... Speak now!';
            status.style.color = '#ff6b6b';
        }
    }

    handleError(event) {
        console.error('Speech recognition error:', event.error);
        
        const status = document.getElementById('speech-status');
        if (status) {
            let message = `Error: ${event.error}`;
            if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                message = 'Microphone permission denied. Please allow mic access.';
            } else if (event.error === 'audio-capture') {
                message = 'No microphone detected. Please connect a mic.';
            } else if (event.error === 'network') {
                message = 'Network error. Please check your connection.';
            }
            status.innerHTML = `<i class="fas fa-exclamation-triangle"></i> ${message}`;
            status.style.color = '#ff6b6b';
        }
        
        this.isListening = false;
        this.shouldRestart = false;
        this.updateUI();
    }

    handleEnd() {
        if (this.shouldRestart) {
            try {
                this.recognition.start();
                return;
            } catch (error) {
                console.error('Speech recognition restart error:', error);
            }
        }

        this.isListening = false;
        this.updateUI();
        
        const status = document.getElementById('speech-status');
        if (status) {
            status.innerHTML = '<i class="fas fa-microphone-slash"></i> Stopped';
            status.style.color = '#999';
        }
    }

    saveCurrentNote() {
        if (!this.currentNote.trim()) return;

        const note = {
            id: Date.now(),
            content: this.currentNote.trim(),
            timestamp: new Date().toISOString(),
            tags: []
        };

        this.notes.unshift(note);
        this.saveNotes();
        this.renderNotes();
        
        this.currentNote = '';
        const transcriptElement = document.getElementById('live-transcript');
        if (transcriptElement) {
            transcriptElement.innerHTML = '';
        }
        
        // Award XP
        if (this.app.gamification) {
            this.app.gamification.awardXP(10, 'Voice note added');
        }
    }

    deleteNote(id) {
        this.notes = this.notes.filter(n => n.id !== id);
        this.saveNotes();
        this.renderNotes();
    }

    exportNote(id) {
        const note = this.notes.find(n => n.id === id);
        if (!note) return;

        const blob = new Blob([note.content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `note-${new Date(note.timestamp).toLocaleDateString()}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    }

    copyNote(id) {
        const note = this.notes.find(n => n.id === id);
        if (!note) return;

        navigator.clipboard.writeText(note.content).then(() => {
            alert('Note copied to clipboard!');
        });
    }

    renderNotes() {
        const container = document.getElementById('notes-list');
        if (!container) {
            console.log('Notes list container not found');
            return;
        }

        if (this.notes.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #999;">
                    <i class="fas fa-sticky-note" style="font-size: 48px; margin-bottom: 15px;"></i>
                    <p>No notes yet. Click the microphone to start recording!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.notes.map(note => `
            <div class="note-card" style="background: white; padding: 20px; border-radius: 15px; 
                                           margin-bottom: 15px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
                    <div>
                        <div style="font-size: 12px; color: #999; margin-bottom: 5px;">
                            <i class="fas fa-clock"></i> ${new Date(note.timestamp).toLocaleString()}
                        </div>
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button onclick="window.speechNotes.copyNote(${note.id})" 
                                title="Copy"
                                style="background: none; border: none; color: #667eea; 
                                       cursor: pointer; font-size: 16px; padding: 5px;">
                            <i class="fas fa-copy"></i>
                        </button>
                        <button onclick="window.speechNotes.exportNote(${note.id})" 
                                title="Export"
                                style="background: none; border: none; color: #4caf50; 
                                       cursor: pointer; font-size: 16px; padding: 5px;">
                            <i class="fas fa-download"></i>
                        </button>
                        <button onclick="window.speechNotes.deleteNote(${note.id})" 
                                title="Delete"
                                style="background: none; border: none; color: #ff6b6b; 
                                       cursor: pointer; font-size: 16px; padding: 5px;">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div style="line-height: 1.6; color: #333;">
                    ${note.content}
                </div>
                <div style="margin-top: 15px; font-size: 12px; color: #999;">
                    ${note.content.split(' ').length} words
                </div>
            </div>
        `).join('');
    }

    updateUI() {
        const startBtn = document.getElementById('start-recording');
        const stopBtn = document.getElementById('stop-recording');
        const saveBtn = document.getElementById('save-note');

        if (startBtn) startBtn.disabled = this.isListening;
        if (stopBtn) stopBtn.disabled = !this.isListening;
        if (saveBtn) saveBtn.disabled = !this.currentNote.trim();
    }

    showLanguageSelector() {
        const languages = [
            { code: 'en-US', name: 'English (US)' },
            { code: 'en-GB', name: 'English (UK)' },
            { code: 'es-ES', name: 'Spanish' },
            { code: 'fr-FR', name: 'French' },
            { code: 'de-DE', name: 'German' },
            { code: 'it-IT', name: 'Italian' },
            { code: 'pt-PT', name: 'Portuguese' },
            { code: 'zh-CN', name: 'Chinese' },
            { code: 'ja-JP', name: 'Japanese' },
            { code: 'ko-KR', name: 'Korean' }
        ];

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 400px;">
                <h2><i class="fas fa-globe"></i> Select Language</h2>
                <div style="margin-top: 20px;">
                    ${languages.map(lang => `
                        <button onclick="window.speechNotes.setLanguage('${lang.code}'); 
                                        this.closest('.modal-overlay').remove();"
                                style="width: 100%; padding: 12px; margin-bottom: 10px; 
                                       border: 2px solid #e0e0e0; border-radius: 10px; 
                                       background: white; cursor: pointer; text-align: left;
                                       transition: all 0.3s;"
                                onmouseover="this.style.borderColor='#667eea'; this.style.background='#f0f0ff';"
                                onmouseout="this.style.borderColor='#e0e0e0'; this.style.background='white';">
                            ${lang.name}
                        </button>
                    `).join('')}
                </div>
                <button onclick="this.closest('.modal-overlay').remove()" 
                        class="btn btn-secondary" style="margin-top: 15px; width: 100%;">
                    Cancel
                </button>
            </div>
        `;

        document.body.appendChild(modal);
    }

    setLanguage(code) {
        if (this.recognition) {
            this.recognition.lang = code;
            alert(`Language set to: ${code}`);
        }
    }
}

window.SpeechToTextNotes = SpeechToTextNotes;
