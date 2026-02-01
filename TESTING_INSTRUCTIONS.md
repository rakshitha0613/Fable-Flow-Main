# Testing Instructions for New Features

## Quick Test Steps

1. **Open the application** in your browser (Chrome recommended)
   - Navigate to `index.html` or your local server

2. **Open Browser Developer Console**
   - Press `F12` or `Ctrl+Shift+I` (Windows) / `Cmd+Option+I` (Mac)
   - Click on the "Console" tab

3. **Look for initialization messages**
   - You should see:
     ```
     Initializing EduFocus App...
     Initializing Gamification System...
     Gamification initialized. XP: X Level: Y
     Initializing Study Heatmap...
     Heatmap rendered
     Initializing Exam Countdown...
     Exam Countdown initialized
     Initializing Speech-to-Text Notes...
     Speech Notes initialized
     App initialization complete!
     ```

4. **Test the Features**

   ### Test XP System
   - On the dashboard, you should see an XP progress bar at the top
   - Click the **"+10 XP Test"** button to award yourself XP
   - Watch the XP bar fill up and coins increase
   - Check console for "Awarding X XP" messages

   ### Test Badges
   - Click on "Badges" in the navigation menu
   - You should see a grid of badge cards
   - Some may be unlocked (colored) and some locked (gray)
   - Console should show: "Rendered X badges, Y unlocked"

   ### Test Heatmap
   - Go to Dashboard
   - Scroll down to find the "Study Heatmap" section
   - You should see a 365-day calendar grid
   - If you have study data, cells will be colored

   ### Test Exam Countdown
   - Click on "Exams" in navigation
   - Click "Add Exam" button
   - Fill in exam details and save
   - You should see a countdown timer

   ### Test Speech Notes
   - Click on "Voice Notes" in navigation
   - Click "Start Recording" button
   - Allow microphone access if prompted
   - Speak something
   - Click "Stop Recording"
   - Your note should appear in the list

5. **Use the Debug Button**
   - Look for the purple bug icon button in the bottom-right corner
   - Click it
   - Check the console for a detailed debug table
   - This will show if all systems are loaded correctly

## Expected Behavior

### XP System
- ✅ XP bar visible on dashboard
- ✅ Clicking test button awards XP
- ✅ Coins increase with XP
- ✅ Level up notification appears when reaching new level

### Badges
- ✅ Badge grid displays on Badges page
- ✅ At least 13 badge cards visible
- ✅ Locked badges appear gray
- ✅ Unlocked badges appear with gradient background

### Study Heatmap
- ✅ Calendar grid visible on Dashboard
- ✅ Shows 365 days
- ✅ Current day highlighted
- ✅ Study sessions show as colored cells

### Exam Countdown
- ✅ Can add new exams
- ✅ Exams appear in list
- ✅ Countdown timers update every second
- ✅ Urgent exams highlighted in red

### Speech Notes
- ✅ Recording button works
- ✅ Microphone access requested
- ✅ Speech is transcribed
- ✅ Notes can be saved and displayed

## Common Issues & Solutions

### Issue: "XP bar not showing"
**Solution:** 
- Refresh the page
- Check if you're on the Dashboard section
- Open console and look for "Gamification initialized"

### Issue: "Badges page is empty"
**Solution:**
- Make sure you clicked on "Badges" in the navigation
- Check console for "Badges container not found"
- Try clicking the debug button to verify badges-grid element exists

### Issue: "Heatmap not rendering"
**Solution:**
- Scroll down on the Dashboard
- Check console for "Heatmap rendered"
- The heatmap section should be below the XP bar

### Issue: "Features not loading"
**Solution:**
1. Clear browser cache and localStorage:
   ```javascript
   // Run in console:
   localStorage.clear();
   location.reload();
   ```
2. Make sure all JavaScript files are loaded (check Network tab)
3. Look for any red errors in console

### Issue: "Speech recognition not working"
**Solution:**
- Use Chrome, Edge, or Safari (Firefox not supported)
- Allow microphone permissions
- Must use HTTPS or localhost
- Check console for "Speech recognition not supported"

## Debug Commands

Run these in the browser console:

```javascript
// Check if systems are loaded
console.log('App:', window.app);
console.log('Gamification:', window.gamification);
console.log('Exam Countdown:', window.examCountdown);
console.log('Speech Notes:', window.speechNotes);

// Check user data
console.log('User Data:', window.app.userData);

// Award test XP
window.gamification.awardXP(100, 'Console Test');

// Check badges
console.log('Badges:', window.app.userData.badges);
window.gamification.renderBadges();

// Add test exam
window.examCountdown.addExam({ subject: 'Test', date: '2024-12-31' });

// View heatmap data
console.log('Heatmap Data:', window.app.userData.heatmapData);
```

## Contact

If you encounter issues not covered here:
1. Check the browser console for error messages
2. Click the debug button and share the console output
3. Take a screenshot of any errors

---

**Last Updated:** 2024
**Version:** 1.0
