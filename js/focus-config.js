// Focus Tracker AI Configuration
// Adjust these parameters to fine-tune the focus detection accuracy

const FocusConfig = {
    // Model Selection Priority
    modelPriority: ['faceMesh', 'blazeFace', 'faceapi', 'fallback'],
    
    // Detection Settings
    detection: {
        interval: 100,              // Detection interval in ms (10 FPS)
        frameBuffer: 3,             // Number of frames to buffer for stability
        minConfidence: 0.5,         // Minimum confidence for face detection (0-1)
        maxFaces: 1,                // Maximum number of faces to track
        refineLandmarks: true       // Use refined landmarks (more accurate but slower)
    },
    
    // Eye Aspect Ratio (EAR) Thresholds
    ear: {
        closed: 0.15,               // Eyes completely closed
        veryDrowsy: 0.20,           // Very drowsy/tired
        drowsy: 0.25,               // Drowsy
        normal: 0.30,               // Normal eye openness
        alert: 0.35,                // Highly alert
        blinkDuration: 500,         // Max blink duration in ms
        closedFrameThreshold: 3     // Frames before considering eyes truly closed
    },
    
    // Focus Score Mapping (EAR ranges to focus percentages)
    focusMapping: {
        closed: { min: 0, max: 0 },              // < 0.15 EAR
        veryDrowsy: { min: 0, max: 20 },         // 0.15 - 0.20 EAR
        drowsy: { min: 20, max: 50 },            // 0.20 - 0.25 EAR
        partial: { min: 50, max: 80 },           // 0.25 - 0.30 EAR
        good: { min: 80, max: 95 },              // 0.30 - 0.35 EAR
        excellent: { min: 95, max: 100 }         // > 0.35 EAR
    },
    
    // Head Pose Thresholds (in radians/normalized units)
    headPose: {
        yawTolerance: 0.15,         // Acceptable left-right head rotation
        yawMaxTolerance: 0.3,       // Maximum tolerable rotation before major penalty
        pitchTolerance: 0.15,       // Acceptable up-down head rotation
        pitchMaxTolerance: 0.25,    // Maximum tolerable pitch
        slightPenalty: 15,          // Focus penalty for slight looking away (%)
        majorPenalty: 40,           // Focus penalty for looking significantly away (%)
        lookingAwayGrace: 5,        // Frames of grace period before applying penalty
        lookingAwayMax: 20          // Maximum looking away counter
    },
    
    // Gaze Direction Thresholds
    gaze: {
        centerTolerance: 0.2,       // Acceptable gaze deviation from center
        maxDeviation: 0.4,          // Maximum gaze deviation before major penalty
        slightPenalty: 10,          // Penalty for slight gaze deviation (%)
        majorPenalty: 20            // Penalty for major gaze deviation (%)
    },
    
    // Blink Rate Analysis
    blinkRate: {
        normalMin: 15,              // Normal minimum blinks per minute
        normalMax: 20,              // Normal maximum blinks per minute
        lowThreshold: 5,            // Too few blinks (eye strain)
        highThreshold: 30,          // Too many blinks (fatigue)
        lowPenalty: 5,              // Penalty for low blink rate (%)
        highPenalty: 15,            // Penalty for high blink rate (%)
        analysisDelay: 30000        // Start analyzing after 30 seconds
    },
    
    // Fidgeting Detection
    fidgeting: {
        windowSize: 5,              // Number of frames to analyze
        varianceThreshold: 0.1,     // Movement variance threshold
        penalty: 10                 // Focus penalty for fidgeting (%)
    },
    
    // Facial Expression Penalties
    expressions: {
        surprised: { threshold: 0.6, penalty: 25 },
        fearful: { threshold: 0.5, penalty: 30 },
        disgusted: { threshold: 0.5, penalty: 20 },
        angry: { threshold: 0.6, penalty: 25 },
        sad: { threshold: 0.7, penalty: 15 }
    },
    
    // Face Lost Detection
    faceLost: {
        timeout: 2000,              // Time before showing "face not detected" (ms)
        consecutiveFrames: 3,       // Consecutive frames without face before penalty
        gracePeriod: 1000           // Grace period when face temporarily lost (ms)
    },
    
    // Session Settings
    session: {
        historySize: 100,           // Number of focus samples to keep in history
        updateInterval: 1000,       // UI update interval (ms)
        minSessionDuration: 60000,  // Minimum session time to save (ms)
        autosaveInterval: 300000    // Auto-save session every 5 minutes (ms)
    },
    
    // Performance Settings
    performance: {
        enableGPU: true,            // Use GPU acceleration if available
        maxFPS: 30,                 // Maximum detection FPS (battery saving)
        lowPowerMode: false,        // Reduce detection frequency on battery
        adaptiveQuality: true,      // Adjust quality based on performance
        backgroundDetection: true   // Continue detection when tab is visible but not focused
    },
    
    // Debug Settings
    debug: {
        enabled: true,              // Show debug panel
        showLandmarks: true,        // Draw facial landmarks on canvas
        showBoundingBox: true,      // Draw face bounding box
        logMetrics: false,          // Log metrics to console
        showFPS: false,             // Display FPS counter
        verboseLogging: false       // Enable verbose console logging
    },
    
    // UI Settings
    ui: {
        focusColors: {
            high: 'rgba(16, 185, 129, 0.9)',      // >= 80% focus
            medium: 'rgba(245, 158, 11, 0.9)',    // 50-79% focus
            low: 'rgba(239, 68, 68, 0.9)'         // < 50% focus
        },
        showNotifications: true,    // Show focus notifications
        notificationThreshold: 30,  // Show warning when focus < threshold
        hapticFeedback: false,      // Vibrate on low focus (mobile only)
        soundAlerts: false          // Play sound on low focus
    },
    
    // Calibration Settings (Optional)
    calibration: {
        enabled: false,             // Enable user-specific calibration
        duration: 30000,            // Calibration duration (30 seconds)
        samples: 100,               // Number of samples to collect
        autoAdjust: true            // Auto-adjust thresholds based on user
    },
    
    // Advanced Features
    advanced: {
        timeOfDayAdjustment: false, // Adjust thresholds based on time of day
        fatigueDetection: true,     // Enable progressive fatigue detection
        contextAwareness: false,    // Adjust based on study material (future)
        multipleMonitors: false,    // Support multiple monitor setups (future)
        postureDetection: false     // Enable posture monitoring (future)
    },
    
    // Data Privacy
    privacy: {
        localOnly: true,            // All processing happens locally
        noRecording: true,          // Never record video
        noUpload: true,             // Never upload data
        clearOnExit: true           // Clear all data when closing
    }
};

