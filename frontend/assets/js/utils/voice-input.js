/**
 * Voice Input Utility for CGAI System
 * Provides speech recognition functionality across all generators
 * File: frontend/assets/js/utils/voice-input.js
 */

class VoiceInputManager {
    constructor() {
        this.recognition = null;
        this.isListening = false;
        this.isSupported = false;
        this.language = 'en-US';
        this.onResult = null;
        this.onStart = null;
        this.onStop = null;
        this.onError = null;
        this.continuous = true;
        this.interimResults = true;
        
        this.init();
    }

    init() {
        // Check if Speech Recognition API is supported
        if ('webkitSpeechRecognition' in window) {
            this.recognition = new webkitSpeechRecognition();
            this.isSupported = true;
        } else if ('SpeechRecognition' in window) {
            this.recognition = new SpeechRecognition();
            this.isSupported = true;
        } else {
            console.warn('Speech Recognition API not supported in this browser');
            this.isSupported = false;
            return;
        }

        // Configure speech recognition
        this.recognition.continuous = this.continuous;
        this.recognition.interimResults = this.interimResults;
        this.recognition.lang = this.language;

        // Set up event handlers
        this.setupEventHandlers();
    }

    setupEventHandlers() {
        if (!this.recognition) return;

        this.recognition.onstart = () => {
            this.isListening = true;
            console.log('Voice recognition started');
            if (this.onStart) this.onStart();
        };

        this.recognition.onresult = (event) => {
            let finalTranscript = '';
            let interimTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript += transcript;
                } else {
                    interimTranscript += transcript;
                }
            }

            if (this.onResult) {
                this.onResult({
                    final: finalTranscript,
                    interim: interimTranscript,
                    confidence: event.results[event.results.length - 1][0].confidence
                });
            }
        };

        this.recognition.onerror = (event) => {
            console.error('Voice recognition error:', event.error);
            this.isListening = false;
            
            let errorMessage = 'Voice recognition error occurred';
            switch (event.error) {
                case 'network':
                    errorMessage = 'Network error occurred during voice recognition';
                    break;
                case 'not-allowed':
                    errorMessage = 'Microphone access denied. Please allow microphone permissions.';
                    break;
                case 'no-speech':
                    errorMessage = 'No speech detected. Please try speaking again.';
                    break;
                case 'audio-capture':
                    errorMessage = 'No microphone detected. Please check your audio setup.';
                    break;
                case 'service-not-allowed':
                    errorMessage = 'Speech recognition service not allowed';
                    break;
            }

            if (this.onError) this.onError(errorMessage, event.error);
        };

        this.recognition.onend = () => {
            this.isListening = false;
            console.log('Voice recognition ended');
            if (this.onStop) this.onStop();
        };
    }

    // Start voice recognition
    startListening() {
        if (!this.isSupported) {
            if (this.onError) {
                this.onError('Voice recognition is not supported in this browser', 'not-supported');
            }
            return false;
        }

        if (this.isListening) {
            console.log('Already listening...');
            return false;
        }

        try {
            this.recognition.start();
            return true;
        } catch (error) {
            console.error('Failed to start voice recognition:', error);
            if (this.onError) {
                this.onError('Failed to start voice recognition', 'start-failed');
            }
            return false;
        }
    }

    // Stop voice recognition
    stopListening() {
        if (!this.isSupported || !this.isListening) {
            return false;
        }

        try {
            this.recognition.stop();
            return true;
        } catch (error) {
            console.error('Failed to stop voice recognition:', error);
            return false;
        }
    }

    // Toggle listening state
    toggleListening() {
        if (this.isListening) {
            return this.stopListening();
        } else {
            return this.startListening();
        }
    }

    // Set language
    setLanguage(lang) {
        this.language = lang;
        if (this.recognition) {
            this.recognition.lang = lang;
        }
    }

    // Check if microphone permission is granted
    async checkMicrophonePermission() {
        try {
            const permission = await navigator.permissions.query({ name: 'microphone' });
            return permission.state === 'granted';
        } catch (error) {
            console.warn('Could not check microphone permission:', error);
            return null;
        }
    }

    // Request microphone permission
    async requestMicrophonePermission() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop());
            return true;
        } catch (error) {
            console.error('Microphone permission denied:', error);
            return false;
        }
    }

    // Get supported languages (common ones)
    getSupportedLanguages() {
        return [
            { code: 'en-US', name: 'English (US)' },
            { code: 'en-GB', name: 'English (UK)' },
            { code: 'ta-IN', name: 'Tamil (India)' },
            { code: 'hi-IN', name: 'Hindi (India)' },
            { code: 'es-ES', name: 'Spanish (Spain)' },
            { code: 'fr-FR', name: 'French (France)' },
            { code: 'de-DE', name: 'German (Germany)' },
            { code: 'ja-JP', name: 'Japanese (Japan)' },
            { code: 'zh-CN', name: 'Chinese (Mandarin)' },
            { code: 'ar-SA', name: 'Arabic (Saudi Arabia)' },
            { code: 'pt-BR', name: 'Portuguese (Brazil)' },
            { code: 'ru-RU', name: 'Russian (Russia)' },
            { code: 'it-IT', name: 'Italian (Italy)' },
            { code: 'ko-KR', name: 'Korean (South Korea)' }
        ];
    }
}

/**
 * Voice Input UI Component
 * Creates and manages the voice input interface
 */
