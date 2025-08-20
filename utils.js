// API management utilities
export class APIManager {
    constructor() {
        this.API_URL = 'https://clipdrop-api.co/text-to-image/v1';
        this.apiKey = this.loadApiKey();
    }

    loadApiKey() {
        return localStorage.getItem('clipdrop_api_key') || '';
    }

    saveApiKey(key) {
        this.apiKey = key;
        localStorage.setItem('clipdrop_api_key', key);
    }

    deleteApiKey() {
        this.apiKey = '';
        localStorage.removeItem('clipdrop_api_key');
    }

    hasApiKey() {
        return !!this.apiKey;
    }

    async generateImage(prompt) {
        if (!this.apiKey) {
            throw new Error('API key is required');
        }

        const formData = new FormData();
        formData.append('prompt', prompt);

        const response = await fetch(this.API_URL, {
            method: 'POST',
            headers: {
                'x-api-key': this.apiKey,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`API Error: ${response.status} - ${errorText}`);
        }

        const blob = await response.blob();
        return blob;
    }
}

export class UINotifications {
    static show(message, type = 'success', duration = 3000) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <span class="notification-icon">${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
            <span>${message}</span>
        `;
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => notification.classList.add('show'), 100);
        
        // Remove after duration
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, duration);
    }
}
