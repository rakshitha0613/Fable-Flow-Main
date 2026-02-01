// Gamification System - XP, Levels, Badges, Boss Battles, Leaderboards
class GamificationSystem {
    constructor(app) {
        this.app = app;
        this.xpMultiplier = 1;
        this.levelThresholds = this.generateLevelThresholds();
        this.bosses = this.initializeBosses();
        this.badgeDefinitions = this.initializeBadges();
        this.init();
    }

    init() {
        this.updateXPDisplay();
        this.checkLevelUp();
        this.updateBadges();
        this.renderBadges();
        console.log('Gamification init complete. Badges:', this.app.userData.badges.length);
    }

    // XP SYSTEM
    generateLevelThresholds() {
        // Level 1: 0 XP, Level 2: 100 XP, Level 3: 250 XP, etc.
        const thresholds = [0];
        for (let i = 1; i <= 100; i++) {
            thresholds.push(Math.floor(100 * Math.pow(i, 1.5)));
        }
        return thresholds;
    }

    awardXP(amount, reason = '') {
        const userData = this.app.userData;
        
        // Ensure all required properties exist
        if (!userData.stats.xp) userData.stats.xp = 0;
        if (!userData.stats.level) userData.stats.level = 1;
        if (!userData.stats.coins) userData.stats.coins = 0;
        if (!userData.leaderboard) userData.leaderboard = { weeklyXP: 0, weeklyFocusTime: 0 };
        if (!userData.badges) userData.badges = [];
        
        const oldLevel = userData.stats.level;
        
        userData.stats.xp += Math.round(amount * this.xpMultiplier);
        userData.stats.coins += Math.round(amount * 0.1); // 10% of XP as coins
        
        // Update weekly leaderboard stats
        if (!userData.leaderboard.weeklyXP) userData.leaderboard.weeklyXP = 0;
        userData.leaderboard.weeklyXP += Math.round(amount * this.xpMultiplier);
        
        this.app.saveUserData();
        
        // Check for level up
        const newLevel = this.calculateLevel(userData.stats.xp);
        if (newLevel > oldLevel) {
            userData.stats.level = newLevel;
            this.app.saveUserData();
            this.showLevelUpNotification(newLevel);
        }
        
        this.updateXPDisplay();
        this.showXPGain(amount, reason);
    }

    calculateLevel(xp) {
        for (let i = this.levelThresholds.length - 1; i >= 0; i--) {
            if (xp >= this.levelThresholds[i]) {
                return i;
            }
        }
        return 1;
    }

    getXPForNextLevel() {
        const currentLevel = this.app.userData.stats.level;
        return this.levelThresholds[currentLevel] || 0;
    }

    getXPProgress() {
        const currentXP = this.app.userData.stats.xp;
        const currentLevel = this.app.userData.stats.level;
        const currentLevelXP = this.levelThresholds[currentLevel - 1] || 0;
        const nextLevelXP = this.levelThresholds[currentLevel] || currentLevelXP + 100;
        
        const progress = ((currentXP - currentLevelXP) / (nextLevelXP - currentLevelXP)) * 100;
        return Math.min(100, Math.max(0, progress));
    }

    updateXPDisplay() {
        const levelElement = document.getElementById('user-level');
        const xpElement = document.getElementById('user-xp');
        const coinsElement = document.getElementById('user-coins');
        const xpBarElement = document.getElementById('xp-progress-bar');
        const xpTextElement = document.getElementById('xp-progress-text');

        const userData = this.app.userData;
        
        // Ensure stats exist
        if (!userData.stats.xp) userData.stats.xp = 0;
        if (!userData.stats.level) userData.stats.level = 1;
        if (!userData.stats.coins) userData.stats.coins = 0;
        
        const progress = this.getXPProgress();
        const nextLevelXP = this.getXPForNextLevel();

        if (levelElement) levelElement.textContent = `Level ${userData.stats.level}`;
        if (xpElement) xpElement.textContent = `${userData.stats.xp} XP`;
        if (coinsElement) coinsElement.textContent = `${userData.stats.coins} 🪙`;
        if (xpBarElement) xpBarElement.style.width = `${progress}%`;
        if (xpTextElement) {
            xpTextElement.textContent = `${Math.round(progress)}% to Level ${userData.stats.level + 1}`;
        }
        
        // Update leaderboard display
        const yourXPElement = document.getElementById('your-xp');
        if (yourXPElement) {
            yourXPElement.textContent = `${userData.stats.xp} XP`;
        }
    }

