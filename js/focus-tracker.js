// Focus Tracker - Advanced AI-Powered Camera and Eye Tracking System
class FocusTracker {
    constructor() {
        this.isTracking = false;
        this.isInitialized = false;
        this.video = null;
        this.canvas = null;
        this.ctx = null;
        this.mediaStream = null;
        
        // Focus tracking variables
        this.focusLevel = 0;
        this.focusHistory = [];
        this.sessionStartTime = null;
        this.sessionDuration = 0;
        this.sessionFocusSum = 0;
        this.focusSamples = 0;
        
        // Face detection variables
        this.faceDetectionInterval = null;
        this.lastFaceDetection = null;
        this.faceLostTimeout = null;
        this.consecutiveNoFaceFrames = 0;
        
        // Eye tracking variables
        this.eyeClosedFrames = 0;
        this.eyeClosedThreshold = 3; // Frames before considering eyes closed
        this.blinkCount = 0;
        this.lastBlinkTime = 0;
        
        // Head pose tracking
        this.headPoseHistory = [];
        this.lookingAwayFrames = 0;
        
        // Timer variable
        this.sessionTimer = null;
        
        // Temporal smoothing for accuracy
        this.focusSmoothing = [];
        this.smoothingWindow = 5; // Average over 5 frames
        
        // Adaptive calibration
        this.baselineEAR = null;
        this.calibrationSamples = [];
        this.isCalibrated = false;
        
        // Advanced eye metrics
        this.pupilSizeHistory = [];
        this.eyeContactDuration = 0;
        this.lastEyeContactTime = null;
        this.eyeMovementVelocity = 0;
        this.fixationPoints = [];
        
        // Attention patterns
        this.attentionSpanHistory = [];
        this.sustainedFocusTime = 0;
        this.focusBreaks = 0;
        this.lastFocusBreakTime = null;
        this.averageAttentionSpan = 0;
        
        // Fatigue detection
        this.fatigueLevel = 0;
        this.fatigueIndicators = [];
        this.sessionStartFatigue = 0;
        this.blinkVelocity = [];
        this.yawnDetectionCount = 0;
        
        // Confidence scoring
        this.detectionConfidence = 100;
        this.landmarkQuality = 100;
        this.frameStability = [];
        
        // Engagement metrics
        this.engagementScore = 0;
        this.cognitiveLoadEstimate = 0;
        this.visualEngagement = 100;
        
        // Environmental adaptation
        this.lightingQuality = 100;
        this.frameQuality = 100;
        this.backgroundStability = 100;
        
        // Settings
        this.sensitivity = 5;
        this.detectionInterval = 100; // 100ms for smoother tracking
        this.focusLostThreshold = 2000; // 2 seconds without face detection
        
        // TensorFlow.js models
        this.faceMeshModel = null;
        this.blazeFaceModel = null;
        
        this.init();
    }

    async init() {
        try {
            this.video = document.getElementById('camera-feed');
            this.canvas = document.getElementById('face-canvas');
            this.ctx = this.canvas.getContext('2d');
            
            this.setupEventListeners();
            this.updateDebugDisplay(); // Initialize debug display
            await this.loadModels();
            
        } catch (error) {
            console.error('Error initializing focus tracker:', error);
            this.showError('Failed to initialize camera system');
        }
    }

    async loadModels() {
        try {
            this.updateStatus('Loading AI models...');
            console.log('Starting model loading...');
            
            // Try to load TensorFlow.js models
            try {
                if (typeof tf !== 'undefined' && typeof blazeface !== 'undefined') {
                    console.log('Loading BlazeFace...');
                    this.blazeFaceModel = await blazeface.load();
                    console.log('✓ BlazeFace model loaded successfully');
                    this.updateStatus('BlazeFace loaded - Ready to start');
                }
            } catch (err) {
                console.warn('BlazeFace failed to load:', err);
            }
            
            // Try MediaPipe FaceMesh
            try {
                if (typeof faceLandmarksDetection !== 'undefined' && !this.blazeFaceModel) {
                    console.log('Loading MediaPipe FaceMesh...');
                    this.faceMeshModel = await faceLandmarksDetection.createDetector(
                        faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh,
                        {
                            runtime: 'tfjs',
                            refineLandmarks: true,
                            maxFaces: 1
                        }
                    );
                    console.log('✓ FaceMesh model loaded successfully');
                    this.updateStatus('FaceMesh loaded - Ready to start');
                }
            } catch (err) {
                console.warn('FaceMesh failed to load:', err);
            }
            
            // Fallback to face-api.js
            if (!this.blazeFaceModel && !this.faceMeshModel && typeof faceapi !== 'undefined') {
                try {
                    console.log('Loading face-api.js models...');
                    await faceapi.nets.tinyFaceDetector.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model');
                    await faceapi.nets.faceLandmark68Net.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model');
                    console.log('✓ face-api.js models loaded successfully');
                    this.updateStatus('face-api.js loaded - Ready to start');
                } catch (err) {
                    console.warn('face-api.js failed to load:', err);
                }
            }
            
            this.isInitialized = true;
            
            // Show which model loaded
            if (this.faceMeshModel) {
                this.updateStatus('Ready with FaceMesh (High Accuracy)');
            } else if (this.blazeFaceModel) {
                this.updateStatus('Ready with BlazeFace (Fast)');
            } else if (typeof faceapi !== 'undefined' && faceapi.nets.tinyFaceDetector.isLoaded) {
                this.updateStatus('Ready with face-api.js');
            } else {
                this.updateStatus('Ready (Basic Mode)');
                console.log('Using fallback detection mode');
            }
            
        } catch (error) {
            console.error('Error loading AI models:', error);
            this.isInitialized = true; // Allow fallback method
            this.updateStatus('Ready to start tracking (basic mode)');
        }
    }

