// Study Heatmap - Visualize study activity over time
class StudyHeatmap {
    constructor(app) {
        this.app = app;
        this.months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        this.days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    }

    renderHeatmap(containerId = 'heatmap-container') {
        const container = document.getElementById(containerId);
        if (!container) {
            console.log('Heatmap container not found');
            return;
        }

        // Ensure heatmap data exists
        if (!this.app.userData.heatmapData) {
            this.app.userData.heatmapData = {};
        }
        
        const heatmapData = this.app.userData.heatmapData;
        const today = new Date();
        const startDate = new Date(today);
        startDate.setDate(today.getDate() - 364); // Show last year

        container.innerHTML = '';
        
        // Create heatmap header
        const header = document.createElement('div');
        header.style.cssText = 'display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;';
        header.innerHTML = `
            <h3 style="margin: 0;">Study Activity</h3>
            <div style="display: flex; gap: 10px; align-items: center; font-size: 12px;">
                <span>Less</span>
                <div style="display: flex; gap: 3px;">
                    <div style="width: 15px; height: 15px; background: #ebedf0; border-radius: 3px;"></div>
                    <div style="width: 15px; height: 15px; background: #c6e48b; border-radius: 3px;"></div>
                    <div style="width: 15px; height: 15px; background: #7bc96f; border-radius: 3px;"></div>
                    <div style="width: 15px; height: 15px; background: #239a3b; border-radius: 3px;"></div>
                    <div style="width: 15px; height: 15px; background: #196127; border-radius: 3px;"></div>
                </div>
                <span>More</span>
            </div>
        `;
        container.appendChild(header);

        // Create heatmap grid
        const grid = document.createElement('div');
        grid.style.cssText = 'display: grid; grid-template-columns: repeat(53, 1fr); gap: 3px; padding: 10px; background: white; border-radius: 10px;';

        const currentDate = new Date(startDate);
        const cells = [];

        // Generate 365 days of cells
        for (let i = 0; i < 365; i++) {
            const dateStr = currentDate.toDateString();
            const activity = heatmapData[dateStr] || 0;
            const color = this.getHeatmapColor(activity);
            
            const cell = document.createElement('div');
            cell.style.cssText = `
                width: 12px;
                height: 12px;
                background: ${color};
                border-radius: 2px;
                cursor: pointer;
                transition: all 0.2s;
            `;
            cell.title = `${dateStr}: ${activity} study sessions`;
            
            cell.onmouseenter = (e) => {
                e.target.style.transform = 'scale(1.5)';
                e.target.style.boxShadow = '0 2px 8px rgba(0,0,0,0.3)';
            };
            cell.onmouseleave = (e) => {
                e.target.style.transform = 'scale(1)';
                e.target.style.boxShadow = 'none';
            };
            
            grid.appendChild(cell);
            cells.push({ date: new Date(currentDate), activity });
            
            currentDate.setDate(currentDate.getDate() + 1);
        }

        container.appendChild(grid);

        // Add statistics
        const stats = this.calculateHeatmapStats(cells);
        const statsDiv = document.createElement('div');
        statsDiv.style.cssText = 'margin-top: 20px; display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px;';
        statsDiv.innerHTML = `
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                        color: white; padding: 15px; border-radius: 10px; text-align: center;">
                <div style="font-size: 24px; font-weight: bold;">${stats.totalDays}</div>
                <div style="font-size: 12px; opacity: 0.9;">Total Study Days</div>
            </div>
            <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); 
                        color: white; padding: 15px; border-radius: 10px; text-align: center;">
                <div style="font-size: 24px; font-weight: bold;">${stats.currentStreak}</div>
                <div style="font-size: 12px; opacity: 0.9;">Current Streak</div>
            </div>
            <div style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); 
                        color: white; padding: 15px; border-radius: 10px; text-align: center;">
                <div style="font-size: 24px; font-weight: bold;">${stats.longestStreak}</div>
                <div style="font-size: 12px; opacity: 0.9;">Longest Streak</div>
            </div>
            <div style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%); 
                        color: white; padding: 15px; border-radius: 10px; text-align: center;">
                <div style="font-size: 24px; font-weight: bold;">${stats.totalSessions}</div>
                <div style="font-size: 12px; opacity: 0.9;">Total Sessions</div>
            </div>
        `;
        container.appendChild(statsDiv);
    }

    getHeatmapColor(activity) {
        if (activity === 0) return '#ebedf0';
        if (activity <= 2) return '#c6e48b';
        if (activity <= 5) return '#7bc96f';
        if (activity <= 10) return '#239a3b';
        return '#196127';
    }

    calculateHeatmapStats(cells) {
        let totalDays = 0;
        let totalSessions = 0;
        let currentStreak = 0;
        let longestStreak = 0;
        let tempStreak = 0;

        const today = new Date().toDateString();
        let countingStreak = true;

        // Reverse iterate to count current streak
        for (let i = cells.length - 1; i >= 0; i--) {
            const cell = cells[i];
            
            if (cell.activity > 0) {
                totalDays++;
                totalSessions += cell.activity;
                tempStreak++;
                
                if (countingStreak) {
                    currentStreak++;
                }
            } else {
                if (tempStreak > longestStreak) {
                    longestStreak = tempStreak;
                }
                tempStreak = 0;
                
                // Stop counting current streak after first gap
                if (cell.date.toDateString() !== today) {
                    countingStreak = false;
                }
            }
        }

        if (tempStreak > longestStreak) {
            longestStreak = tempStreak;
        }

        return {
            totalDays,
            totalSessions,
            currentStreak,
            longestStreak
        };
    }
}

window.StudyHeatmap = StudyHeatmap;