// Export for use in focus-tracker.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FocusConfig;
}

// Make available globally
window.FocusConfig = FocusConfig;

// Configuration validation
function validateConfig(config) {
    const errors = [];
    
    // Validate EAR thresholds are in ascending order
    if (config.ear.closed >= config.ear.veryDrowsy ||
        config.ear.veryDrowsy >= config.ear.drowsy ||
        config.ear.drowsy >= config.ear.normal ||
        config.ear.normal >= config.ear.alert) {
        errors.push('EAR thresholds must be in ascending order');
    }
    
    // Validate thresholds are in valid range
    Object.values(config.ear).forEach((val, key) => {
        if (typeof val === 'number' && (val < 0 || val > 1)) {
            errors.push(`EAR value ${key} must be between 0 and 1`);
        }
    });
    
    // Validate detection interval
    if (config.detection.interval < 50 || config.detection.interval > 5000) {
        errors.push('Detection interval must be between 50ms and 5000ms');
    }
    
    if (errors.length > 0) {
        console.error('Configuration validation errors:', errors);
        return false;
    }
    
    return true;
}

// Validate on load
if (validateConfig(FocusConfig)) {
    console.log('✓ Focus Tracker configuration loaded and validated');
} else {
    console.warn('⚠ Focus Tracker configuration has errors, using defaults');
}

// Allow runtime configuration updates
window.updateFocusConfig = function(updates) {
    Object.assign(FocusConfig, updates);
    if (validateConfig(FocusConfig)) {
        console.log('✓ Configuration updated successfully');
        // Notify focus tracker if it exists
        if (window.focusTracker) {
            window.focusTracker.reloadConfig(FocusConfig);
        }
        return true;
    } else {
        console.error('✗ Configuration update failed validation');
        return false;
    }
};
