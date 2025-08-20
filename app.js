/**
 * AI Image Generator - Module-based Learning System
 * Uses MS‑SSIM (ssim.js) for perceptual similarity analysis
 */
import { ModuleManager, MODULES } from './modules.js';
import { ImageComparator } from './imageComparator.js';  // Contains MS‑SSIM integration
import { APIManager, UINotifications } from './utils.js';

class AIImageGenerator {
    constructor() {
        this.moduleManager = new ModuleManager();
        this.imageComparator = new ImageComparator();  // MS‑SSIM-powered image comparison
        this.apiManager = new APIManager();
        this.currentGeneratedImage = null;
        
        this.init();
    }

    init() {
        this.createAPIKeyButton();
        this.setupEventListeners();
        this.loadCurrentModule();
        this.displayWelcomeMessage();
        console.log('AI Image Generator loaded successfully!');
    }

    displayWelcomeMessage() {
        UINotifications.show('Welcome! Complete modules to unlock new challenges.', 'info', 5000);
    }

    createAPIKeyButton() {
        if (document.getElementById('apiKeyBtn')) return;
        
        const apiKeyBtn = document.createElement('button');
        apiKeyBtn.id = 'apiKeyBtn';
        apiKeyBtn.className = 'api-key-btn';
        
        this.updateApiKeyButtonText(apiKeyBtn);
        apiKeyBtn.addEventListener('click', () => this.openApiKeyModal());
        
        document.body.appendChild(apiKeyBtn);
    }

    updateApiKeyButtonText(button) {
        if (this.apiManager.hasApiKey()) {
            button.innerHTML = `
                <span class="btn-icon">🔑</span>
                <span>API Key Set</span>
            `;
            button.classList.add('has-key');
        } else {
            button.innerHTML = `
                <span class="btn-icon">🔑</span>
                <span>Set API Key</span>
            `;
            button.classList.remove('has-key');
        }
    }

    openApiKeyModal() {
        const modalOverlay = document.createElement('div');
        modalOverlay.className = 'modal-overlay';
        modalOverlay.addEventListener('click', () => this.closeApiKeyModal());
        
        const modal = document.createElement('div');
        modal.className = 'api-key-modal';
        modal.addEventListener('click', (e) => e.stopPropagation());
        
        modal.innerHTML = `
            <div class="modal-header">
                <h2>🔑 API Key Management</h2>
                <button class="close-btn">×</button>
            </div>
            <div class="modal-body">
                <p>Enter your ClipDrop API key to generate images:</p>
                <input 
                    type="password" 
                    id="modalApiKeyInput" 
                    placeholder="Enter your ClipDrop API key..."
                    value="${this.apiManager.apiKey}"
                />
                <small>
                    Get your free API key from 
                    <a href="https://clipdrop.co/apis" target="_blank">clipdrop.co/apis</a>
                </small>
                <div class="modal-actions">
                    <button class="modal-btn save-btn">💾 Save</button>
                    <button class="modal-btn delete-btn" ${!this.apiManager.hasApiKey() ? 'style="display:none"' : ''}>🗑️ Delete</button>
                    <button class="modal-btn cancel-btn">❌ Cancel</button>
                </div>
            </div>
        `;
        
        modalOverlay.appendChild(modal);
        document.body.appendChild(modalOverlay);
        
        // Add event listeners
        modal.querySelector('.close-btn').addEventListener('click', () => this.closeApiKeyModal());
        modal.querySelector('.save-btn').addEventListener('click', () => this.saveApiKey());
        modal.querySelector('.delete-btn').addEventListener('click', () => this.deleteApiKey());
        modal.querySelector('.cancel-btn').addEventListener('click', () => this.closeApiKeyModal());
        
        setTimeout(() => {
            modalOverlay.classList.add('show');
            document.getElementById('modalApiKeyInput').focus();
        }, 10);
    }

    closeApiKeyModal() {
        const modalOverlay = document.querySelector('.modal-overlay');
        if (modalOverlay) {
            modalOverlay.classList.remove('show');
            setTimeout(() => document.body.removeChild(modalOverlay), 300);
        }
    }

