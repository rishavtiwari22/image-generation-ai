// Module configuration for the AI Image Generator learning system
export const MODULES = [
    {
        id: 1,
        title: "Horse Portrait",
        image: "image/horse.jpg",
        targetPrompt: "A majestic brown horse standing in a field with flowing mane",
        description: "Practice creating realistic animal portraits",
        difficulty: "Beginner",
        hints: [
            "Focus on the animal type and main features",
            "Describe the setting or background",
            "Mention distinctive characteristics like mane or color"
        ]
    },
    {
        id: 2,
        title: "Owl Wisdom",
        image: "image/oul.jpg",
        targetPrompt: "A wise owl perched on a branch with detailed feathers and bright eyes",
        description: "Master detailed wildlife photography prompts",
        difficulty: "Beginner",
        hints: [
            "Include the bird's posture and position",
            "Describe key features like eyes and feathers",
            "Add environmental context"
        ]
    },
    {
        id: 3,
        title: "Fantasy Landscape",
        image: "image/fantasy.jpg",
        targetPrompt: "A mystical fantasy landscape with floating islands and magical waterfalls",
        description: "Create imaginative fantasy scenes",
        difficulty: "Intermediate",
        hints: [
            "Use fantasy and mystical keywords",
            "Describe impossible or magical elements",
            "Include atmospheric details"
        ]
    },
    {
        id: 4,
        title: "Futuristic City",
        image: "image/city.jpg",
        targetPrompt: "A futuristic cyberpunk city at night with neon lights and flying cars",
        description: "Design sci-fi urban environments",
        difficulty: "Intermediate",
        hints: [
            "Mention the time period and style",
            "Include lighting and atmosphere",
            "Add technological elements"
        ]
    },
    {
        id: 5,
        title: "Portrait Art",
        image: "image/portrait.jpg",
        targetPrompt: "A detailed digital portrait of a person with dramatic lighting and artistic style",
        description: "Master human portrait generation",
        difficulty: "Advanced",
        hints: [
            "Focus on lighting and mood",
            "Specify artistic style or technique",
            "Describe facial features and expression"
        ]
    },
    {
        id: 6,
        title: "Abstract Art",
        image: "image/abstract.jpg",
        targetPrompt: "An abstract modern art piece with flowing colors and geometric shapes",
        description: "Create non-representational artistic works",
        difficulty: "Advanced",
        hints: [
            "Use abstract and artistic terminology",
            "Describe colors and patterns",
            "Mention artistic movement or style"
        ]
    }
];

export class ModuleManager {
    constructor() {
        this.currentModule = 1;
        this.completedModules = this.loadProgress();
        this.moduleScores = this.loadScores();
        this.userProgress = {
            attempts: 0,
            bestScore: 0,
            hints_used: 0
        };
    }

    loadProgress() {
        const saved = localStorage.getItem('ai_generator_progress');
        return saved ? JSON.parse(saved) : [];
    }

    loadScores() {
        const saved = localStorage.getItem('ai_generator_scores');
        return saved ? JSON.parse(saved) : {};
    }

    saveProgress() {
        localStorage.setItem('ai_generator_progress', JSON.stringify(this.completedModules));
    }

    saveScores() {
        localStorage.setItem('ai_generator_scores', JSON.stringify(this.moduleScores));
    }

    getCurrentModule() {
        return MODULES.find(module => module.id === this.currentModule);
    }

    isModuleUnlocked(moduleId) {
        return moduleId === 1 || this.completedModules.includes(moduleId - 1);
    }

    isModuleCompleted(moduleId) {
        return this.completedModules.includes(moduleId);
    }

    getModuleScore(moduleId) {
        return this.moduleScores[moduleId] || 0;
    }

    // Check if user achieved the required similarity to complete module
    checkModuleCompletion(moduleId, similarity) {
        const REQUIRED_SIMILARITY = 80; // 80% required to complete module
        
        // Update best score for this module
        if (!this.moduleScores[moduleId] || similarity > this.moduleScores[moduleId]) {
            this.moduleScores[moduleId] = similarity;
            this.saveScores();
        }

        // Complete module if similarity is 80% or higher
        if (similarity >= REQUIRED_SIMILARITY && !this.completedModules.includes(moduleId)) {
            this.completedModules.push(moduleId);
            this.saveProgress();
            
            // Auto-advance to next module if available
            if (moduleId < MODULES.length && this.currentModule === moduleId) {
                this.currentModule = moduleId + 1;
            }
            
            return true; // Module completed
        }
        
        return false; // Module not completed yet
    }

    completeModule(moduleId, score) {
        if (!this.completedModules.includes(moduleId)) {
            this.completedModules.push(moduleId);
            this.saveProgress();
        }
        
        // Unlock next module if available
        if (moduleId < MODULES.length) {
            this.currentModule = moduleId + 1;
        }
    }

}
