// Exam Countdown System
class ExamCountdown {
    constructor(app) {
        this.app = app;
        this.reminderInterval = null;
        this.init();
    }

    init() {
        // Ensure exams array exists
        if (!this.app.userData.exams) {
            this.app.userData.exams = [];
        }
        
        this.renderExamList();
        this.startCountdownTimers();
        this.startReminderTimers();
        this.requestNotificationPermission();
    }

    addExam(name, date, subject) {
        if (!this.app.userData.exams) {
            this.app.userData.exams = [];
        }

        const exam = {
            id: Date.now(),
            name,
            date: new Date(date).getTime(),
            subject,
            completed: false,
            durationMinutes: 120,
            alarmSent: false,
            lastReminderAt: 0
        };

        this.app.userData.exams.push(exam);
        this.app.saveUserData();
        this.renderExamList();
        this.startCountdownTimers();
        this.startReminderTimers();
    }

    removeExam(id) {
        this.app.userData.exams = this.app.userData.exams.filter(e => e.id !== id);
        this.app.saveUserData();
        this.renderExamList();
    }

    markComplete(id) {
        const exam = this.app.userData.exams.find(e => e.id === id);
        if (exam) {
            exam.completed = true;
            this.app.saveUserData();
            this.renderExamList();
        }
    }

    getTimeUntil(examDate) {
        const now = Date.now();
        const diff = examDate - now;

        if (diff < 0) return { expired: true };

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        return { days, hours, minutes, seconds, expired: false };
    }

    getExamEndTime(exam) {
        const durationMinutes = exam.durationMinutes || 120;
        return exam.date + durationMinutes * 60 * 1000;
    }