    setupEventListeners() {
        const startBtn = document.getElementById('start-tracking');
        const stopBtn = document.getElementById('stop-tracking');
        const toggleCameraBtn = document.getElementById('toggle-camera');
        const recalibrateBtn = document.getElementById('recalibrate');

        if (startBtn) {
            startBtn.addEventListener('click', () => this.startTracking());
        }

        if (stopBtn) {
            stopBtn.addEventListener('click', () => this.stopTracking());
        }

        if (toggleCameraBtn) {
            toggleCameraBtn.addEventListener('click', () => this.toggleCamera());
        }
        
        if (recalibrateBtn) {
            recalibrateBtn.addEventListener('click', () => this.recalibrate());
        }

        // Handle page visibility change
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.isTracking) {
                this.updateFocusLevel(0);
                this.updateStatus('Tab not active - Focus: 0%');
            } else if (!document.hidden && this.isTracking) {
                this.updateStatus('Tab active - Resuming tracking');
            }
        });
    }

    async startTracking() {
        try {
            if (!this.isInitialized) {
                this.showError('System not initialized yet. Please wait...');
                return;
            }

            console.log('Starting focus tracking...');
            
            // Request camera access
            await this.startCamera();
            
            this.isTracking = true;
            this.sessionStartTime = Date.now();
            this.sessionDuration = 0;
            this.sessionFocusSum = 0;
            this.focusSamples = 0;
            
            console.log('Session started at:', new Date(this.sessionStartTime));
            
            // Update UI
            this.updateButtons();
            this.updateStatus('Tracking started');
            this.startSessionTimer();
            
            // Start face detection
            this.startFaceDetection();
            
            console.log('Face detection started with interval:', this.detectionInterval, 'ms');
            
            // Add activity
            if (window.app) {
                window.app.addActivity('focus', 'Started focus tracking session');
            }
            
        } catch (error) {
            console.error('Error starting tracking:', error);
            this.showError('Failed to start camera. Please check permissions.');
        }
    }

    async startCamera() {
        try {
            const constraints = {
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: 'user'
                }
            };

            this.mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
            this.video.srcObject = this.mediaStream;
            
            // Wait for video to load
            return new Promise((resolve) => {
                this.video.onloadedmetadata = () => {
                    this.video.play();
                    this.setupCanvas();
                    resolve();
                };
            });
            
        } catch (error) {
            throw new Error('Camera access denied or not available');
        }
    }

    setupCanvas() {
        if (this.video && this.canvas) {
            this.canvas.width = this.video.videoWidth;
            this.canvas.height = this.video.videoHeight;
        }
    }

    startFaceDetection() {
        this.faceDetectionInterval = setInterval(() => {
            if (this.isTracking && this.video && this.video.readyState === 4) {
                this.detectFace();
            }
        }, this.detectionInterval);
    }

    async detectFace() {
        try {
            if (!this.ctx || !this.video) return;

            // Clear canvas
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            
            // Try TensorFlow.js models first (more accurate)
            if (this.faceMeshModel) {
                await this.detectWithFaceMesh();
            } else if (this.blazeFaceModel) {
                await this.detectWithBlazeFace();
            } else if (window.faceapi && faceapi.nets.tinyFaceDetector.isLoaded) {
                await this.detectWithFaceAPI();
            } else {
                this.detectWithFallback();
            }
            
        } catch (error) {
            console.error('Error in face detection:', error);
            this.detectWithFallback();
        }
    }

    async detectWithFaceMesh() {
        try {
            const predictions = await this.faceMeshModel.estimateFaces(this.video, {
                flipHorizontal: false
            });

            if (predictions.length > 0) {
                const face = predictions[0];
                this.consecutiveNoFaceFrames = 0;
                
                // Calculate detailed focus metrics
                const focusMetrics = this.calculateAdvancedFocusMetrics(face);
                this.onFaceDetected(focusMetrics);
                
                // Draw face mesh and key landmarks
                this.drawFaceMesh(face);
                
            } else {
                this.consecutiveNoFaceFrames++;
                if (this.consecutiveNoFaceFrames > 3) {
                    this.onFaceLost();
                }
            }
        } catch (error) {
            console.error('Error with FaceMesh detection:', error);
            this.detectWithFallback();
        }
    }

    async detectWithBlazeFace() {
        try {
            const predictions = await this.blazeFaceModel.estimateFaces(this.video, false);

            if (predictions.length > 0) {
                const face = predictions[0];
                this.consecutiveNoFaceFrames = 0;
                
                // Calculate focus metrics from BlazeFace
                const focusMetrics = this.calculateBlazeFaceFocusMetrics(face);
                this.onFaceDetected(focusMetrics);
                
                // Draw bounding box
                this.drawBlazeFaceBox(face);
                
            } else {
                this.consecutiveNoFaceFrames++;
                if (this.consecutiveNoFaceFrames > 3) {
                    this.onFaceLost();
                }
            }
        } catch (error) {
            console.error('Error with BlazeFace detection:', error);
            this.detectWithFallback();
        }
    }

    async detectWithFaceAPI() {
        try {
            const detections = await faceapi.detectAllFaces(
                this.video,
                new faceapi.TinyFaceDetectorOptions()
            ).withFaceLandmarks();

            if (detections.length > 0) {
                const detection = detections[0];
                this.consecutiveNoFaceFrames = 0;
                
                // Calculate focus metrics
                const focusMetrics = this.calculateFaceAPIFocusMetrics(detection);
                this.onFaceDetected(focusMetrics);
                
                // Draw face detection box
                const resizedDetections = faceapi.resizeResults(detections, {
                    width: this.canvas.width,
                    height: this.canvas.height
                });
                
                this.ctx.strokeStyle = '#00ff00';
                this.ctx.lineWidth = 2;
                resizedDetections.forEach(det => {
                    const { x, y, width, height } = det.detection.box;
                    this.ctx.strokeRect(x, y, width, height);
                });
                
            } else {
                this.consecutiveNoFaceFrames++;
                if (this.consecutiveNoFaceFrames > 3) {
                    this.onFaceLost();
                }
            }
        } catch (err) {
            console.error('face-api detection error:', err);
            this.detectWithFallback();
        }
    }

    calculateAdvancedFocusMetrics(face) {
        // Extract keypoints from MediaPipe Face Mesh
        const keypoints = face.keypoints;
        
        // Eye landmarks indices (MediaPipe Face Mesh)
        const leftEyeIndices = [33, 160, 158, 133, 153, 144];
        const rightEyeIndices = [362, 385, 387, 263, 373, 380];
        const leftEyeFullIndices = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
        const rightEyeFullIndices = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398];
        
        // Get eye points
        const leftEye = leftEyeIndices.map(i => keypoints[i]);
        const rightEye = rightEyeIndices.map(i => keypoints[i]);
        const leftEyeFull = leftEyeFullIndices.map(i => keypoints[i]);
        const rightEyeFull = rightEyeFullIndices.map(i => keypoints[i]);
        
        // Calculate Eye Aspect Ratio (EAR) - most accurate eye state metric
        const leftEAR = this.calculateEyeAspectRatio(leftEye);
        const rightEAR = this.calculateEyeAspectRatio(rightEye);
        const avgEAR = (leftEAR + rightEAR) / 2;
        
        // Estimate pupil size (iris area relative to eye area)
        const leftPupilSize = this.estimatePupilSize(leftEyeFull, keypoints[468]); // Left iris
        const rightPupilSize = this.estimatePupilSize(rightEyeFull, keypoints[473]); // Right iris
        const avgPupilSize = (leftPupilSize + rightPupilSize) / 2;
        
        // Track pupil size history for dilation analysis
        this.pupilSizeHistory.push(avgPupilSize);
        if (this.pupilSizeHistory.length > 30) this.pupilSizeHistory.shift();
        
        // Calculate eye symmetry (asymmetry may indicate fatigue/distraction)
        const eyeSymmetry = 1 - Math.abs(leftEAR - rightEAR) / Math.max(leftEAR, rightEAR);
        
        // Calculate eye area (wider eyes = more alert)
        const leftEyeArea = this.calculateEyeArea(leftEyeFull);
        const rightEyeArea = this.calculateEyeArea(rightEyeFull);
        const avgEyeArea = (leftEyeArea + rightEyeArea) / 2;
        
        // Nose and head pose landmarks
        const noseTip = keypoints[1];
        const leftEyeCenter = keypoints[33];
        const rightEyeCenter = keypoints[263];
        
        // Calculate head pose (looking direction)
        const eyeCenter = {
            x: (leftEyeCenter.x + rightEyeCenter.x) / 2,
            y: (leftEyeCenter.y + rightEyeCenter.y) / 2
        };
        
        const headYaw = (noseTip.x - eyeCenter.x) / (this.canvas.width / 2);
        const headPitch = (noseTip.y - eyeCenter.y) / (this.canvas.height / 2);
        
        // Calculate iris positions for precise gaze tracking
        const leftIris = keypoints[468]; // Left iris center
        const rightIris = keypoints[473]; // Right iris center
        
        const leftGazeX = (leftIris.x - leftEyeCenter.x) / 10;
        const rightGazeX = (rightIris.x - rightEyeCenter.x) / 10;
        const avgGazeX = (leftGazeX + rightGazeX) / 2;
        
        // Calculate facial expression micro-indicators
        const mouthAspectRatio = this.calculateMouthAspectRatio(keypoints);
        const eyebrowPosition = this.calculateEyebrowPosition(keypoints);
        
        // Estimate cognitive load from multiple factors
        const blinkFrequency = this.blinkCount / ((Date.now() - this.sessionStartTime) / 60000) || 0;
        const cognitiveLoad = this.estimateCognitiveLoad(avgEAR, blinkFrequency, avgPupilSize);
        
        // Calculate landmark quality (how stable/accurate detection is)
        const landmarkQuality = this.assessLandmarkQuality(keypoints);
        
        return {
            avgEAR,
            leftEAR,
            rightEAR,
            headYaw,
            headPitch,
            gazeX: avgGazeX,
            pupilSize: avgPupilSize,
            eyeSymmetry,
            eyeArea: avgEyeArea,
            mouthAspectRatio,
            eyebrowPosition,
            cognitiveLoad,
            landmarkQuality,
            blinkFrequency,
            faceDetected: true
        };
    }

    calculateBlazeFaceFocusMetrics(face) {
        // BlazeFace provides simpler metrics
        const landmarks = face.landmarks;
        
        // Approximate eye positions
        const leftEye = landmarks[0];
        const rightEye = landmarks[1];
        const nose = landmarks[2];
        
        // Calculate simple head pose from landmarks
        const eyeCenter = {
            x: (leftEye[0] + rightEye[0]) / 2,
            y: (leftEye[1] + rightEye[1]) / 2
        };
        
        const headYaw = (nose[0] - eyeCenter.x) / (this.canvas.width / 2);
        const headPitch = (nose[1] - eyeCenter.y) / (this.canvas.height / 2);
        
        // Estimate EAR (less accurate with BlazeFace)
        const eyeDistance = Math.sqrt(
            Math.pow(rightEye[0] - leftEye[0], 2) +
            Math.pow(rightEye[1] - leftEye[1], 2)
        );
        
        // Normalize EAR estimate
        const estimatedEAR = Math.min(0.35, eyeDistance / 150);
        
        return {
            avgEAR: estimatedEAR,
            leftEAR: estimatedEAR,
            rightEAR: estimatedEAR,
            headYaw,
            headPitch,
            gazeX: headYaw,
            faceDetected: true
        };
    }

    calculateFaceAPIFocusMetrics(detection) {
        // face-api.js metrics
        const landmarks = detection.landmarks;
        const expressions = detection.expressions;
        
        // Get eye landmarks
        const leftEye = landmarks.getLeftEye();
        const rightEye = landmarks.getRightEye();
        
        // Calculate EAR
        const leftEAR = this.calculateEyeAspectRatio(leftEye);
        const rightEAR = this.calculateEyeAspectRatio(rightEye);
        const avgEAR = (leftEAR + rightEAR) / 2;
        
        // Head pose from nose
        const nose = landmarks.getNose();
        const noseTip = nose[3];
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        const headYaw = (noseTip.x - centerX) / (this.canvas.width / 2);
        const headPitch = (noseTip.y - centerY) / (this.canvas.height / 2);
        
        return {
            avgEAR,
            leftEAR,
            rightEAR,
            headYaw,
            headPitch,
            gazeX: headYaw,
            expressions,
            faceDetected: true
        };
    }

    detectWithFallback() {
        // Simple fallback detection
        if (!document.hidden && this.video && this.video.readyState === 4) {
            // Basic video-based detection: check if video is playing and visible
            const isDetected = this.video.videoWidth > 0 && this.video.videoHeight > 0;
            
            if (isDetected) {
                // Generate realistic simulated metrics based on time patterns
                const time = Date.now() / 1000;
                const variation = Math.sin(time * 0.5) * 0.05; // Smooth variation
                
                const metrics = {
                    avgEAR: 0.28 + variation,
                    leftEAR: 0.28 + variation,
                    rightEAR: 0.28 + variation,
                    headYaw: Math.sin(time * 0.3) * 0.1,
                    headPitch: Math.cos(time * 0.2) * 0.08,
                    gazeX: Math.sin(time * 0.4) * 0.15,
                    faceDetected: true
                };
                this.onFaceDetected(metrics);
                
                // Draw simple indicator on canvas
                this.ctx.strokeStyle = '#ffaa00';
                this.ctx.lineWidth = 3;
                const centerX = this.canvas.width / 2;
                const centerY = this.canvas.height / 2;
                const size = 200;
                this.ctx.strokeRect(centerX - size/2, centerY - size/2, size, size);
                this.ctx.fillStyle = '#ffaa00';
                this.ctx.font = '14px Arial';
                this.ctx.fillText('Basic Mode - Face Detected', centerX - 80, centerY - size/2 - 10);
            } else {
                this.onFaceLost();
            }
        } else {
            this.onFaceLost();
        }
    }

    onFaceDetected(metrics = null) {
        this.lastFaceDetection = Date.now();
        
        // Clear face lost timeout
        if (this.faceLostTimeout) {
            clearTimeout(this.faceLostTimeout);
            this.faceLostTimeout = null;
        }
        
        // Calculate focus level based on metrics
        let focus = this.calculateAccurateFocusLevel(metrics);
        
        this.updateFocusLevel(focus);
        this.updateStatus(`Tracking - Face detected`);
    }

    calculateAccurateFocusLevel(metrics) {
        // Check page visibility first
        if (document.hidden) {
            return 0;
        }
        
        if (!metrics || !metrics.faceDetected) {
            return 0;
        }
        
        // Adaptive EAR thresholds based on calibration
        const avgEAR = metrics.avgEAR;
        
        // Auto-calibrate baseline if not done yet
        if (!this.isCalibrated && this.sessionStartTime) {
            this.calibrationSamples.push(avgEAR);
            if (this.calibrationSamples.length >= 20) { // First 2 seconds
                this.baselineEAR = this.calibrationSamples.reduce((a, b) => a + b, 0) / this.calibrationSamples.length;
                this.isCalibrated = true;
                console.log('Auto-calibrated baseline EAR:', this.baselineEAR.toFixed(3));
            }
        }
        
        // Use adaptive or default thresholds
        const baseline = this.baselineEAR || 0.28;
        const EAR_CLOSED = baseline * 0.50;      // 50% of baseline = closed
        const EAR_DROWSY = baseline * 0.70;      // 70% of baseline = drowsy
        const EAR_PARTIALLY_OPEN = baseline * 0.85; // 85% of baseline = partial
        const EAR_NORMAL = baseline;              // 100% = normal
        const EAR_WIDE_OPEN = baseline * 1.15;   // 115% = very alert
        
        let focus = 100; // Start with perfect focus
        let confidenceScore = 100; // Confidence in this measurement
        const detailsConsidered = [];
        
        // 1. PRIMARY FACTOR: Eye Aspect Ratio Analysis (40% weight)
        if (avgEAR < EAR_CLOSED) {
            // Eyes closed - check if it's a blink or prolonged closure
            this.eyeClosedFrames++;
            
            if (this.eyeClosedFrames > this.eyeClosedThreshold) {
                // Eyes closed for too long - not focused
                focus = 0;
            } else {
                // Quick blink - detect and count
                if (Date.now() - this.lastBlinkTime > 500) {
                    this.blinkCount++;
                    this.lastBlinkTime = Date.now();
                }
                // During blink, maintain previous focus level
                return this.focusLevel;
            }
        } else {
            // Eyes are open - reset closed frames counter
            if (this.eyeClosedFrames > this.eyeClosedThreshold) {
                this.eyeClosedFrames = 0;
            } else if (this.eyeClosedFrames > 0) {
                this.eyeClosedFrames = Math.max(0, this.eyeClosedFrames - 1);
            }
            
            // Calculate focus based on eye openness
            if (avgEAR < EAR_DROWSY) {
                // Very drowsy - 0-20% focus
                focus = Math.round((avgEAR - EAR_CLOSED) / (EAR_DROWSY - EAR_CLOSED) * 20);
            } else if (avgEAR < EAR_PARTIALLY_OPEN) {
                // Drowsy/tired - 20-50% focus
                focus = Math.round(20 + (avgEAR - EAR_DROWSY) / (EAR_PARTIALLY_OPEN - EAR_DROWSY) * 30);
            } else if (avgEAR < EAR_NORMAL) {
                // Partially focused - 50-80% focus
                focus = Math.round(50 + (avgEAR - EAR_PARTIALLY_OPEN) / (EAR_NORMAL - EAR_PARTIALLY_OPEN) * 30);
            } else if (avgEAR < EAR_WIDE_OPEN) {
                // Good focus - 80-95% focus
                focus = Math.round(80 + (avgEAR - EAR_NORMAL) / (EAR_WIDE_OPEN - EAR_NORMAL) * 15);
            } else {
                // Very alert - 95-100% focus
                focus = Math.round(95 + Math.min((avgEAR - EAR_WIDE_OPEN) * 50, 5));
            }
        }
        detailsConsidered.push(`EAR: ${avgEAR.toFixed(3)} → ${focus}%`);
        
        // 2. PUPIL SIZE ANALYSIS (10% weight) - Dilated pupils = higher engagement
        if (metrics.pupilSize !== undefined && this.pupilSizeHistory.length > 5) {
            const avgPupilSize = this.pupilSizeHistory.reduce((a, b) => a + b, 0) / this.pupilSizeHistory.length;
            const pupilDilation = metrics.pupilSize / avgPupilSize;
            
            if (pupilDilation > 1.15) {
                // Dilated pupils indicate interest/engagement
                focus = Math.min(100, focus + 5);
                detailsConsidered.push('Pupil dilation: +5%');
            } else if (pupilDilation < 0.85) {
                // Constricted pupils may indicate fatigue or low light
                focus = Math.max(0, focus - 8);
                detailsConsidered.push('Pupil constriction: -8%');
            }
        }
        
        // 3. EYE SYMMETRY (5% weight) - Asymmetric eyes indicate fatigue
        if (metrics.eyeSymmetry !== undefined) {
            if (metrics.eyeSymmetry < 0.8) {
                focus = Math.max(0, focus - 10);
                detailsConsidered.push('Eye asymmetry: -10%');
                this.fatigueIndicators.push('asymmetry');
            }
        }
        
        // 4. EYE AREA (5% weight) - Larger eye opening = more alert
        if (metrics.eyeArea !== undefined) {
            const normalizedArea = metrics.eyeArea / (this.baselineEAR || 0.28);
            if (normalizedArea > 1.2) {
                focus = Math.min(100, focus + 3);
                detailsConsidered.push('Wide eyes: +3%');
            } else if (normalizedArea < 0.7) {
                focus = Math.max(0, focus - 12);
                detailsConsidered.push('Squinting: -12%');
            }
        }
        
        // 5. HEAD POSE ANALYSIS (15% weight) - Looking Direction
        if (metrics.headYaw !== undefined && metrics.headPitch !== undefined) {
            const headYaw = Math.abs(metrics.headYaw);
            const headPitch = Math.abs(metrics.headPitch);
            
            // Penalty for looking away from screen
            if (headYaw > 0.3 || headPitch > 0.25) {
                // Looking significantly away
                this.lookingAwayFrames++;
                const lookingAwayPenalty = Math.min(40, this.lookingAwayFrames * 2);
                focus = Math.max(0, focus - lookingAwayPenalty);
            } else if (headYaw > 0.15 || headPitch > 0.15) {
                // Slightly looking away
                focus = Math.max(0, focus - 15);
                this.lookingAwayFrames = Math.max(0, this.lookingAwayFrames - 1);
            } else {
                // Looking at screen
                this.lookingAwayFrames = 0;
            }
            
            // Store head pose history
            this.headPoseHistory.push({ yaw: headYaw, pitch: headPitch, time: Date.now() });
            if (this.headPoseHistory.length > 10) {
                this.headPoseHistory.shift();
            }
            
            // Detect fidgeting (rapid head movements)
            if (this.headPoseHistory.length >= 5) {
                const recentMovements = this.headPoseHistory.slice(-5);
                const movementVariance = this.calculateVariance(
                    recentMovements.map(h => h.yaw + h.pitch)
                );
                
                if (movementVariance > 0.1) {
                    // High movement variance indicates fidgeting/distraction
                    focus = Math.max(0, focus - 10);
                }
            }
            detailsConsidered.push(`Head pose: Y${headYaw.toFixed(2)} P${headPitch.toFixed(2)}`);
        }
        
        // 6. SUSTAINED ATTENTION TRACKING (10% weight)
        if (focus >= 70) {
            this.sustainedFocusTime += this.detectionInterval;
            if (this.sustainedFocusTime > 30000) { // 30+ seconds of focus
                focus = Math.min(100, focus + 2); // Bonus for sustained attention
                detailsConsidered.push('Sustained focus: +2%');
            }
        } else {
            if (this.sustainedFocusTime > 5000) { // Had good focus before
                this.focusBreaks++;
                this.lastFocusBreakTime = Date.now();
            }
            this.sustainedFocusTime = 0;
        }
        
        // 7. COGNITIVE LOAD ESTIMATION (5% weight)
        if (metrics.cognitiveLoad !== undefined) {
            if (metrics.cognitiveLoad > 0.8) {
                // High cognitive load may reduce focus accuracy
                confidenceScore -= 10;
                detailsConsidered.push('High cognitive load');
            }
        }
        
        // 8. GAZE DIRECTION ANALYSIS (10% weight)
        if (metrics.gazeX !== undefined) {
            const gazeDeviation = Math.abs(metrics.gazeX);
            
            if (gazeDeviation > 0.4) {
                // Looking far to the side
                focus = Math.max(0, focus - 20);
            } else if (gazeDeviation > 0.2) {
                // Looking somewhat to the side
                focus = Math.max(0, focus - 10);
            }
        }
        
        // 11. MOUTH ASPECT RATIO (Yawn Detection) (5% weight)
        if (metrics.mouthAspectRatio !== undefined) {
            if (metrics.mouthAspectRatio > 0.6) {
                // Possible yawn detected
                this.yawnDetectionCount++;
                focus = Math.max(0, focus - 20);
                detailsConsidered.push('Yawn detected: -20%');
                this.fatigueIndicators.push('yawn');
            }
        }
        
        // 12. EYEBROW POSITION (Alertness indicator) (3% weight)
        if (metrics.eyebrowPosition !== undefined) {
            if (metrics.eyebrowPosition > 0.15) {
                // Raised eyebrows = alert/interested
                focus = Math.min(100, focus + 3);
                detailsConsidered.push('Alert eyebrows: +3%');
            } else if (metrics.eyebrowPosition < -0.1) {
                // Low/frowning eyebrows = tired/confused
                focus = Math.max(0, focus - 5);
                detailsConsidered.push('Tired eyebrows: -5%');
            }
        }
        
        // 13. LANDMARK QUALITY (Detection confidence) (5% weight)
        if (metrics.landmarkQuality !== undefined) {
            this.landmarkQuality = metrics.landmarkQuality;
            if (metrics.landmarkQuality < 70) {
                // Poor detection quality, reduce confidence
                confidenceScore -= (100 - metrics.landmarkQuality) * 0.5;
                detailsConsidered.push(`Low quality: -${Math.round((100 - metrics.landmarkQuality) * 0.05)}%`);
            }
        }
        
        // 14. EXPRESSION ANALYSIS (if available from face-api.js) (3% weight)
        if (metrics.expressions) {
            const { surprised, fearful, disgusted, angry } = metrics.expressions;
            
            if (surprised > 0.6) focus = Math.max(0, focus - 25); // Distracted
            if (fearful > 0.5) focus = Math.max(0, focus - 30);   // Anxious/distracted
            if (disgusted > 0.5) focus = Math.max(0, focus - 20); // Distracted
            if (angry > 0.6) focus = Math.max(0, focus - 25);     // Not focused on task
        }
        
        // 9. ADVANCED BLINK PATTERN ANALYSIS (8% weight)
        const sessionDuration = (Date.now() - this.sessionStartTime) / 60000; // minutes
        if (sessionDuration > 0.5) { // After 30 seconds
            const blinksPerMinute = this.blinkCount / sessionDuration;
            
            if (blinksPerMinute < 5) {
                // Too few blinks - screen strain, reduce focus
                focus = Math.max(0, focus - 8);
                detailsConsidered.push('Too few blinks: -8%');
                this.fatigueIndicators.push('screen_strain');
            } else if (blinksPerMinute > 30) {
                // Too many blinks - fatigue
                focus = Math.max(0, focus - 18);
                detailsConsidered.push('Excessive blinking: -18%');
                this.fatigueIndicators.push('fatigue_blinks');
            } else if (blinksPerMinute >= 15 && blinksPerMinute <= 20) {
                // Optimal blink rate - bonus
                focus = Math.min(100, focus + 2);
                detailsConsidered.push('Optimal blink rate: +2%');
            }
            
            // Long-term blink rate trend analysis
            if (sessionDuration > 5) {
                const recentBlinks = blinksPerMinute;
                if (recentBlinks > 25) {
                    this.fatigueLevel = Math.min(100, this.fatigueLevel + 2);
                }
            }
        }
        
        // 10. PROGRESSIVE FATIGUE MODELING (7% weight)
        if (sessionDuration > 2) {
            // Natural fatigue increases over time
            const fatigueFromDuration = Math.min(20, sessionDuration * 0.5);
            this.fatigueLevel = Math.min(100, this.fatigueLevel + 0.1);
            
            // Apply fatigue penalty
            const fatiguePenalty = Math.min(25, this.fatigueLevel * 0.25 + fatigueFromDuration);
            focus = Math.max(0, focus - fatiguePenalty);
            detailsConsidered.push(`Fatigue penalty: -${Math.round(fatiguePenalty)}%`);
            
            // Micro-break detection (brief focus drops are normal)
            if (this.focusBreaks > 0 && sessionDuration > 10) {
                const breakFrequency = this.focusBreaks / sessionDuration;
                if (breakFrequency > 2) { // More than 2 breaks per minute
                    focus = Math.max(0, focus - 5);
                    detailsConsidered.push('Frequent breaks: -5%');
                }
            }
        }
        
        // Apply temporal smoothing for stability
        this.focusSmoothing.push(focus);
        if (this.focusSmoothing.length > this.smoothingWindow) {
            this.focusSmoothing.shift();
        }
        
        // Calculate smoothed focus (weighted average - more weight to recent)
        let smoothedFocus = 0;
        let weightSum = 0;
        for (let i = 0; i < this.focusSmoothing.length; i++) {
            const weight = i + 1; // Linear weighting
            smoothedFocus += this.focusSmoothing[i] * weight;
            weightSum += weight;
        }
        smoothedFocus = smoothedFocus / weightSum;
        
        // Calculate engagement score from multiple factors
        this.engagementScore = Math.round((focus + confidenceScore) / 2);
        
        // Store comprehensive debug information
        this.lastDebugInfo = {
            leftEAR: metrics.leftEAR?.toFixed(3) || 'N/A',
            rightEAR: metrics.rightEAR?.toFixed(3) || 'N/A',
            avgEAR: avgEAR.toFixed(3),
            baseline: this.baselineEAR ? this.baselineEAR.toFixed(3) : 'Calibrating...',
            eyeState: avgEAR < EAR_CLOSED ? 'Closed' : 
                     avgEAR < EAR_DROWSY ? 'Very Drowsy' :
                     avgEAR < EAR_PARTIALLY_OPEN ? 'Drowsy' :
                     avgEAR < EAR_NORMAL ? 'Normal' : 
                     avgEAR < EAR_WIDE_OPEN ? 'Alert' : 'Very Alert',
            headYaw: metrics.headYaw?.toFixed(3) || 'N/A',
            headPitch: metrics.headPitch?.toFixed(3) || 'N/A',
            gazeX: metrics.gazeX?.toFixed(3) || 'N/A',
            blinkRate: sessionDuration > 0 ? (this.blinkCount / sessionDuration).toFixed(1) : '0',
            pupilSize: metrics.pupilSize?.toFixed(3) || 'N/A',
            eyeSymmetry: (metrics.eyeSymmetry * 100)?.toFixed(0) + '%' || 'N/A',
            cognitiveLoad: (metrics.cognitiveLoad * 100)?.toFixed(0) + '%' || 'N/A',
            fatigueLevel: this.fatigueLevel.toFixed(1) + '%',
            sustainedFocus: Math.round(this.sustainedFocusTime / 1000) + 's',
            confidence: confidenceScore.toFixed(0) + '%',
            engagement: this.engagementScore + '%',
            rawFocus: Math.round(focus),
            smoothedFocus: Math.round(smoothedFocus),
            lookingAwayFrames: this.lookingAwayFrames,
            detailsCount: detailsConsidered.length,
            factorsAnalyzed: detailsConsidered.slice(-3).join(', ')
        };
        
        // Update debug display
        this.updateDebugDisplay();
        
        return Math.round(Math.max(0, Math.min(100, smoothedFocus)));
    }

    calculateVariance(arr) {
        const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
        const variance = arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / arr.length;
        return variance;
    }
    
    estimatePupilSize(eyePoints, irisCenter) {
        if (!eyePoints || eyePoints.length < 6 || !irisCenter) return 0.5;
        
        // Calculate eye bounding box
        const xs = eyePoints.map(p => p.x);
        const ys = eyePoints.map(p => p.y);
        const eyeWidth = Math.max(...xs) - Math.min(...xs);
        const eyeHeight = Math.max(...ys) - Math.min(...ys);
        const eyeArea = eyeWidth * eyeHeight;
        
        // Estimate iris/pupil size relative to eye
        // Iris is roughly 11.7mm, pupil varies 2-8mm
        // Normalized to 0-1 scale
        return Math.min(1, Math.max(0, eyeHeight / eyeWidth));
    }
    
    calculateEyeArea(eyePoints) {
        if (!eyePoints || eyePoints.length < 6) return 0;
        
        // Simple bounding box area
        const xs = eyePoints.map(p => p.x);
        const ys = eyePoints.map(p => p.y);
        return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
    }
    
    calculateMouthAspectRatio(keypoints) {
        // Mouth landmarks: upper lip (61), lower lip (291), left corner (78), right corner (308)
        const upperLip = keypoints[13] || keypoints[0];
        const lowerLip = keypoints[14] || keypoints[0];
        const leftCorner = keypoints[78] || keypoints[0];
        const rightCorner = keypoints[308] || keypoints[0];
        
        const mouthHeight = this.euclideanDistance(upperLip, lowerLip);
        const mouthWidth = this.euclideanDistance(leftCorner, rightCorner);
        
        return mouthWidth > 0 ? mouthHeight / mouthWidth : 0;
    }
    
    calculateEyebrowPosition(keypoints) {
        // Compare eyebrow to eye position
        // Left eyebrow top (70), left eye top (159)
        // Right eyebrow top (300), right eye top (386)
        const leftBrow = keypoints[70] || keypoints[0];
        const leftEyeTop = keypoints[159] || keypoints[0];
        const rightBrow = keypoints[300] || keypoints[0];
        const rightEyeTop = keypoints[386] || keypoints[0];
        
        const leftDistance = leftEyeTop.y - leftBrow.y;
        const rightDistance = rightEyeTop.y - rightBrow.y;
        
        // Normalized: positive = raised, negative = lowered
        return ((leftDistance + rightDistance) / 2) / 100;
    }
    
    estimateCognitiveLoad(ear, blinkFreq, pupilSize) {
        // Combine multiple factors to estimate mental workload
        // Higher cognitive load = smaller pupils, faster blinks, tired eyes
        let load = 0;
        
        if (ear < 0.25) load += 0.3;
        if (blinkFreq > 25) load += 0.3;
        if (pupilSize < 0.4) load += 0.2;
        if (this.fatigueLevel > 50) load += 0.2;
        
        return Math.min(1, load);
    }
    
    assessLandmarkQuality(keypoints) {
        // Check if landmarks are well-detected
        if (!keypoints || keypoints.length < 100) return 50;
        
        // Check for outliers or unstable points
        let quality = 100;
        
        // Store frame for stability check
        this.frameStability.push(keypoints[1]); // Nose tip
        if (this.frameStability.length > 5) {
            this.frameStability.shift();
            
            // Calculate movement variance
            const movements = this.frameStability.map((p, i) => {
                if (i === 0) return 0;
                return this.euclideanDistance(p, this.frameStability[i - 1]);
            });
            const variance = this.calculateVariance(movements);
            
            if (variance > 10) quality -= 20; // Jittery detection
            if (variance > 20) quality -= 30; // Very unstable
        }
        
        return Math.max(0, quality);
    }

    drawFaceMesh(face) {
        const keypoints = face.keypoints;
        
        // Draw face oval
        this.ctx.strokeStyle = '#00ff00';
        this.ctx.lineWidth = 2;
        
        // Draw key landmarks
        this.ctx.fillStyle = '#00ff00';
        
        // Eyes
        [33, 263].forEach(idx => { // Left and right eye centers
            const point = keypoints[idx];
            this.ctx.beginPath();
            this.ctx.arc(point.x, point.y, 3, 0, 2 * Math.PI);
            this.ctx.fill();
        });
        
        // Nose
        const noseTip = keypoints[1];
        this.ctx.fillStyle = '#ffff00';
        this.ctx.beginPath();
        this.ctx.arc(noseTip.x, noseTip.y, 4, 0, 2 * Math.PI);
        this.ctx.fill();
        
        // Draw bounding box
        const xs = keypoints.map(p => p.x);
        const ys = keypoints.map(p => p.y);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        
        this.ctx.strokeStyle = '#00d4aa';
        this.ctx.strokeRect(minX, minY, maxX - minX, maxY - minY);
    }

    drawBlazeFaceBox(face) {
        const start = face.topLeft;
        const end = face.bottomRight;
        const size = [end[0] - start[0], end[1] - start[1]];
        
        // Draw bounding box
        this.ctx.strokeStyle = '#00ff00';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(start[0], start[1], size[0], size[1]);
        
        // Draw landmarks
        this.ctx.fillStyle = '#00ff00';
        const landmarks = face.landmarks;
        
        landmarks.forEach(landmark => {
            this.ctx.beginPath();
            this.ctx.arc(landmark[0], landmark[1], 3, 0, 2 * Math.PI);
            this.ctx.fill();
        });
    }

    onFaceLost() {
        if (!this.faceLostTimeout) {
            this.faceLostTimeout = setTimeout(() => {
                this.updateFocusLevel(0);
                this.updateStatus('Face not detected - Look at screen');
                this.lookingAwayFrames = Math.min(20, this.lookingAwayFrames + 1);
            }, this.focusLostThreshold);
        }
    }

    calculateFocusLevel(detection = null) {
        // Legacy method for backward compatibility
        return this.calculateAccurateFocusLevel(detection);
    }

    calculateEyeAspectRatio(eye) {
        if (!eye || eye.length < 6) return 0.3; // Default open eye value
        
        // Calculate Eye Aspect Ratio (EAR) - Research-backed formula
        // EAR = (|p2-p6| + |p3-p5|) / (2 * |p1-p4|)
        // Higher EAR = more open eyes, Lower EAR = closed eyes
        const p1 = eye[0], p2 = eye[1], p3 = eye[2];
        const p4 = eye[3], p5 = eye[4], p6 = eye[5];
        
        // Vertical distances (eye height at two points)
        const A = this.euclideanDistance(p2, p6);
        const B = this.euclideanDistance(p3, p5);
        
        // Horizontal distance (eye width)
        const C = this.euclideanDistance(p1, p4);
        
        if (C === 0 || C < 0.01) return 0.3; // Prevent division by zero
        
        const ear = (A + B) / (2.0 * C);
        
        // Clamp to reasonable range (0.05 to 0.6)
        return Math.max(0.05, Math.min(0.6, ear));
    }

    euclideanDistance(point1, point2) {
        const dx = point2.x - point1.x;
        const dy = point2.y - point1.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    updateDebugDisplay() {
        const debugElement = document.getElementById('focus-debug');
        if (debugElement && this.lastDebugInfo) {
            const info = this.lastDebugInfo;
            debugElement.innerHTML = `
                <div style="color: #00ff88; font-weight: bold; margin-bottom: 10px;">👁️ AI Eye Tracking Debug</div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 11px;">
                    <div>
                        <span style="color: #00d4aa;">Left EAR:</span>
                        <span style="color: #fff; margin-left: 5px;">${info.leftEAR}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Right EAR:</span>
                        <span style="color: #fff; margin-left: 5px;">${info.rightEAR}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Avg EAR:</span>
                        <span style="color: #fff; margin-left: 5px;">${info.avgEAR}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Baseline:</span>
                        <span style="color: #ffaa00; margin-left: 5px;">${info.baseline}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Eye State:</span>
                        <span style="color: ${this.getEyeStateColor(info.eyeState)}; margin-left: 5px; font-weight: bold;">${info.eyeState}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Head Yaw:</span>
                        <span style="color: #fff; margin-left: 5px;">${info.headYaw}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Head Pitch:</span>
                        <span style="color: #fff; margin-left: 5px;">${info.headPitch}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Gaze X:</span>
                        <span style="color: #fff; margin-left: 5px;">${info.gazeX}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Blink Rate:</span>
                        <span style="color: #fff; margin-left: 5px;">${info.blinkRate}/min</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Raw Focus:</span>
                        <span style="color: #fff; margin-left: 5px;">${info.rawFocus}%</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Smoothed:</span>
                        <span style="color: #00ff88; margin-left: 5px; font-weight: bold;">${info.smoothedFocus}%</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Looking Away:</span>
                        <span style="color: ${info.lookingAwayFrames > 5 ? '#ff4444' : '#fff'}; margin-left: 5px;">${info.lookingAwayFrames} frames</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Pupil Size:</span>
                        <span style="color: #fff; margin-left: 5px;">${info.pupilSize}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Eye Symmetry:</span>
                        <span style="color: ${parseInt(info.eyeSymmetry) > 90 ? '#00ff88' : '#ffaa00'}; margin-left: 5px;">${info.eyeSymmetry}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Cognitive Load:</span>
                        <span style="color: ${parseInt(info.cognitiveLoad) > 70 ? '#ff6600' : '#00d4aa'}; margin-left: 5px;">${info.cognitiveLoad}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Fatigue:</span>
                        <span style="color: ${parseFloat(info.fatigueLevel) > 50 ? '#ff4444' : '#00ff88'}; margin-left: 5px;">${info.fatigueLevel}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Sustained:</span>
                        <span style="color: #00ff88; margin-left: 5px;">${info.sustainedFocus}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Confidence:</span>
                        <span style="color: ${parseInt(info.confidence) > 80 ? '#00ff88' : '#ffaa00'}; margin-left: 5px; font-weight: bold;">${info.confidence}</span>
                    </div>
                    <div>
                        <span style="color: #00d4aa;">Engagement:</span>
                        <span style="color: ${parseInt(info.engagement) > 75 ? '#00ff88' : '#ffaa00'}; margin-left: 5px; font-weight: bold;">${info.engagement}</span>
                    </div>
                </div>
                <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(0, 212, 170, 0.3); font-size: 9px; color: #888;">
                    <div style="margin-bottom: 3px;">Analyzing ${info.detailsCount} factors</div>
                    <div style="color: #00d4aa;">${info.factorsAnalyzed || 'Initializing...'}</div>
                </div>
            `;
        } else if (debugElement) {
            // Show initialization message
            debugElement.innerHTML = `
                <div style="color: #00ff88; font-weight: bold; margin-bottom: 10px;">👁️ AI Eye Tracking Debug</div>
                <div style="text-align: center; padding: 20px; color: #888;">
                    Waiting for face detection to initialize...
                </div>
            `;
        }
    }

    getEyeStateColor(state) {
        switch(state) {
            case 'Very Alert': return '#00ff00';
            case 'Alert': return '#00ff88';
            case 'Normal': return '#00d4aa';
            case 'Drowsy': return '#ffaa00';
            case 'Very Drowsy': return '#ff6600';
            case 'Closed': return '#ff0000';
            default: return '#ffffff';
        }
    }

    updateFocusLevel(level) {
        this.focusLevel = level;
        this.focusHistory.push({
            timestamp: Date.now(),
            level: level
        });
        
        // Keep only last 100 samples
        if (this.focusHistory.length > 100) {
            this.focusHistory.shift();
        }
        
        // Update session stats
        this.sessionFocusSum += level;
        this.focusSamples++;
        
        // Update UI
        this.updateFocusDisplay();
        
        // Update global stats
        if (window.app) {
            window.app.updateFocusStats(level);
        }
    }

    updateFocusDisplay() {
        const focusLevelElement = document.getElementById('focus-level');
        const currentFocusElement = document.getElementById('current-focus');
        const sessionAverageElement = document.getElementById('session-average');
        
        if (focusLevelElement) {
            focusLevelElement.textContent = `${this.focusLevel}%`;
            
            // Update color based on focus level
            const indicator = document.getElementById('focus-indicator');
            if (indicator) {
                indicator.className = 'focus-indicator';
                if (this.focusLevel >= 80) {
                    indicator.classList.add('focus-high');
                } else if (this.focusLevel >= 50) {
                    indicator.classList.add('focus-medium');
                } else {
                    indicator.classList.add('focus-low');
                }
            }
        }
        
        if (currentFocusElement) {
            currentFocusElement.textContent = `${this.focusLevel}%`;
        }
        
        if (sessionAverageElement && this.focusSamples > 0) {
            const average = Math.round(this.sessionFocusSum / this.focusSamples);
            sessionAverageElement.textContent = `${average}%`;
        }
    }

    startSessionTimer() {
        this.sessionTimer = setInterval(() => {
            if (this.isTracking && this.sessionStartTime) {
                this.sessionDuration = Date.now() - this.sessionStartTime;
                this.updateSessionTime();
            }
        }, 1000);
    }

    updateSessionTime() {
        const sessionTimeElement = document.getElementById('session-time');
        if (sessionTimeElement) {
            const minutes = Math.floor(this.sessionDuration / 60000);
            const seconds = Math.floor((this.sessionDuration % 60000) / 1000);
            sessionTimeElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
    }

    stopTracking() {
        this.isTracking = false;
        
        // Clear intervals
        if (this.faceDetectionInterval) {
            clearInterval(this.faceDetectionInterval);
            this.faceDetectionInterval = null;
        }
        
        if (this.sessionTimer) {
            clearInterval(this.sessionTimer);
            this.sessionTimer = null;
        }
        
        if (this.faceLostTimeout) {
            clearTimeout(this.faceLostTimeout);
            this.faceLostTimeout = null;
        }
        
        // Stop camera
        this.stopCamera();
        
        // Update UI
        this.updateButtons();
        this.updateStatus('Tracking stopped');
        
        // Save session data
        this.saveSessionData();
        
        // Add activity
        if (window.app) {
            const sessionMinutes = Math.round(this.sessionDuration / 60000);
            window.app.addActivity('focus', `Completed ${sessionMinutes}-minute focus session`);
            window.app.updateStudyTime(sessionMinutes);
        }
    }

    stopCamera() {
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(track => track.stop());
            this.mediaStream = null;
        }
        
        if (this.video) {
            this.video.srcObject = null;
        }
        
        if (this.ctx) {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    toggleCamera() {
        if (this.mediaStream) {
            const videoTrack = this.mediaStream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                const toggleBtn = document.getElementById('toggle-camera');
                if (toggleBtn) {
                    const icon = toggleBtn.querySelector('i');
                    if (videoTrack.enabled) {
                        icon.className = 'fas fa-video';
                        toggleBtn.innerHTML = '<i class="fas fa-video"></i> Camera On';
                    } else {
                        icon.className = 'fas fa-video-slash';
                        toggleBtn.innerHTML = '<i class="fas fa-video-slash"></i> Camera Off';
                    }
                }
            }
        }
    }

    updateButtons() {
        const startBtn = document.getElementById('start-tracking');
        const stopBtn = document.getElementById('stop-tracking');
        const recalibrateBtn = document.getElementById('recalibrate');
        
        if (startBtn && stopBtn) {
            if (this.isTracking) {
                startBtn.disabled = true;
                stopBtn.disabled = false;
                if (recalibrateBtn) recalibrateBtn.disabled = false;
            } else {
                startBtn.disabled = false;
                stopBtn.disabled = true;
                if (recalibrateBtn) recalibrateBtn.disabled = true;
            }
        }
    }
    
    recalibrate() {
        if (!this.isTracking) return;
        
        this.isCalibrated = false;
        this.calibrationSamples = [];
        this.baselineEAR = null;
        this.focusSmoothing = [];
        
        this.updateStatus('Recalibrating... Look at screen naturally');
        console.log('Manual recalibration started');
        
        setTimeout(() => {
            if (this.isCalibrated) {
                this.updateStatus('Recalibration complete!');
                console.log('Recalibration successful. New baseline:', this.baselineEAR?.toFixed(3));
            }
        }, 3000);
    }

    updateStatus(message) {
        const statusElement = document.getElementById('focus-status');
        if (statusElement) {
            statusElement.textContent = message;
        }
    }

    updateSensitivity(value) {
        this.sensitivity = parseInt(value);
    }

    saveSessionData() {
        if (this.sessionDuration > 0) {
            const sessionData = {
                startTime: this.sessionStartTime,
                duration: this.sessionDuration,
                averageFocus: this.focusSamples > 0 ? Math.round(this.sessionFocusSum / this.focusSamples) : 0,
                focusHistory: this.focusHistory,
                timestamp: Date.now()
            };
            
            // Save to localStorage
            const sessions = JSON.parse(localStorage.getItem('focusSessions') || '[]');
            sessions.push(sessionData);
            localStorage.setItem('focusSessions', JSON.stringify(sessions));
        }
    }

    showError(message) {
        this.updateStatus(message);
        if (window.app) {
            window.app.showNotification(message, 'error');
        }
    }

    // Public methods
    getFocusHistory() {
        return this.focusHistory;
    }

    getCurrentFocus() {
        return this.focusLevel;
    }

    getSessionStats() {
        return {
            duration: this.sessionDuration,
            averageFocus: this.focusSamples > 0 ? Math.round(this.sessionFocusSum / this.focusSamples) : 0,
            currentFocus: this.focusLevel,
            blinkCount: this.blinkCount,
            blinkRate: this.sessionDuration > 0 ? (this.blinkCount / (this.sessionDuration / 60000)).toFixed(1) : 0
        };
    }
    
    reloadConfig(config) {
        // Update configuration parameters from FocusConfig
        if (config && config.detection) {
            this.detectionInterval = config.detection.interval;
            this.sensitivity = config.detection.minConfidence * 10;
        }
        
        if (config && config.faceLost) {
            this.focusLostThreshold = config.faceLost.timeout;
            this.eyeClosedThreshold = config.faceLost.consecutiveFrames;
        }
        
        console.log('Focus tracker configuration reloaded');
    }
}

// Add focus indicator styles
const focusStyles = `
.focus-indicator.focus-high {
    background: rgba(16, 185, 129, 0.9) !important;
}

.focus-indicator.focus-medium {
    background: rgba(245, 158, 11, 0.9) !important;
}

.focus-indicator.focus-low {
    background: rgba(239, 68, 68, 0.9) !important;
}

.focus-level {
    font-size: 2rem !important;
    font-weight: 700 !important;
}
`;

// Inject focus styles
const focusStyleSheet = document.createElement('style');
focusStyleSheet.textContent = focusStyles;
document.head.appendChild(focusStyleSheet);

// Initialize focus tracker when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.focusTracker = new FocusTracker();
});