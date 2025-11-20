const CryptoManager = {
    ITERATIONS: 150000,
    
    async generateSalt() {
        const salt = window.crypto.getRandomValues(new Uint8Array(16));
        return this.arrayBufferToBase64(salt);
    },
    
    async deriveKey(password, salt) {
        const enc = new TextEncoder();
        const keyMaterial = await window.crypto.subtle.importKey(
            'raw',
            enc.encode(password),
            'PBKDF2',
            false,
            ['deriveBits', 'deriveKey']
        );
        
        const saltBuffer = this.base64ToArrayBuffer(salt);
        
        return window.crypto.subtle.deriveKey(
            {
                name: 'PBKDF2',
                salt: saltBuffer,
                iterations: this.ITERATIONS,
                hash: 'SHA-256'
            },
            keyMaterial,
            { name: 'AES-GCM', length: 256 },
            true,
            ['encrypt', 'decrypt']
        );
    },
    
    async createMasterHash(password, salt) {
        const key = await this.deriveKey(password, salt);
        const exported = await window.crypto.subtle.exportKey('raw', key);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', exported);
        return this.arrayBufferToBase64(hashBuffer);
    },
    
    async encrypt(data, password, salt) {
        const key = await this.deriveKey(password, salt);
        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const enc = new TextEncoder();
        
        const encrypted = await window.crypto.subtle.encrypt(
            { name: 'AES-GCM', iv: iv },
            key,
            enc.encode(JSON.stringify(data))
        );
        
        return {
            iv: this.arrayBufferToBase64(iv),
            data: this.arrayBufferToBase64(encrypted)
        };
    },
    
    async decrypt(encryptedObj, password, salt) {
        const key = await this.deriveKey(password, salt);
        const iv = this.base64ToArrayBuffer(encryptedObj.iv);
        const data = this.base64ToArrayBuffer(encryptedObj.data);
        
        try {
            const decrypted = await window.crypto.subtle.decrypt(
                { name: 'AES-GCM', iv: iv },
                key,
                data
            );
            
            const dec = new TextDecoder();
            return JSON.parse(dec.decode(decrypted));
        } catch (e) {
            throw new Error('Falha ao descriptografar');
        }
    },
    
    arrayBufferToBase64(buffer) {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    },
    
    base64ToArrayBuffer(base64) {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes.buffer;
    },
    
    generateSecurePassword(length, options) {
        const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const lowercase = 'abcdefghijklmnopqrstuvwxyz';
        const numbers = '0123456789';
        const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';
        
        let chars = '';
        if (options.uppercase) chars += uppercase;
        if (options.lowercase) chars += lowercase;
        if (options.numbers) chars += numbers;
        if (options.symbols) chars += symbols;
        
        if (chars.length === 0) chars = lowercase;
        
        const randomValues = new Uint8Array(length);
        window.crypto.getRandomValues(randomValues);
        
        let password = '';
        for (let i = 0; i < length; i++) {
            password += chars[randomValues[i] % chars.length];
        }
        
        return password;
    },
    
    calculatePasswordStrength(password) {
        let strength = 0;
        
        if (password.length >= 8) strength += 20;
        if (password.length >= 12) strength += 20;
        if (password.length >= 16) strength += 10;
        
        if (/[a-z]/.test(password)) strength += 15;
        if (/[A-Z]/.test(password)) strength += 15;
        if (/[0-9]/.test(password)) strength += 10;
        if (/[^a-zA-Z0-9]/.test(password)) strength += 10;
        
        return Math.min(strength, 100);
    },
    
    getStrengthLabel(strength) {
        if (strength < 30) return { text: 'Fraca', color: '#FF4757' };
        if (strength < 60) return { text: 'Média', color: '#FFA502' };
        if (strength < 80) return { text: 'Boa', color: '#26DE81' };
        return { text: 'Forte', color: '#00E0B8' };
    }
};