class VoiceInputUI {
    constructor(inputElement, options = {}) {
        this.inputElement = inputElement;
        this.voiceManager = new VoiceInputManager();
        this.voiceButton = null;
        this.statusIndicator = null;
        this.languageSelector = null;
        
        // Configuration options
        this.options = {
            showLanguageSelector: options.showLanguageSelector || true,
            showStatusIndicator: options.showStatusIndicator !== false,
            buttonPosition: options.buttonPosition || 'right',
            language: options.language || 'en-US',
            placeholder: options.placeholder || 'Click the microphone to speak...',
            ...options
        };

        this.init();
    }

    init() {
        this.createVoiceButton();
        // Status indicator removed - no messages needed
        this.setupEventHandlers();
        this.voiceManager.setLanguage(this.options.language);
    }

    createVoiceButton() {
        // Create voice button
        this.voiceButton = document.createElement('button');
        this.voiceButton.type = 'button';
        this.voiceButton.className = 'voice-input-btn p-1 focus:outline-none';
        this.voiceButton.innerHTML = '<i class="ri-mic-line text-xl text-gray-800"></i>';
        this.voiceButton.title = 'Click to start voice input';
        this.voiceButton.style.background = 'transparent';
        this.voiceButton.style.border = 'none';

        // Position the button relative to input
        const inputContainer = this.inputElement.parentNode;
        
        if (inputContainer.style.position !== 'relative') {
            inputContainer.style.position = 'relative';
        }

        // Create button container
        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'voice-input-container absolute inset-y-0 right-0 flex items-center pr-3';
        buttonContainer.appendChild(this.voiceButton);

        inputContainer.appendChild(buttonContainer);

        // Adjust input padding to make room for button
        const currentPadding = window.getComputedStyle(this.inputElement).paddingRight;
        this.inputElement.style.paddingRight = '50px';
    }

    // Status indicator removed - no messages needed
    // createStatusIndicator() method removed

    // Language selector functionality removed for cleaner UI
    // createLanguageSelector() method removed

    setupEventHandlers() {
        // Voice button click handler
        this.voiceButton.addEventListener('click', (e) => {
            e.preventDefault();
            this.toggleVoiceInput();
        });

        // Language selector removed - using default language only
        // this.languageSelector = null;

        // Voice manager event handlers
        this.voiceManager.onStart = () => {
            this.updateUI('listening');
            // No status messages
        };

        this.voiceManager.onStop = () => {
            this.updateUI('idle');
            // No status messages
        };

        this.voiceManager.onResult = (result) => {
            if (result.final) {
                // Insert final result into input
                const currentValue = this.inputElement.value;
                const newValue = currentValue + (currentValue ? ' ' : '') + result.final;
                this.inputElement.value = newValue;
                
                // Trigger input event for any listeners
                this.inputElement.dispatchEvent(new Event('input', { bubbles: true }));
                
                // Auto-submit if configured
                if (this.options.autoSubmit && result.final.trim()) {
                    setTimeout(() => {
                        if (typeof sendMessage === 'function') {
                            sendMessage();
                        }
                    }, 500);
                }
            }
        };

        this.voiceManager.onError = (message, error) => {
            this.updateUI('error');
            showNotification(message, 'error');
            
            // Auto-hide error after 3 seconds
            setTimeout(() => {
                this.updateUI('idle');
            }, 3000);
        };
    }

    toggleVoiceInput() {
        if (!this.voiceManager.isSupported) {
            showNotification('Voice input is not supported in this browser. Please try Chrome, Edge, or Safari.', 'error');
            return;
        }

        if (this.voiceManager.isListening) {
            this.voiceManager.stopListening();
        } else {
            this.startVoiceInput();
        }
    }

    async startVoiceInput() {
        // Check microphone permission
        const hasPermission = await this.voiceManager.checkMicrophonePermission();
        
        if (hasPermission === false) {
            const granted = await this.voiceManager.requestMicrophonePermission();
            if (!granted) {
                showNotification('Microphone permission is required for voice input. Please allow access and try again.', 'error');
                return;
            }
        }

        this.voiceManager.startListening();
    }

    updateUI(state) {
        const button = this.voiceButton;
        const icon = button.querySelector('i');
        
        // Reset - no background, no border, just the icon
        button.className = 'voice-input-btn p-1 focus:outline-none';
        button.style.background = 'transparent';
        button.style.border = 'none';
        
        switch (state) {
            case 'listening':
                // Green when recording/listening
                icon.className = 'ri-mic-fill text-xl text-green-600';
                button.title = 'Recording... Click to stop';
                break;
                
            case 'idle':
                // Black when idle
                icon.className = 'ri-mic-line text-xl text-gray-800';
                button.title = 'Click to start voice input';
                break;
                
            case 'error':
                // Red when error/stopped
                icon.className = 'ri-mic-off-line text-xl text-red-600';
                button.title = 'Voice input error - click to retry';
                break;
        }
    }

    // Status methods removed - no status indicator needed
    // updateStatus(), showStatus(), hideStatus(), showPulse(), hidePulse() removed

    // Public method to destroy the component
    destroy() {
        if (this.voiceManager.isListening) {
            this.voiceManager.stopListening();
        }
        
        if (this.voiceButton) {
            this.voiceButton.remove();
        }

        // Reset input padding
        this.inputElement.style.paddingRight = '';
    }
}

// Global function to initialize voice input on any generator page
function initVoiceInput(inputSelector = '#messageInput', options = {}) {
    const inputElement = document.querySelector(inputSelector);
    
    if (!inputElement) {
        console.warn('Voice input: Input element not found:', inputSelector);
        return null;
    }

    return new VoiceInputUI(inputElement, options);
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { VoiceInputManager, VoiceInputUI, initVoiceInput };
}