    showXPGain(amount, reason) {
        const notification = document.createElement('div');
        notification.className = 'xp-notification';
        notification.innerHTML = `
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                        color: white; padding: 12px 20px; border-radius: 25px;
                        box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
                        display: inline-flex; align-items: center; gap: 10px;
                        animation: slideInRight 0.5s, fadeOut 0.5s 2.5s;">
                <i class="fas fa-star" style="color: #ffd700;"></i>
                <span style="font-weight: bold;">+${amount} XP</span>
                ${reason ? `<span style="opacity: 0.9; font-size: 12px;">• ${reason}</span>` : ''}
            </div>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    showLevelUpNotification(newLevel) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="text-align: center; max-width: 400px; animation: scaleIn 0.5s;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                            padding: 30px; border-radius: 15px; margin-bottom: 20px;">
                    <i class="fas fa-trophy" style="font-size: 64px; color: #ffd700; margin-bottom: 15px;"></i>
                    <h2 style="color: white; margin: 0;">LEVEL UP!</h2>
                    <h1 style="color: #ffd700; font-size: 48px; margin: 10px 0;">Level ${newLevel}</h1>
                    <p style="color: rgba(255,255,255,0.9); margin: 0;">You're becoming a study master!</p>
                </div>
                <div style="margin-bottom: 20px;">
                    <p><strong>Rewards:</strong></p>
                    <p>🪙 +${newLevel * 10} Coins</p>
                    <p>✨ New abilities unlocked!</p>
                </div>
                <button onclick="this.closest('.modal-overlay').remove()" 
                        class="btn btn-primary">
                    Awesome! 🎉
                </button>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Award level up bonus
        this.app.userData.stats.coins += newLevel * 10;
        this.app.saveUserData();
        this.updateXPDisplay();
    }

    checkLevelUp() {
        const currentXP = this.app.userData.stats.xp;
        const calculatedLevel = this.calculateLevel(currentXP);
        
        if (calculatedLevel !== this.app.userData.stats.level) {
            this.app.userData.stats.level = calculatedLevel;
            this.app.saveUserData();
        }
    }

    // BADGES SYSTEM
    initializeBadges() {
        return [
            { id: 'first-session', name: 'First Steps', icon: 'fa-play', description: 'Complete your first study session', requirement: () => this.app.userData.stats.totalStudyTime > 0 },
            { id: 'focus-master', name: 'Focus Master', icon: 'fa-eye', description: 'Maintain 90%+ focus for 30 minutes', requirement: () => this.checkFocusMaster() },
            { id: 'study-marathon', name: 'Study Marathon', icon: 'fa-running', description: 'Study for 2 hours in one day', requirement: () => this.checkDailyStudyTime(120) },
            { id: 'week-warrior', name: 'Week Warrior', icon: 'fa-calendar-week', description: 'Study 7 days in a row', requirement: () => this.app.userData.stats.studyStreak >= 7 },
            { id: 'pdf-scholar', name: 'PDF Scholar', icon: 'fa-file-pdf', description: 'Summarize 10 PDFs', requirement: () => this.app.userData.stats.pdfsSummarized >= 10 },
            { id: 'level-10', name: 'Rising Star', icon: 'fa-star', description: 'Reach Level 10', requirement: () => this.app.userData.stats.level >= 10 },
            { id: 'level-25', name: 'Academic Ace', icon: 'fa-trophy', description: 'Reach Level 25', requirement: () => this.app.userData.stats.level >= 25 },
            { id: 'level-50', name: 'Study Legend', icon: 'fa-crown', description: 'Reach Level 50', requirement: () => this.app.userData.stats.level >= 50 },
            { id: 'coin-collector', name: 'Coin Collector', icon: 'fa-coins', description: 'Collect 1000 coins', requirement: () => this.app.userData.stats.coins >= 1000 },
            { id: 'boss-slayer', name: 'Boss Slayer', icon: 'fa-dragon', description: 'Defeat your first boss', requirement: () => this.app.userData.stats.bossesDefeated >= 1 },
            { id: 'boss-legend', name: 'Boss Legend', icon: 'fa-shield-alt', description: 'Defeat 5 bosses', requirement: () => this.app.userData.stats.bossesDefeated >= 5 },
            { id: 'early-bird', name: 'Early Bird', icon: 'fa-sunrise', description: 'Study before 8 AM', requirement: () => this.checkEarlyBird() },
            { id: 'night-owl', name: 'Night Owl', icon: 'fa-moon', description: 'Study after 10 PM', requirement: () => this.checkNightOwl() }
        ];
    }

    checkFocusMaster() {
        // Check if user had 90%+ focus for 30 minutes
        const focusData = this.app.userData.focusData || [];
        if (focusData.length < 30) return false;
        
        const recent30 = focusData.slice(-30);
        const avgFocus = recent30.reduce((sum, d) => sum + (d.focus || 0), 0) / recent30.length;
        return avgFocus >= 90;
    }

    checkDailyStudyTime(minutes) {
        const today = new Date().toDateString();
        const todayData = (this.app.userData.focusData || []).filter(d => {
            return new Date(d.timestamp).toDateString() === today;
        });
        
        return todayData.length >= minutes;
    }

    checkEarlyBird() {
        const recentSessions = (this.app.userData.focusData || []).slice(-10);
        return recentSessions.some(d => new Date(d.timestamp).getHours() < 8);
    }

    checkNightOwl() {
        const recentSessions = (this.app.userData.focusData || []).slice(-10);
        return recentSessions.some(d => new Date(d.timestamp).getHours() >= 22);
    }

    updateBadges() {
        const unlockedBadges = [];
        
        // Ensure badges array exists
        if (!this.app.userData.badges) {
            this.app.userData.badges = [];
        }
        
        this.badgeDefinitions.forEach(badge => {
            try {
                if (badge.requirement() && !this.app.userData.badges.includes(badge.id)) {
                    unlockedBadges.push(badge);
                    this.app.userData.badges.push(badge.id);
                    this.showBadgeUnlocked(badge);
                }
            } catch (error) {
                console.log(`Badge ${badge.id} check failed:`, error);
            }
        });
        
        if (unlockedBadges.length > 0) {
            this.app.saveUserData();
        }
        
        this.renderBadges();
    }

    showBadgeUnlocked(badge) {
        const notification = document.createElement('div');
        notification.className = 'badge-notification';
        notification.innerHTML = `
            <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); 
                        color: white; padding: 15px 25px; border-radius: 15px;
                        box-shadow: 0 4px 20px rgba(240, 147, 251, 0.4);
                        display: inline-flex; align-items: center; gap: 15px;
                        animation: bounceIn 0.8s;">
                <i class="fas ${badge.icon}" style="font-size: 32px; color: #ffd700;"></i>
                <div>
                    <div style="font-weight: bold; font-size: 16px;">Badge Unlocked!</div>
                    <div style="opacity: 0.9;">${badge.name}</div>
                </div>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 4000);
    }

    renderBadges() {
        const badgesContainer = document.getElementById('badges-grid');
        if (!badgesContainer) {
            console.log('Badges container not found');
            return;
        }
        
        badgesContainer.innerHTML = '';
        
        // Ensure badges array exists
        if (!this.app.userData.badges) {
            this.app.userData.badges = [];
        }
        
        this.badgeDefinitions.forEach(badge => {
            const unlocked = this.app.userData.badges.includes(badge.id);
            const badgeCard = document.createElement('div');
            badgeCard.className = `badge-card ${unlocked ? 'unlocked' : 'locked'}`;
            badgeCard.style.cssText = `
                padding: 20px;
                border-radius: 15px;
                text-align: center;
                transition: all 0.3s;
                cursor: pointer;
                ${unlocked ? 
                    'background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;' : 
                    'background: #f5f5f5; color: #999;'}
            `;
            badgeCard.innerHTML = `
                <i class="fas ${badge.icon}" style="font-size: 32px; color: ${unlocked ? '#ffd700' : '#666'};"></i>
                <div style="font-weight: bold; margin-top: 8px;">${badge.name}</div>
                <div style="font-size: 11px; opacity: 0.8; margin-top: 4px;">${badge.description}</div>
            `;
            badgesContainer.appendChild(badgeCard);
        });
        
        console.log(`Rendered ${this.badgeDefinitions.length} badges, ${this.app.userData.badges.length} unlocked`);
    }

    // BOSS BATTLES SYSTEM
    initializeBosses() {
        return [
            { id: 'procrastination', name: 'The Procrastinator', hp: 100, requiredFocus: 80, requiredTime: 30, xpReward: 500, icon: '😴' },
            { id: 'distraction', name: 'Distraction Dragon', hp: 150, requiredFocus: 85, requiredTime: 45, xpReward: 750, icon: '🐉' },
            { id: 'fatigue', name: 'Fatigue Fiend', hp: 200, requiredFocus: 75, requiredTime: 60, xpReward: 1000, icon: '😵' },
            { id: 'stress', name: 'Stress Monster', hp: 250, requiredFocus: 90, requiredTime: 90, xpReward: 1500, icon: '👹' },
            { id: 'burnout', name: 'Burnout Beast', hp: 300, requiredFocus: 95, requiredTime: 120, xpReward: 2500, icon: '🔥' }
        ];
    }

    startBossBattle(bossId) {
        const boss = this.bosses.find(b => b.id === bossId);
        if (!boss) return;
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'boss-battle-modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px; text-align: center;">
                <h2>Boss Battle!</h2>
                <div style="font-size: 64px; margin: 20px 0;">${boss.icon}</div>
                <h3>${boss.name}</h3>
                <div style="margin: 20px 0;">
                    <div class="boss-hp-bar" style="background: #ddd; border-radius: 10px; height: 20px; overflow: hidden;">
                        <div id="boss-hp-fill" style="background: linear-gradient(90deg, #f093fb 0%, #f5576c 100%); 
                                                       width: 100%; height: 100%; transition: width 0.3s;"></div>
                    </div>
                    <p style="margin-top: 8px;"><strong>HP:</strong> <span id="boss-hp-text">${boss.hp}/${boss.hp}</span></p>
                </div>
                <div style="background: rgba(102, 126, 234, 0.1); padding: 15px; border-radius: 10px; margin-bottom: 20px;">
                    <p><strong>Victory Conditions:</strong></p>
                    <p>🎯 Maintain ${boss.requiredFocus}%+ focus</p>
                    <p>⏱️ Study for ${boss.requiredTime} minutes</p>
                    <p>🏆 Reward: ${boss.xpReward} XP + Special Badge</p>
                </div>
                <div style="display: flex; gap: 10px; justify-content: center;">
                    <button onclick="window.gamification.acceptBossBattle('${bossId}')" class="btn btn-primary">
                        <i class="fas fa-sword"></i> Accept Challenge
                    </button>
                    <button onclick="this.closest('.modal-overlay').remove()" class="btn btn-secondary">
                        Later
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    }

    acceptBossBattle(bossId) {
        const boss = this.bosses.find(b => b.id === bossId);
        if (!boss) return;
        
        // Store active boss battle
        this.activeBoss = {
            ...boss,
            currentHP: boss.hp,
            startTime: Date.now(),
            damageDealt: 0
        };
        
        // Close modal
        const modal = document.getElementById('boss-battle-modal');
        if (modal) modal.remove();
        
        // Start tracking
        this.monitorBossBattle();
        
        alert(`Boss battle started! Keep your focus above ${boss.requiredFocus}% to damage the ${boss.name}!`);
    }

    monitorBossBattle() {
        if (!this.activeBoss) return;
        
        // This will be called periodically during focus tracking
        const focusLevel = this.app.userData.focusData.slice(-1)[0]?.focus || 0;
        const elapsed = (Date.now() - this.activeBoss.startTime) / 1000 / 60; // minutes
        
        if (focusLevel >= this.activeBoss.requiredFocus) {
            // Deal damage based on focus
            const damage = (focusLevel / 100) * 2;
            this.activeBoss.currentHP = Math.max(0, this.activeBoss.currentHP - damage);
            this.activeBoss.damageDealt += damage;
        }
        
        // Check win condition
        if (this.activeBoss.currentHP <= 0 || elapsed >= this.activeBoss.requiredTime) {
            this.endBossBattle(this.activeBoss.currentHP <= 0);
        }
    }

    endBossBattle(victory) {
        if (!this.activeBoss) return;
        
        if (victory) {
            this.app.userData.stats.bossesDefeated++;
            this.awardXP(this.activeBoss.xpReward, `Defeated ${this.activeBoss.name}!`);
            
            const modal = document.createElement('div');
            modal.className = 'modal-overlay';
            modal.innerHTML = `
                <div class="modal-content" style="text-align: center; max-width: 400px;">
                    <h2 style="color: #4caf50;">🎉 VICTORY! 🎉</h2>
                    <div style="font-size: 48px; margin: 20px 0;">${this.activeBoss.icon}</div>
                    <h3>You defeated ${this.activeBoss.name}!</h3>
                    <div style="background: rgba(76, 175, 80, 0.1); padding: 15px; border-radius: 10px; margin: 20px 0;">
                        <p><strong>Rewards:</strong></p>
                        <p>⭐ ${this.activeBoss.xpReward} XP</p>
                        <p>🪙 ${this.activeBoss.xpReward / 10} Coins</p>
                        <p>🏆 Boss Slayer Badge</p>
                    </div>
                    <button onclick="this.closest('.modal-overlay').remove()" class="btn btn-primary">
                        Claim Rewards!
                    </button>
                </div>
            `;
            document.body.appendChild(modal);
        } else {
            alert(`The ${this.activeBoss.name} was too strong this time. Train more and try again!`);
        }
        
        this.activeBoss = null;
        this.app.saveUserData();
        this.updateBadges();
    }
}

// Make it globally accessible
window.GamificationSystem = GamificationSystem;
