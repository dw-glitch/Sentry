UIManager.setupEventListeners = function() {
    // Tela de criação
    document.getElementById('create-master-password').addEventListener('input', (e) => {
        UIManager.updatePasswordStrength(e.target.value, 'strength-fill', 'strength-text');
    });
    
    document.getElementById('btn-create-vault').addEventListener('click', async () => {
        const password = document.getElementById('create-master-password').value;
        const confirm = document.getElementById('create-master-confirm').value;
        
        UIManager.clearError('create-error');
        
        if (password.length < 8) {
            UIManager.showError('create-error', 'A senha deve ter no mínimo 8 caracteres');
            return;
        }
        
        if (password !== confirm) {
            UIManager.showError('create-error', 'As senhas não coincidem');
            return;
        }
        
        await StorageManager.createMasterPassword(password);
        UIManager.showToast('✅ Cofre criado com sucesso!');
        UIManager.showScreen('login');
        
        document.getElementById('create-master-password').value = '';
        document.getElementById('create-master-confirm').value = '';
    });
    
    // Tela de login
    document.getElementById('btn-login').addEventListener('click', async () => {
        const password = document.getElementById('login-password').value;
        
        UIManager.clearError('login-error');
        
        const valid = await StorageManager.verifyMasterPassword(password);
        
        if (valid) {
            UIManager.currentMasterPassword = password;
            UIManager.showScreen('vault');
            UIManager.renderVaultList();
            document.getElementById('login-password').value = '';
        } else {
            UIManager.showError('login-error', '❌ Senha incorreta');
        }
    });
    
    document.getElementById('login-password').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('btn-login').click();
        }
    });
    
    document.getElementById('btn-reset-vault').addEventListener('click', () => {
        if (confirm('⚠️ ATENÇÃO: Isso apagará TODAS as suas senhas. Tem certeza?')) {
            StorageManager.resetVault();
            UIManager.showToast('Cofre resetado');
            UIManager.showScreen('create-master');
        }
    });
    
    // Tela do cofre
    document.getElementById('btn-add-password').addEventListener('click', () => {
        UIManager.currentEditId = null;
        document.getElementById('edit-title').textContent = 'Adicionar Senha';
        document.getElementById('edit-service').value = '';
        document.getElementById('edit-login').value = '';
        document.getElementById('edit-password').value = '';
        document.getElementById('edit-notes').value = '';
        UIManager.showScreen('edit');
    });
    
    document.getElementById('btn-generate').addEventListener('click', () => {
        UIManager.generatePassword();
        document.getElementById('generator-modal').classList.remove('hidden');
    });
    
    document.getElementById('btn-lock').addEventListener('click', () => {
        UIManager.lockVault();
    });
    
    document.getElementById('btn-export').addEventListener('click', () => {
        StorageManager.exportBackup();
        UIManager.showToast('✅ Backup exportado');
    });
    
    document.getElementById('search-input').addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        document.querySelectorAll('.vault-item').forEach(item => {
            const service = item.querySelector('.vault-item-title').textContent.toLowerCase();
            const login = item.querySelector('.vault-item-login').textContent.toLowerCase();
            
            if (service.includes(query) || login.includes(query)) {
                item.style.display = 'block';
            } else {
                item.style.display = 'none';
            }
        });
    });
    
    // Tela de edição
    document.getElementById('btn-back-vault').addEventListener('click', () => {
        UIManager.showScreen('vault');
    });
    
    document.getElementById('btn-toggle-edit-password').addEventListener('click', () => {
        const input = document.getElementById('edit-password');
        input.type = input.type === 'password' ? 'text' : 'password';
    });
    
    document.getElementById('btn-generate-in-edit').addEventListener('click', () => {
        UIManager.generatePassword();
        document.getElementById('generator-modal').classList.remove('hidden');
    });
    
    document.getElementById('btn-save-password').addEventListener('click', async () => {
        const service = document.getElementById('edit-service').value.trim();
        const login = document.getElementById('edit-login').value.trim();
        const password = document.getElementById('edit-password').value;
        const notes = document.getElementById('edit-notes').value.trim();
        
        UIManager.clearError('edit-error');
        
        if (!service || !login || !password) {
            UIManager.showError('edit-error', 'Preencha todos os campos obrigatórios');
            return;
        }
        
        const item = {
            service,
            login,
            password,
            notes
        };
        
        if (UIManager.currentEditId) {
            item.id = UIManager.currentEditId;
        }
        
        await StorageManager.saveVaultItem(item, UIManager.currentMasterPassword);
        UIManager.showToast('✅ Senha salva com sucesso!');
        UIManager.showScreen('vault');
        UIManager.renderVaultList();
    });
    
    // Modal de geração
    document.getElementById('btn-close-generator').addEventListener('click', () => {
        document.getElementById('generator-modal').classList.add('hidden');
    });
    
    document.getElementById('btn-regenerate').addEventListener('click', () => {
        UIManager.generatePassword();
    });
    
    document.getElementById('btn-copy-generated').addEventListener('click', async () => {
        const password = document.getElementById('generated-password').value;
        await navigator.clipboard.writeText(password);
        UIManager.showToast('✅ Senha copiada!');
        
        if (UIManager.currentScreen === 'edit') {
            document.getElementById('edit-password').value = password;
            document.getElementById('generator-modal').classList.add('hidden');
        }
    });
    
    document.getElementById('length-slider').addEventListener('input', (e) => {
        document.getElementById('length-value').textContent = e.target.value;
        UIManager.generatePassword();
    });
    
    ['opt-uppercase', 'opt-lowercase', 'opt-numbers', 'opt-symbols'].forEach(id => {
        document.getElementById(id).addEventListener('change', () => {
            UIManager.generatePassword();
        });
    });
};

document.addEventListener('DOMContentLoaded', () => {
    UIManager.init();
});
