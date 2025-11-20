const StorageManager = {
    KEYS: {
        MASTER_SALT: 'master_salt',
        MASTER_HASH: 'master_hash',
        VAULT: 'vault'
    },
    
    hasMasterPassword() {
        return localStorage.getItem(this.KEYS.MASTER_HASH) !== null;
    },
    
    async createMasterPassword(password) {
        const salt = await CryptoManager.generateSalt();
        const hash = await CryptoManager.createMasterHash(password, salt);
        
        localStorage.setItem(this.KEYS.MASTER_SALT, salt);
        localStorage.setItem(this.KEYS.MASTER_HASH, hash);
        localStorage.setItem(this.KEYS.VAULT, JSON.stringify([]));
        
        return true;
    },
    
    async verifyMasterPassword(password) {
        const salt = localStorage.getItem(this.KEYS.MASTER_SALT);
        const storedHash = localStorage.getItem(this.KEYS.MASTER_HASH);
        
        const hash = await CryptoManager.createMasterHash(password, salt);
        
        return hash === storedHash;
    },
    
    getSalt() {
        return localStorage.getItem(this.KEYS.MASTER_SALT);
    },
    
    async saveVaultItem(item, masterPassword) {
        const salt = this.getSalt();
        const vault = await this.getVault(masterPassword);
        
        if (item.id) {
            const index = vault.findIndex(v => v.id === item.id);
            if (index !== -1) {
                vault[index] = item;
            }
        } else {
            item.id = Date.now().toString();
            vault.push(item);
        }
        
        const encrypted = await CryptoManager.encrypt(vault, masterPassword, salt);
        localStorage.setItem(this.KEYS.VAULT, JSON.stringify([encrypted]));
        
        return item;
    },
    
    async getVault(masterPassword) {
        const salt = this.getSalt();
        const encryptedVault = JSON.parse(localStorage.getItem(this.KEYS.VAULT) || '[]');
        
        if (encryptedVault.length === 0) {
            return [];
        }
        
        try {
            const decrypted = await CryptoManager.decrypt(encryptedVault[0], masterPassword, salt);
            return decrypted;
        } catch (e) {
            throw new Error('Erro ao descriptografar cofre');
        }
    },
    
    async deleteVaultItem(id, masterPassword) {
        const vault = await this.getVault(masterPassword);
        const filtered = vault.filter(item => item.id !== id);
        
        const salt = this.getSalt();
        const encrypted = await CryptoManager.encrypt(filtered, masterPassword, salt);
        localStorage.setItem(this.KEYS.VAULT, JSON.stringify([encrypted]));
    },
    
    resetVault() {
        localStorage.removeItem(this.KEYS.MASTER_SALT);
        localStorage.removeItem(this.KEYS.MASTER_HASH);
        localStorage.removeItem(this.KEYS.VAULT);
    },
    
    exportBackup() {
        const backup = {
            master_salt: localStorage.getItem(this.KEYS.MASTER_SALT),
            master_hash: localStorage.getItem(this.KEYS.MASTER_HASH),
            vault: localStorage.getItem(this.KEYS.VAULT)
        };
        
        const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cofre-backup-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    },
    
    importBackup(file, callback) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const backup = JSON.parse(e.target.result);
                
                if (backup.master_salt && backup.master_hash && backup.vault) {
                    localStorage.setItem(this.KEYS.MASTER_SALT, backup.master_salt);
                    localStorage.setItem(this.KEYS.MASTER_HASH, backup.master_hash);
                    localStorage.setItem(this.KEYS.VAULT, backup.vault);
                    callback(true);
                } else {
                    callback(false);
                }
            } catch (e) {
                callback(false);
            }
        };
        reader.readAsText(file);
    }
};