    saveApiKey() {
        const input = document.getElementById('modalApiKeyInput');
        const newApiKey = input.value.trim();
        
        if (!newApiKey) {
            UINotifications.show('Please enter a valid API key', 'error');
            return;
        }
        
        this.apiManager.saveApiKey(newApiKey);
        this.updateApiKeyButtonText(document.getElementById('apiKeyBtn'));
        
        this.closeApiKeyModal();
        UINotifications.show('API key saved successfully!', 'success');
    }

    deleteApiKey() {
        if (confirm('Are you sure you want to delete your API key?')) {
            this.apiManager.deleteApiKey();
            this.updateApiKeyButtonText(document.getElementById('apiKeyBtn'));
            this.closeApiKeyModal();
            UINotifications.show('API key deleted successfully!', 'success');
        }
    }

    setupEventListeners() {
        const promptInput = document.getElementById('promptInput');
        const generateBtn = document.getElementById('generateBtn');
        
        generateBtn.addEventListener('click', () => this.generateImage());
        
        promptInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.generateImage();
            }
        });
        
        // Auto-resize textarea
        promptInput.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = this.scrollHeight + 'px';
        });
    }

    async generateImage() {
        const promptInput = document.getElementById('promptInput');
        const prompt = promptInput.value.trim();
        
        if (!prompt) {
            UINotifications.show('Please enter a prompt to generate an image', 'error');
            return;
        }
        
        if (!this.apiManager.hasApiKey()) {
            UINotifications.show('Please set your ClipDrop API key first', 'error');
            this.openApiKeyModal();
            return;
        }
        
        this.showLoading();
        
        try {
            const blob = await this.apiManager.generateImage(prompt);
            const imageUrl = URL.createObjectURL(blob);
            
            const imageElement = document.createElement('img');
            imageElement.src = imageUrl;
            imageElement.alt = prompt;
            
            this.currentGeneratedImage = imageElement;
            this.showResult(imageElement, prompt);
            
        } catch (error) {
            console.error('Image generation error:', error);
            this.showError(error.message);
        }
    }

    showLoading() {
        const loadingState = document.getElementById('loadingState');
        const emptyState = document.getElementById('emptyState');
        const imageResult = document.getElementById('imageResult');
        const outputCard = document.getElementById('outputCard');
        
        imageResult.innerHTML = '';
        loadingState.style.display = 'block';
        emptyState.style.display = 'none';
        imageResult.style.display = 'none';
        outputCard.classList.add('loading');
        
        const generateBtn = document.getElementById('generateBtn');
        generateBtn.disabled = true;
        generateBtn.classList.add('loading');
        generateBtn.innerHTML = `
            <div class="btn-spinner"></div>
            <span>Generating...</span>
            <div class="btn-bg"></div>
        `;
    }

    async showResult(image, prompt) {
        const loadingState = document.getElementById('loadingState');
        const emptyState = document.getElementById('emptyState');
        const imageResult = document.getElementById('imageResult');
        const outputCard = document.getElementById('outputCard');
        
        loadingState.style.display = 'none';
        emptyState.style.display = 'none';
        imageResult.style.display = 'block';
        outputCard.classList.remove('loading');
        
        const resultContainer = document.createElement('div');
        resultContainer.className = 'result-container';
        resultContainer.style.opacity = '0';
        resultContainer.style.transform = 'translateY(20px)';
        
        const successMessage = document.createElement('div');
        successMessage.className = 'success-message';
        successMessage.innerHTML = `
            <div class="success-icon">✨</div>
            <p>Image generated successfully! Comparing with target...</p>
        `;
        
        resultContainer.appendChild(successMessage);
        
        // Create comparison grid with all three images
        const comparisonGrid = document.createElement('div');
        comparisonGrid.className = 'result-comparison-grid';
        comparisonGrid.innerHTML = `
            <div class="result-image-container">
                <h4>🎯 Target Image</h4>
                <img id="resultTargetImage" src="" alt="Target Image" />
                <small>What you're trying to recreate</small>
            </div>
            
            <div class="result-image-container">
                <h4>🎨 Your Creation</h4>
                <img id="resultGeneratedImage" src="${image.src}" alt="Generated Image" />
                <small>Your AI-generated image</small>
            </div>
            
            <div class="result-image-container">
                <h4>🔍 Difference Map</h4>
                <canvas id="resultDiffCanvas" width="300" height="300"></canvas>
                <small>Red areas show differences</small>
            </div>
        `;
        
        resultContainer.appendChild(comparisonGrid);
        
        // Add comparison stats
        const statsContainer = document.createElement('div');
        statsContainer.className = 'result-stats';
        statsContainer.innerHTML = `
            <div class="result-stat">
                <span class="stat-label">Similarity</span>
                <span class="stat-value" id="resultSimilarity">Calculating...</span>
            </div>
            <div class="result-stat">
                <span class="stat-label">Match Score</span>
                <span class="stat-value" id="resultMatchScore">Calculating...</span>
            </div>
        `;
        
        resultContainer.appendChild(statsContainer);
        
        // Add action buttons
        const actionButtons = this.createActionButtons(image);
        resultContainer.appendChild(actionButtons);
        
        imageResult.appendChild(resultContainer);
        
        // Show the container first
        setTimeout(() => {
            resultContainer.style.transition = 'all 0.5s ease';
            resultContainer.style.opacity = '1';
            resultContainer.style.transform = 'translateY(0)';
        }, 100);
        
        // Now run the comparison automatically
        try {
            await this.runComparisonInResult(image);
        } catch (error) {
            console.error('Failed to run comparison:', error);
            // If comparison fails, still show the generated image
            document.getElementById('resultSimilarity').textContent = 'Error';
            document.getElementById('resultMatchScore').textContent = 'Error';
        }
        
        // Re-enable generate button
        this.resetGenerateButton();
    }

    resetGenerateButton() {
        const generateBtn = document.getElementById('generateBtn');
        generateBtn.disabled = false;
        generateBtn.classList.remove('loading');
        generateBtn.innerHTML = '<span>Generate</span><div class="btn-bg"></div>';
    }

    createActionButtons(image) {
        const actionButtons = document.createElement('div');
        actionButtons.className = 'action-buttons';
        
        const downloadBtn = document.createElement('button');
        downloadBtn.className = 'action-btn download-btn';
        downloadBtn.innerHTML = `
            <span class="btn-icon">📥</span>
            <span>Download</span>
        `;
        downloadBtn.addEventListener('click', () => this.downloadImage(image));
        
        const regenerateBtn = document.createElement('button');
        regenerateBtn.className = 'action-btn regenerate-btn';
        regenerateBtn.innerHTML = `
            <span class="btn-icon">🔄</span>
            <span>Regenerate</span>
        `;
        regenerateBtn.addEventListener('click', () => this.generateImage());
        
        actionButtons.appendChild(downloadBtn);
        actionButtons.appendChild(regenerateBtn);
        
        // Placeholder for Next Module button - will be added by updateActionButtons if needed
        const nextModulePlaceholder = document.createElement('div');
        nextModulePlaceholder.id = 'nextModulePlaceholder';
        actionButtons.appendChild(nextModulePlaceholder);
        
        return actionButtons;
    }

    updateActionButtons(similarity) {
        const currentModule = this.moduleManager.getCurrentModule();
        const nextModulePlaceholder = document.getElementById('nextModulePlaceholder');
        
        if (!nextModulePlaceholder) return;
        
        // Clear previous content
        nextModulePlaceholder.innerHTML = '';
        
        if (similarity >= 80) {
            // User achieved required similarity - show success and next module button
            const successBadge = document.createElement('div');
            successBadge.className = 'success-badge';
            successBadge.innerHTML = `
                <div class="badge-content">
                    <span class="badge-icon">🎉</span>
                    <span class="badge-text">Module Completed!</span>
                </div>
            `;
            
            nextModulePlaceholder.appendChild(successBadge);
            
            // Add Next Module button if there's a next module available
            if (currentModule.id < MODULES.length) {
                const nextModuleBtn = document.createElement('button');
                nextModuleBtn.className = 'action-btn next-module-btn';
                nextModuleBtn.innerHTML = `
                    <span class="btn-icon">➡️</span>
                    <span>Next Module</span>
                `;
                nextModuleBtn.addEventListener('click', () => this.goToNextModule());
                nextModulePlaceholder.appendChild(nextModuleBtn);
            } else {
                // All modules completed
                const completionMessage = document.createElement('div');
                completionMessage.className = 'completion-message';
                completionMessage.innerHTML = `
                    <div class="completion-content">
                        <span class="completion-icon">🏆</span>
                        <span class="completion-text">All Modules Completed!</span>
                    </div>
                `;
                nextModulePlaceholder.appendChild(completionMessage);
            }
        } else {
            // User didn't achieve required similarity - show retry message
            const retryMessage = document.createElement('div');
            retryMessage.className = 'retry-message';
            retryMessage.innerHTML = `
                <div class="retry-content">
                    <span class="retry-icon">💪</span>
                    <span class="retry-text">Need 80%+ similarity to unlock next module. Keep trying!</span>
                </div>
            `;
            nextModulePlaceholder.appendChild(retryMessage);
        }
    }

    goToNextModule() {
        const currentModule = this.moduleManager.getCurrentModule();
        if (currentModule.id < MODULES.length) {
            this.switchModule(currentModule.id + 1);
            UINotifications.show(`🎉 Module ${currentModule.id} completed! Moving to Module ${currentModule.id + 1}`, 'success', 4000);
        }
    }

    showError(message) {
        const loadingState = document.getElementById('loadingState');
        const emptyState = document.getElementById('emptyState');
        const imageResult = document.getElementById('imageResult');
        const outputCard = document.getElementById('outputCard');
        
        loadingState.style.display = 'none';
        emptyState.style.display = 'none';
        imageResult.style.display = 'block';
        outputCard.classList.remove('loading');
        
        const errorContainer = document.createElement('div');
        errorContainer.className = 'error-container';
        errorContainer.style.opacity = '0';
        errorContainer.style.transform = 'translateY(20px)';
        
        errorContainer.innerHTML = `
            <div class="error-state">
                <div class="error-icon">⚠️</div>
                <h3>Oops! Something went wrong</h3>
                <p>${message}</p>
                <button class="retry-btn">
                    <span class="btn-icon">🔄</span>
                    <span>Try Again</span>
                </button>
            </div>
        `;
        
        errorContainer.querySelector('.retry-btn').addEventListener('click', () => this.generateImage());
        
        imageResult.innerHTML = '';
        imageResult.appendChild(errorContainer);
        
        setTimeout(() => {
            errorContainer.style.transition = 'all 0.5s ease';
            errorContainer.style.opacity = '1';
            errorContainer.style.transform = 'translateY(0)';
        }, 100);
        
        this.resetGenerateButton();
        UINotifications.show('Error generating image. Please try again.', 'error');
    }

    downloadImage(imageElement) {
        try {
            const link = document.createElement('a');
            link.download = `ai-generated-image-${Date.now()}.png`;
            link.href = imageElement.src;
            link.click();
            
            UINotifications.show('Image downloaded successfully!', 'success');
        } catch (error) {
            console.error('Download failed:', error);
            UINotifications.show('Download failed. Please try again.', 'error');
        }
    }

    loadCurrentModule() {
        const currentModule = this.moduleManager.getCurrentModule();
        this.updateModuleDisplay(currentModule);
        this.updateModuleSelector();
    }

    updateModuleDisplay(module) {
        // Create or update the current module info section
        let moduleInfoSection = document.getElementById('currentModuleInfo');
        if (!moduleInfoSection) {
            const container = document.querySelector('.container');
            moduleInfoSection = document.createElement('div');
            moduleInfoSection.id = 'currentModuleInfo';
            moduleInfoSection.className = 'current-module-section';
            
            // Insert after the moduleSelector
            const moduleSelector = document.getElementById('moduleSelector');
            if (moduleSelector) {
                container.insertBefore(moduleInfoSection, moduleSelector.nextSibling);
            } else {
                // If moduleSelector doesn't exist yet, insert after header
                const header = container.querySelector('.header');
                container.insertBefore(moduleInfoSection, header.nextSibling);
            }
        }
        
        moduleInfoSection.innerHTML = `
            <div class="glass-card">
                <div class="current-module">
                    <h3>📚 Module ${module.id}: ${module.title}</h3>
                    <p>${module.description}</p>
                    <div class="difficulty-badge ${module.difficulty.toLowerCase()}">${module.difficulty}</div>
                </div>
                <div class="target-image">
                    <h4>🎯 Target Image:</h4>
                    <img src="${module.image}" alt="${module.title}" class="module-target-img">
                    <div class="target-prompt">
                        <strong>Goal:</strong> Write a prompt to recreate this image
                    </div>
                </div>
            </div>
        `;
    }

    updateModuleSelector() {
        // Create module selector if it doesn't exist
        if (!document.getElementById('moduleSelector')) {
            const container = document.querySelector('.container');
            const moduleSelector = document.createElement('div');
            moduleSelector.id = 'moduleSelector';
            moduleSelector.className = 'module-selector';
            
            // Insert between header and input-section
            const inputSection = container.querySelector('.input-section');
            container.insertBefore(moduleSelector, inputSection);
        }
        
        const moduleSelector = document.getElementById('moduleSelector');
        moduleSelector.innerHTML = `
            <div class="glass-card">
                <h3>🎓 Learning Modules</h3>
                <div class="modules-grid">
                    ${MODULES.map(module => {
                        const isActive = module.id === this.moduleManager.currentModule;
                        const isCompleted = this.moduleManager.isModuleCompleted(module.id);
                        const isUnlocked = this.moduleManager.isModuleUnlocked(module.id);
                        const score = this.moduleManager.getModuleScore(module.id);
                        
                        let moduleClass = 'module-card';
                        if (isActive) moduleClass += ' active';
                        if (isUnlocked) moduleClass += ' unlocked';
                        if (!isUnlocked) moduleClass += ' locked';
                        if (isCompleted) moduleClass += ' completed';
                        
                        let icon = '🔒'; // Default locked
                        if (isCompleted) icon = '✅';
                        else if (isActive) icon = '🎯';
                        else if (isUnlocked) icon = '🔓';
                        
                        return `
                            <div class="${moduleClass}" data-module-id="${module.id}">
                                <div class="module-icon">${icon}</div>
                                <div class="module-content">
                                    <h4>Module ${module.id}</h4>
                                    <p>${module.title}</p>
                                    <span class="difficulty ${module.difficulty.toLowerCase()}">${module.difficulty}</span>
                                    ${score > 0 ? `<div class="module-score">Best: ${score.toFixed(1)}%</div>` : ''}
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
        
        // Add click listeners for unlocked modules only
        moduleSelector.querySelectorAll('.module-card.unlocked').forEach(card => {
            card.addEventListener('click', () => {
                const moduleId = parseInt(card.dataset.moduleId);
                this.switchModule(moduleId);
            });
        });
        
        // Add tooltips for locked modules
        moduleSelector.querySelectorAll('.module-card.locked').forEach(card => {
            card.style.cursor = 'not-allowed';
            card.title = 'Complete the previous module to unlock this one';
        });
        
        // Update the current module display positioning after moduleSelector is created
        const currentModule = this.moduleManager.getCurrentModule();
        this.updateModuleDisplay(currentModule);
    }

    switchModule(moduleId) {
        if (this.moduleManager.isModuleUnlocked(moduleId)) {
            this.moduleManager.currentModule = moduleId;
            const module = this.moduleManager.getCurrentModule();
            this.updateModuleDisplay(module);
            this.updateModuleSelector();
            
            // Clear any previous generation
            const imageResult = document.getElementById('imageResult');
            const emptyState = document.getElementById('emptyState');
            const comparisonSection = document.getElementById('comparisonSection');
            
            imageResult.style.display = 'none';
            emptyState.style.display = 'block';
            if (comparisonSection) comparisonSection.style.display = 'none';
            
            UINotifications.show(`Switched to Module ${moduleId}: ${module.title}`, 'success');
        }
    }

    /**
     * Runs comparison and displays results in the main result area
     * @param {HTMLImageElement} generatedImage - The AI-generated image from user's prompt
     */
    async runComparisonInResult(generatedImage) {
        const currentModule = this.moduleManager.getCurrentModule();
        
        try {
            // Load the target image from current module
            const targetImage = new Image();
            targetImage.crossOrigin = 'anonymous';
            targetImage.src = currentModule.image;
            
            // Ensure target image is fully loaded before comparison
            await this.imageComparator.ensureImageLoaded(targetImage);
            
            // Update the target image in the result grid
            const resultTargetImage = document.getElementById('resultTargetImage');
            if (resultTargetImage) {
                resultTargetImage.src = targetImage.src;
            }
            
            // Run MS‑SSIM comparison
            const result = await this.imageComparator.compareImages(generatedImage, targetImage);
            
            // Update the difference canvas in the result grid
            const resultDiffCanvas = document.getElementById('resultDiffCanvas');
            if (resultDiffCanvas && result.diffCanvas) {
                const ctx = resultDiffCanvas.getContext('2d');
                ctx.clearRect(0, 0, resultDiffCanvas.width, resultDiffCanvas.height);
                ctx.drawImage(result.diffCanvas, 0, 0, resultDiffCanvas.width, resultDiffCanvas.height);
            }
            
            // Update the stats in the result grid
            const similarityElement = document.getElementById('resultSimilarity');
            const matchScoreElement = document.getElementById('resultMatchScore');
            
            if (similarityElement) {
                similarityElement.textContent = `${result.similarity.toFixed(1)}%`;
                similarityElement.style.color = result.similarity >= 70 ? '#22c55e' : result.similarity >= 50 ? '#f59e0b' : '#ef4444';
            }
            
            if (matchScoreElement) {
                matchScoreElement.textContent = `${result.diffPixels.toLocaleString()} different pixels`;
            }
            
            // Check if module is completed (80%+ similarity)
            const moduleCompleted = this.moduleManager.checkModuleCompletion(currentModule.id, result.similarity);
            
            // Update action buttons based on similarity
            this.updateActionButtons(result.similarity);
            
            // Update success message with comparison results
            const successMessage = document.querySelector('.success-message p');
            if (successMessage) {
                if (moduleCompleted) {
                    successMessage.textContent = `🎉 Excellent! ${result.similarity.toFixed(1)}% similarity - Module completed!`;
                } else if (result.similarity >= 70) {
                    successMessage.textContent = `Great work! ${result.similarity.toFixed(1)}% similarity. Almost there!`;
                } else {
                    successMessage.textContent = `Image generated! ${result.similarity.toFixed(1)}% similarity. Keep trying!`;
                }
            }
            
            // Update module selector to reflect completion status
            this.updateModuleSelector();
            
        } catch (error) {
            console.error('Failed to run comparison in result:', error);
            // Update UI to show error state
            const similarityElement = document.getElementById('resultSimilarity');
            const matchScoreElement = document.getElementById('resultMatchScore');
            
            if (similarityElement) similarityElement.textContent = 'Error';
            if (matchScoreElement) matchScoreElement.textContent = 'Error';
            
            // Update success message to show error
            const successMessage = document.querySelector('.success-message p');
            if (successMessage) {
                successMessage.textContent = 'Image generated successfully! (Comparison failed)';
            }
        }
    }

    /**
     * Initiates image comparison using MS‑SSIM (ssim.js)
     * This function handles the comparison between user-generated and target images
     * @param {HTMLImageElement} generatedImage - The AI-generated image from user's prompt
     */
    async showComparisonSection(generatedImage) {
        const currentModule = this.moduleManager.getCurrentModule();
        
        try {
            // Show loading indication
            UINotifications.show('🔄 Preparing image comparison with MS‑SSIM...', 'info', 2000);
            
            // Load the target image from current module
            const targetImage = new Image();
            targetImage.crossOrigin = 'anonymous'; // Enable CORS for image loading
            targetImage.src = currentModule.image;
            
            // Ensure target image is fully loaded before comparison
            await this.imageComparator.ensureImageLoaded(targetImage);
            console.log('✅ Target image loaded successfully');
            
            /**
             * MS‑SSIM COMPARISON EXECUTION
             * This is where the magic happens - the ImageComparator uses MS‑SSIM
             * to perform perceptual similarity analysis between images
             */
            UINotifications.show('🔍 Running MS‑SSIM comparison (ssim.js)...', 'info', 2000);
            const result = await this.imageComparator.compareImages(generatedImage, targetImage);
            
            // Display the comprehensive comparison results to the user
            this.displayComparisonResults(generatedImage, targetImage, result);
            
        } catch (error) {
            console.error('❌ MS‑SSIM comparison error:', error);
            
            // Provide more specific error messages
            let errorMessage = 'Failed to compare images using MS‑SSIM (ssim.js).';
            if (error.message.includes('internet connection') || error.message.includes('ssim.js')) {
                errorMessage = 'Could not load ssim.js library. Please check your internet connection.';
            } else if (error.message.includes('Failed to load image')) {
                errorMessage = 'Failed to load images for comparison. Please try again.';
            }
            
            UINotifications.show(errorMessage, 'error', 5000);
        }
    }

    displayComparisonResults(generatedImage, targetImage, result) {
        let comparisonSection = document.getElementById('comparisonSection');
        if (!comparisonSection) {
            this.createComparisonSection();
            comparisonSection = document.getElementById('comparisonSection');
        }
        
        comparisonSection.style.display = 'block';
        comparisonSection.scrollIntoView({ behavior: 'smooth' });
        
        // Small delay to ensure DOM is updated
        setTimeout(() => {
            // Update images in the comparison section
            const generatedImageElement = document.getElementById('generatedImageComparison');
            const referenceImageElement = document.getElementById('referenceImage');
            const diffCanvas = document.getElementById('diffCanvas');
            
            if (generatedImageElement && referenceImageElement && diffCanvas) {
                generatedImageElement.src = generatedImage.src;
                referenceImageElement.src = targetImage.src;
                
                /**
                 * MS-SSIM DIFF VISUALIZATION
                 * We synthesize a red-highlight diff map (result.diffCanvas) based on per-pixel color differences.
                 * MS-SSIM (ssim.js) provides the perceptual similarity score; this canvas helps visualize differences.
                 */
                const ctx = diffCanvas.getContext('2d');
                ctx.clearRect(0, 0, diffCanvas.width, diffCanvas.height);
                ctx.drawImage(result.diffCanvas, 0, 0);
                
                /**
                 * MS-SSIM / diff statistics:
                 * - diffPixels: Count of pixels with color distance above threshold
                 * - similarity: Percentage derived from MS-SSIM (0-100)
                 * - matchScore: Overall match score (0-100) derived from MS-SSIM
                 */
                const diffPixelCountElement = document.getElementById('diffPixelCount');
                const similarityPercentageElement = document.getElementById('similarityPercentage');
                const matchScoreElement = document.getElementById('matchScore');
                
                if (diffPixelCountElement) diffPixelCountElement.textContent = result.diffPixels.toLocaleString();
                if (similarityPercentageElement) similarityPercentageElement.textContent = `${result.similarity}%`;
                if (matchScoreElement) matchScoreElement.textContent = `${result.matchScore}/100`;
                
                // Update feedback message
                const feedbackMessageElement = document.getElementById('feedbackMessage');
                const feedbackIconElement = document.querySelector('.feedback-icon');
                
                let message = '';
                let icon = '';
                
                if (result.similarity > 90) {
                    message = `🎯 Outstanding! Your image is ${result.similarity}% similar to the target. You've mastered this prompt!`;
                    icon = '🎯';
                    UINotifications.show(`🎯 Excellent! Images are nearly identical (${result.similarity}% match)`, 'success');
                } else if (result.similarity > 80) {
                    message = `✨ Excellent work! ${result.similarity}% similarity achieved. Very close to the target image.`;
                    icon = '✨';
                    UINotifications.show(`✨ Very good! Images are very similar (${result.similarity}% match)`, 'success');
                } else if (result.similarity > 60) {
                    message = `👍 Good progress! You reached ${result.similarity}% similarity. Try refining your prompt for even better results.`;
                    icon = '👍';
                    UINotifications.show(`👍 Good progress! Images have good similarity (${result.similarity}% match)`, 'success');
                } else if (result.similarity > 40) {
                    message = `📈 Getting there! ${result.similarity}% similarity. Consider adding more specific details to your prompt.`;
                    icon = '📈';
                    UINotifications.show(`📈 Getting closer! Images have moderate similarity (${result.similarity}% match)`, 'info');
                } else {
                    message = `🎨 Keep practicing! ${result.similarity}% similarity. Try studying the target image and using more descriptive words.`;
                    icon = '🎨';
                    UINotifications.show(`🎨 Keep practicing! Try to match the target image more closely (${result.similarity}% match)`, 'info');
                }
                
                if (feedbackMessageElement) feedbackMessageElement.textContent = message;
                if (feedbackIconElement) feedbackIconElement.textContent = icon;
                
                // Add animation to stats
                const statValues = document.querySelectorAll('.stat-value');
                statValues.forEach((stat, index) => {
                    stat.style.animation = 'none';
                    setTimeout(() => {
                        stat.style.animation = 'countUp 0.8s ease-out';
                    }, index * 100);
                });
                
                console.log(`🔍 MS-SSIM Analysis Complete: ${result.similarity}% similarity, ${result.diffPixels} different pixels`);
            } else {
                console.error('❌ Could not find comparison section elements');
                UINotifications.show('Error displaying comparison results', 'error');
            }
        }, 100);
    }

    createComparisonSection() {
        const container = document.querySelector('.container');
        const comparisonSection = document.createElement('div');
        comparisonSection.id = 'comparisonSection';
        comparisonSection.className = 'comparison-section';
        comparisonSection.style.display = 'none';
        
        comparisonSection.innerHTML = `
            <div class="glass-card">
                <div class="comparison-header">
                    <h3>🔍 MS‑SSIM Image Analysis</h3>
                    <p>Perceptual similarity analysis powered by ssim.js (MS‑SSIM)</p>
                </div>
                
                <div class="comparison-content">
                    <div class="image-grid">
                        <div class="image-container">
                            <h4>🎯 Target Image</h4>
                            <img id="referenceImage" src="" alt="Target Image" />
                            <small>This is what you're trying to recreate</small>
                        </div>
                        
                        <div class="image-container">
                            <h4>🎨 Your Creation</h4>
                            <img id="generatedImageComparison" src="" alt="Generated Image" />
                            <small>Your AI-generated image</small>
                        </div>
                        
                        <div class="image-container">
                            <h4>🔍 Difference Map</h4>
                            <canvas id="diffCanvas" width="512" height="512"></canvas>
                            <small>Red areas show differences</small>
                        </div>
                    </div>
                    
                    <div class="comparison-stats">
                        <div class="stat-card">
                            <div class="stat-icon">📊</div>
                            <div class="stat-content">
                                <span class="stat-label">Different Pixels</span>
                                <span class="stat-value" id="diffPixelCount">-</span>
                            </div>
                        </div>
                        
                        <div class="stat-card">
                            <div class="stat-icon">📏</div>
                            <div class="stat-content">
                                <span class="stat-label">Similarity</span>
                                <span class="stat-value" id="similarityPercentage">-</span>
                            </div>
                        </div>
                        
                        <div class="stat-card">
                            <div class="stat-icon">🎯</div>
                            <div class="stat-content">
                                <span class="stat-label">Match Score</span>
                                <span class="stat-value" id="matchScore">-</span>
                            </div>
                        </div>
                        
                        <div class="stat-card">
                            <div class="stat-icon">⚙️</div>
                            <div class="stat-content">
                                <span class="stat-label">Powered by</span>
                                <span class="stat-value" id="comparisonMethod">MS‑SSIM (ssim.js)</span>
                            </div>
                        </div>
                    </div>

                    <div class="comparison-feedback" id="comparisonFeedback">
                        <div class="feedback-content">
                            <div class="feedback-icon">🎯</div>
                            <div class="feedback-text">
                                <h4>Analysis Results</h4>
                                <p id="feedbackMessage">Comparison in progress...</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        container.appendChild(comparisonSection);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.aiImageGenerator = new AIImageGenerator();
});