    formatDuration(ms) {
        const totalMinutes = Math.max(0, Math.floor(ms / (1000 * 60)));
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;

        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        }
        return `${minutes}m`;
    }

    requestNotificationPermission() {
        if (!('Notification' in window)) return;

        if (Notification.permission === 'default') {
            Notification.requestPermission().catch(() => {
                // Ignore permission errors
            });
        }
    }

    sendReminder(message, type = 'info') {
        if (this.app && typeof this.app.showNotification === 'function') {
            this.app.showNotification(message, type);
        }

        if ('Notification' in window && Notification.permission === 'granted') {
            try {
                new Notification('Exam Reminder', { body: message });
            } catch (error) {
                // Ignore Notification errors
            }
        }
    }

    renderExamList() {
        const container = document.getElementById('exam-list');
        if (!container) {
            console.log('Exam list container not found');
            return;
        }

        // Ensure exams array exists
        if (!this.app.userData.exams) {
            this.app.userData.exams = [];
        }

        if (this.app.userData.exams.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #999;">
                    <i class="fas fa-calendar-plus" style="font-size: 48px; margin-bottom: 15px;"></i>
                    <p>No exams added yet. Click "Add Exam" to get started!</p>
                </div>
            `;
            return;
        }

        // Sort exams by date
        const sortedExams = [...this.app.userData.exams].sort((a, b) => a.date - b.date);

        container.innerHTML = sortedExams.map(exam => {
            const time = this.getTimeUntil(exam.date);
            const dateObj = new Date(exam.date);
            
            let urgencyClass = '';
            let urgencyColor = '#667eea';
            
            if (exam.completed) {
                urgencyClass = 'completed';
                urgencyColor = '#888';
            } else if (time.expired) {
                urgencyClass = 'expired';
                urgencyColor = '#ff6b6b';
            } else if (time.days <= 3) {
                urgencyClass = 'urgent';
                urgencyColor = '#ff6b6b';
            } else if (time.days <= 7) {
                urgencyClass = 'warning';
                urgencyColor = '#ffd43b';
            }

            return `
                <div class="exam-card ${urgencyClass}" data-exam-id="${exam.id}" 
                     style="background: linear-gradient(135deg, ${urgencyColor} 0%, ${urgencyColor}cc 100%);
                            color: white; padding: 20px; border-radius: 15px; margin-bottom: 15px;
                            ${exam.completed ? 'opacity: 0.6;' : ''}">
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <div style="flex: 1;">
                            <h3 style="margin: 0 0 5px 0; ${exam.completed ? 'text-decoration: line-through;' : ''}">${exam.name}</h3>
                            <p style="margin: 0 0 10px 0; opacity: 0.9; font-size: 14px;">
                                <i class="fas fa-book"></i> ${exam.subject}
                            </p>
                            <p style="margin: 0; opacity: 0.9; font-size: 13px;">
                                <i class="fas fa-calendar"></i> ${dateObj.toLocaleDateString()} at ${dateObj.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </p>
                        </div>
                        <div style="text-align: right;">
                            ${!exam.completed && !time.expired ? `
                                <div class="countdown-timer" id="countdown-${exam.id}"
                                     style="font-size: 24px; font-weight: bold; margin-bottom: 10px;">
                                    ${time.days}d ${time.hours}h ${time.minutes}m
                                </div>
                            ` : ''}
                            ${time.expired && !exam.completed ? `
                                <div style="font-size: 18px; font-weight: bold; margin-bottom: 10px;">
                                    EXPIRED
                                </div>
                            ` : ''}
                            ${exam.completed ? `
                                <div style="font-size: 18px; margin-bottom: 10px;">
                                    <i class="fas fa-check-circle"></i> Completed
                                </div>
                            ` : ''}
                            <div style="display: flex; gap: 8px; justify-content: flex-end;">
                                ${!exam.completed ? `
                                    <button onclick="window.examCountdown.markComplete(${exam.id})" 
                                            style="background: rgba(255,255,255,0.3); border: none; 
                                                   padding: 8px 12px; border-radius: 8px; cursor: pointer;
                                                   color: white; font-size: 12px;">
                                        <i class="fas fa-check"></i>
                                    </button>
                                ` : ''}
                                <button onclick="window.examCountdown.removeExam(${exam.id})" 
                                        style="background: rgba(255,255,255,0.3); border: none; 
                                               padding: 8px 12px; border-radius: 8px; cursor: pointer;
                                               color: white; font-size: 12px;">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    startCountdownTimers() {
        // Clear existing interval
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }

        // Update countdowns every second
        this.timerInterval = setInterval(() => {
            if (!this.app.userData.exams) return;

            this.app.userData.exams.forEach(exam => {
                if (exam.completed) return;

                const timerElement = document.getElementById(`countdown-${exam.id}`);
                if (!timerElement) return;

                const time = this.getTimeUntil(exam.date);
                
                if (time.expired) {
                    this.renderExamList(); // Re-render to show expired state
                } else {
                    timerElement.textContent = `${time.days}d ${time.hours}h ${time.minutes}m ${time.seconds}s`;
                }
            });
        }, 1000);
    }

    startReminderTimers() {
        if (this.reminderInterval) {
            clearInterval(this.reminderInterval);
        }

        const oneDayMs = 24 * 60 * 60 * 1000;
        const fiveMinutesMs = 5 * 60 * 1000;

        this.reminderInterval = setInterval(() => {
            if (!this.app.userData.exams) return;

            const now = Date.now();

            this.app.userData.exams.forEach(exam => {
                if (exam.completed) return;

                const endTime = this.getExamEndTime(exam);
                const msUntilStart = exam.date - now;
                const msUntilEnd = endTime - now;

                if (msUntilEnd <= 0) return;

                if (msUntilStart <= oneDayMs && msUntilStart > 0 && !exam.alarmSent) {
                    const dateObj = new Date(exam.date);
                    this.sendReminder(
                        `⏰ Exam alarm: ${exam.name} is tomorrow at ${dateObj.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`,
                        'warning'
                    );
                    exam.alarmSent = true;
                    this.app.saveUserData();
                }

                if (msUntilStart <= oneDayMs) {
                    const lastReminder = exam.lastReminderAt || 0;
                    if (now - lastReminder >= fiveMinutesMs) {
                        const message = msUntilStart > 0
                            ? `📘 ${exam.name} starts in ${this.formatDuration(msUntilStart)}.`
                            : `📝 ${exam.name} is in progress. Time remaining: ${this.formatDuration(msUntilEnd)}.`;

                        this.sendReminder(message, 'info');
                        exam.lastReminderAt = now;
                        this.app.saveUserData();
                    }
                }
            });
        }, 60 * 1000);
    }

    showAddExamModal() {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <h2><i class="fas fa-calendar-plus"></i> Add New Exam</h2>
                <form id="add-exam-form" style="margin-top: 20px;">
                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 8px; font-weight: 600;">Exam Name</label>
                        <input type="text" id="exam-name" required
                               placeholder="e.g., Final Math Exam"
                               style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; 
                                      border-radius: 10px; font-size: 14px;">
                    </div>
                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 8px; font-weight: 600;">Subject</label>
                        <input type="text" id="exam-subject" required
                               placeholder="e.g., Mathematics"
                               style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; 
                                      border-radius: 10px; font-size: 14px;">
                    </div>
                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 8px; font-weight: 600;">Date & Time</label>
                        <input type="datetime-local" id="exam-date" required
                               style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; 
                                      border-radius: 10px; font-size: 14px;">
                    </div>
                    <div style="display: flex; gap: 10px;">
                        <button type="submit" class="btn btn-primary" style="flex: 1;">
                            <i class="fas fa-plus"></i> Add Exam
                        </button>
                        <button type="button" onclick="this.closest('.modal-overlay').remove()" 
                                class="btn btn-secondary">
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(modal);

        // Handle form submission
        const form = document.getElementById('add-exam-form');
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const name = document.getElementById('exam-name').value;
            const subject = document.getElementById('exam-subject').value;
            const date = document.getElementById('exam-date').value;

            this.addExam(name, date, subject);
            modal.remove();
        });
    }
}

window.ExamCountdown = ExamCountdown;
