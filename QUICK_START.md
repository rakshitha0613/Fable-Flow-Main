# 🚀 Quick Start Guide - AI Focus Tracker

## Step 1: Open the Application

Open [index.html](index.html) in a web browser (Google Chrome recommended for best performance).

## Step 2: Navigate to Focus Tracker

1. Log in to the platform (or skip if already logged in)
2. Click on **"Focus Tracker"** in the navigation menu
3. You'll see the camera interface with controls

## Step 3: Start Tracking

1. Click the **"Start Tracking"** button
2. Allow camera access when prompted
3. Wait 2-3 seconds for AI models to initialize
4. Position yourself so your face is visible in the camera feed

## Step 4: Understand the Metrics

### Focus Score Display
- **Green (80-100%)**: Excellent focus, keep it up! 
- **Orange (50-79%)**: Moderate focus, stay engaged
- **Red (0-49%)**: Low focus, refocus on the task

### Debug Panel Information
The debug panel shows detailed metrics:

| Metric | What It Means | Good Range |
|--------|---------------|------------|
| **Avg EAR** | Eye Aspect Ratio - eye openness | 0.25-0.35 |
| **Eye State** | Current alertness level | Normal/Alert |
| **Head Yaw** | Left-right head rotation | -0.15 to 0.15 |
| **Head Pitch** | Up-down head angle | -0.15 to 0.15 |
| **Gaze X** | Where you're looking | -0.2 to 0.2 |
| **Blink Rate** | Blinks per minute | 15-20/min |

## Step 5: Maintain Good Focus

### Tips for 80-100% Focus:
✅ Sit at eye level with the camera (50-70cm away)
✅ Keep your face centered in the frame
✅ Look directly at the screen
✅ Maintain natural eye openness
✅ Minimize head movements

### What Reduces Focus:
❌ Looking away from the screen
❌ Eyes partially or fully closed
❌ Head turned to the side
❌ Moving around excessively
❌ Too many or too few blinks

## Step 6: Monitor Your Session

The tracker displays:
- **Session Time**: How long you've been tracking
- **Current Focus**: Real-time focus percentage
- **Average Focus**: Your session average

## Testing the System (Optional)

To verify accuracy, open [test-focus-tracker.html](test-focus-tracker.html):

1. Click **"Start Testing"**
2. Select a test scenario (e.g., "Fully Focused")
3. Perform the action (look at screen with open eyes)
4. Verify the focus score matches expectations
5. Try other scenarios to test different states

### Expected Results:
- **Fully Focused**: 80-100%
- **Drowsy**: 20-50%
- **Looking Away**: 10-40%
- **Eyes Closed**: 0%

## Calibration (Optional)

For personalized accuracy:

1. Open [test-focus-tracker.html](test-focus-tracker.html)
2. Click **"Calibrate"**
3. Sit naturally looking at the screen for 30 seconds
4. The system will calculate optimal thresholds for you
5. Note the suggested config values
6. Update [js/focus-config.js](js/focus-config.js) with those values

## Configuration (Advanced)

To adjust AI parameters:

1. Open [js/focus-config.js](js/focus-config.js)
2. Modify values in the `FocusConfig` object
3. Save the file
4. Reload the page

**Common adjustments:**
```javascript
// Make detection more sensitive
ear: {
    normal: 0.28  // Lower = easier to achieve "normal" state
}

// Increase head movement tolerance
headPose: {
    yawTolerance: 0.20  // Higher = more forgiveness for looking away
}

// Change detection frequency
detection: {
    interval: 200  // Higher = less frequent checks (better performance)
}
```

## Troubleshooting

### "Camera access denied"
- Check browser permissions (click lock icon in address bar)
- Ensure no other app is using the camera
- Try refreshing the page

### "Low focus score even when focused"
- Check lighting - ensure face is well-lit
- Position camera at eye level
- Run calibration to personalize thresholds
- Adjust `ear.normal` threshold in config

### "Models not loading"
- Check internet connection (needed for initial load)
- Clear browser cache
- Ensure using modern browser (Chrome 90+)

### "Laggy/slow performance"
- Close other tabs
- Increase `detection.interval` in config
- Disable `debug.showLandmarks` 
- Enable hardware acceleration in browser

## Privacy & Security

🔒 **Your privacy is protected:**
- All AI processing happens locally in your browser
- Video feed is never recorded or saved
- No data is sent to any server
- Camera can be disabled anytime

## Browser Requirements

**Recommended:**
- Google Chrome 90+
- Microsoft Edge 90+

**Supported:**
- Firefox 88+
- Safari 14+ (limited)
- Opera 76+

**System Requirements:**
- Webcam (720p or higher)
- 4GB RAM minimum
- Modern CPU (2016 or newer)

## Need Help?

1. Check [AI_FOCUS_TRACKER_README.md](AI_FOCUS_TRACKER_README.md) for detailed documentation
2. Review [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) for technical details
3. Examine debug panel for real-time diagnostics
4. Run test scenarios to identify issues

## Tips for Best Results

### Lighting
- Face the light source (window, lamp)
- Avoid backlighting
- Use consistent lighting

### Positioning
- Camera at eye level
- 50-70cm distance
- Face centered in frame
- Neutral background

### Usage
- Take breaks every 25-30 minutes
- Stay hydrated
- Adjust screen brightness
- Maintain good posture

---

**Enjoy your enhanced focus tracking experience!** 🎯

The AI model will learn from your behavior patterns over time and provide increasingly accurate focus measurements.
