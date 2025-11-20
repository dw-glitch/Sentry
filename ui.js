const UIManager = {
    currentScreen: null,
    currentMasterPassword: null,
    autoLockTimer: null,
    currentEditId: null,
    
    init() {
        this.setupEventListeners();
        this.checkInitialState();
        this.startAutoLockTimer();
    },
    
    checkInitialState() {
        if (StorageManager.hasMasterPassword()) {
            this.showScreen('login');
        } else {
            this.showScreen('create-master');
        }
    },
    
    showScreen(screenName) {
        document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
        document.getElementById(`screen-${screenName}`).classList.remove('hidden');
        this.currentScreen = screenName;
    },
    
    showToast(message, duration = 3000) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.remove('hidden');
        
        setTimeout(() => {
            toast.classList.add('hidden');
        }, duration);
    },
    
    showError(elementId, message) {
        document.getElementById(elementId).textContent = message;
    },
    
    clearError(elementId) {
        document.getElementById(elementId).textContent = '';
    },
    
    updatePasswordStrength(password, fillId, textId) {
        const strength = CryptoManager.calculatePasswordStrength(password);
        const label = CryptoManager.getStrengthLabel(strength);
        
        const fill = document.getElementById(fillId);
        const text = document.getElementById(textId);
        
        fill.style.width = strength + '%';
        fill.style.background = label.color;
        text.textContent = label.text;
        text.style.color = label.color;
    },
    
    async renderVaultList() {
        const list = document.getElementById('vault-list');
        
        try {
            const vault = await StorageManager.getVault(this.currentMasterPassword);
            
            if (vault.length === 0) {
                list.innerHTML = `
                    <div class="empty-state">
                        <p>Nenhuma senha salva ainda</p>
                        <p class="subtitle">Adicione sua primeira senha</p>
                    </div>
                `;
                return;
            }
            
            list.innerHTML = vault.map(item => `
                <div class="vault-item" data-id="${item.id}">
                    <div class="vault-item-header">
                        <div class="vault-item-title">${this.escapeHtml(item.service)}</div>
                    </div>
                    <div class="vault-item-login">${this.escapeHtml(item.login)}</div>
                    <div class="vault-item-password">
                        <input type="password" value="${this.escapeHtml(item.password)}" readonly>
                        <button class="btn-icon btn-show-password">👁️</button>
                    </div>
                    ${item.notes ? `<div style="color: var(--text-dim); font-size: 0.85rem; margin-bottom: 10px;">${this.escapeHtml(item.notes)}</div>` : ''}
                    <div class="vault-item-actions">
                        <button class="btn btn-secondary btn-copy-password">📋 Copiar</button>
                        <button class="btn btn-secondary btn-edit-password">✏️ Editar</button>
                        <button class="btn btn-secondary btn-delete-password">🗑️ Excluir</button>
                    </div>
                </div>
            `).join('');
            
            this.attachVaultItemListeners();
        } catch (e) {
            this.showToast('Erro ao carregar senhas');
        }
    },
    
    attachVaultItemListeners() {
        document.querySelectorAll('.btn-show-password').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const input = e.target.previousElementSibling;
                input.type = input.type === 'password' ? 'text' : 'password';
                e.target.textContent = input.type === 'password' ? '👁️' : '🙈';
            });
        });
        
        document.querySelectorAll('.btn-copy-password').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const item = e.target.closest('.vault-item');
                const input = item.querySelector('input');
                
                try {
                    await navigator.clipboard.writeText(input.value);
                    this.showToast('✅ Senha copiada!');
                    
                    setTimeout(async () => {
                        await navigator.clipboard.writeText('');
                    }, 10000);
                } catch (e) {
                    this.showToast('Erro ao copiar');
                }
            });
        });
        
        document.querySelectorAll('.btn-edit-password').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const item = e.target.closest('.vault-item');
                const id = item.dataset.id;
                
                const vault = await StorageManager.getVault(this.currentMasterPassword);
                const password = vault.find(p => p.id === id);
                
                this.currentEditId = id;
                document.getElementById('edit-title').textContent = 'Editar Senha';
                document.getElementById('edit-service').value = password.service;
                document.getElementById('edit-login').value = password.login;
                document.getElementById('edit-password').value = password.password;
                document.getElementById('edit-notes').value = password.notes || '';
                
                this.showScreen('edit');
            });
        });
        
        document.querySelectorAll('.btn-delete-password').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                if (!confirm('Tem certeza que deseja excluir esta senha?')) return;
                
                const item = e.target.closest('.vault-item');
                const id = item.dataset.id;
                
                await StorageManager.deleteVaultItem(id, this.currentMasterPassword);
                this.showToast('✅ Senha excluída');
                this.renderVaultList();
            });
        });
    },
    
    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    },
    
    generatePassword() {
        const length = parseInt(document.getElementById('length-slider').value);
        const options = {
            uppercase: document.getElementById('opt-uppercase').checked,
            lowercase: document.getElementById('opt-lowercase').checked,
            numbers: document.getElementById('opt-numbers').checked,
            symbols: document.getElementById('opt-symbols').checked
        };
        
        const password = CryptoManager.generateSecurePassword(length, options);
        document.getElementById('generated-password').value = password;
        
        this.updatePasswordStrength(password, 'gen-strength-fill', 'gen-strength-text');
    },
    
    startAutoLockTimer() {
        const resetTimer = () => {
            clearTimeout(this.autoLockTimer);
            
            if (this.currentMasterPassword) {
                this.autoLockTimer = setTimeout(() => {
                    this.lockVault();
                }, 5 * 60 * 1000);
            }
        };
        
        ['mousedown', 'keypress', 'scroll', 'touchstart'].forEach(event => {
            document.addEventListener(event, resetTimer);
        });
        
        resetTimer();
    },
    
    lockVault() {
        this.currentMasterPassword = null;
        this.showScreen('login');
        this.showToast('🔒 Cofre bloqueado por inatividade');
    },
    
    setupEventListeners() {
        // ...existing code...
    }
};