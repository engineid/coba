// Konfigurasi
const CONFIG = {
    // Ganti dengan URL Google Apps Script Web App Anda
    scriptUrl: 'https://script.google.com/macros/s/AKfycby62eGeFDjyM-MXt6m3k0X_W0orglLOT7YWtZ9x_mIrt21e_4lz0Cfg9MkHhpzkc5cQ/exec',
    
    // Password admin (ganti sesuai kebutuhan)
    adminPassword: 'admin123'
};

// State Management
let isAuthenticated = false;
let currentData = [];

// DOM Elements
const loginSection = document.getElementById('loginSection');
const adminSection = document.getElementById('adminSection');
const loginForm = document.getElementById('loginForm');
const dataForm = document.getElementById('dataForm');
const logoutBtn = document.getElementById('logoutBtn');
const refreshBtn = document.getElementById('refreshBtn');
const tableBody = document.getElementById('tableBody');
const loginError = document.getElementById('loginError');
const formMessage = document.getElementById('formMessage');
const loadingOverlay = document.getElementById('loadingOverlay');
const loadingText = document.getElementById('loadingText');
const fileInput = document.getElementById('file');
const filePreview = document.getElementById('filePreview');
const fileUploadArea = document.getElementById('fileUploadArea');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    initializeEventListeners();
});

// Check Authentication
function checkAuth() {
    const auth = sessionStorage.getItem('adminAuth');
    if (auth === 'true') {
        isAuthenticated = true;
        showAdminPanel();
    }
}

// Initialize Event Listeners
function initializeEventListeners() {
    loginForm.addEventListener('submit', handleLogin);
    dataForm.addEventListener('submit', handleSubmit);
    logoutBtn.addEventListener('click', handleLogout);
    refreshBtn.addEventListener('click', loadData);
    fileInput.addEventListener('change', handleFileSelect);
    
    // Drag and drop events
    fileUploadArea.addEventListener('dragover', handleDragOver);
    fileUploadArea.addEventListener('dragleave', handleDragLeave);
    fileUploadArea.addEventListener('drop', handleDrop);
}

// Handle Login
function handleLogin(e) {
    e.preventDefault();
    const password = document.getElementById('password').value;
    
    if (password === CONFIG.adminPassword) {
        isAuthenticated = true;
        sessionStorage.setItem('adminAuth', 'true');
        showAdminPanel();
        loginError.classList.remove('show');
    } else {
        loginError.textContent = 'Password salah!';
        loginError.classList.add('show');
        document.getElementById('password').value = '';
    }
}

// Handle Logout
function handleLogout() {
    isAuthenticated = false;
    sessionStorage.removeItem('adminAuth');
    loginSection.style.display = 'flex';
    adminSection.style.display = 'none';
    loginForm.reset();
}

// Show Admin Panel
function showAdminPanel() {
    loginSection.style.display = 'none';
    adminSection.style.display = 'block';
    loadData();
}

// Handle File Select
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        showFilePreview(file);
    }
}

// Handle Drag Over
function handleDragOver(e) {
    e.preventDefault();
    fileUploadArea.style.borderColor = 'var(--primary-color)';
    fileUploadArea.style.background = 'rgba(10, 37, 64, 0.05)';
}

// Handle Drag Leave
function handleDragLeave(e) {
    e.preventDefault();
    fileUploadArea.style.borderColor = 'var(--border-color)';
    fileUploadArea.style.background = 'var(--background)';
}

// Handle Drop
function handleDrop(e) {
    e.preventDefault();
    fileUploadArea.style.borderColor = 'var(--border-color)';
    fileUploadArea.style.background = 'var(--background)';
    
    const file = e.dataTransfer.files[0];
    if (file) {
        fileInput.files = e.dataTransfer.files;
        showFilePreview(file);
    }
}

// Show File Preview
function showFilePreview(file) {
    const fileSize = (file.size / 1024).toFixed(2);
    const fileSizeUnit = fileSize > 1024 ? `${(fileSize / 1024).toFixed(2)} MB` : `${fileSize} KB`;
    
    filePreview.innerHTML = `
        <div style="display: flex; align-items: center; gap: 1rem;">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <path d="M20 4H8a2 2 0 00-2 2v20a2 2 0 002 2h16a2 2 0 002-2V10l-6-6z" stroke="var(--primary-color)" stroke-width="2"/>
                <path d="M20 4v6h6" stroke="var(--primary-color)" stroke-width="2"/>
            </svg>
            <div style="flex: 1;">
                <p style="font-weight: 500; color: var(--text-primary);">${file.name}</p>
                <p style="font-size: 0.875rem; color: var(--text-secondary);">${fileSizeUnit}</p>
            </div>
        </div>
    `;
    filePreview.classList.add('show');
}

// Handle Form Submit
async function handleSubmit(e) {
    e.preventDefault();
    
    const nama = document.getElementById('nama').value.trim();
    const file = fileInput.files[0];
    
    if (!nama || !file) {
        showMessage('Mohon lengkapi semua field!', 'error');
        return;
    }
    
    showLoading('Mengupload file...');
    
    try {
        // Convert file to base64
        const base64File = await fileToBase64(file);
        
        // Prepare data
        const data = {
            action: 'addData',
            nama: nama,
            fileName: file.name,
            fileData: base64File,
            mimeType: file.type || 'application/octet-stream'
        };
        
        // Send to Google Apps Script
        const response = await fetch(CONFIG.scriptUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        // Since we're using no-cors, we won't get a readable response
        // Assume success and reload data
        hideLoading();
        showMessage('Data berhasil disimpan!', 'success');
        dataForm.reset();
        filePreview.classList.remove('show');
        
        // Reload data after a short delay
        setTimeout(() => {
            loadData();
        }, 1000);
        
    } catch (error) {
        hideLoading();
        console.error('Error:', error);
        showMessage('Terjadi kesalahan saat menyimpan data. Pastikan URL Google Apps Script sudah benar.', 'error');
    }
}

// Load Data from Google Sheets
async function loadData() {
    try {
        tableBody.innerHTML = `
            <tr class="loading-row">
                <td colspan="5">
                    <div class="loading-spinner"></div>
                    <p>Memuat data...</p>
                </td>
            </tr>
        `;
        
        const response = await fetch(`${CONFIG.scriptUrl}?action=getData`);
        const result = await response.json();
        
        if (result.status === 'success') {
            currentData = result.data;
            renderTable(result.data);
        } else {
            throw new Error(result.message || 'Failed to load data');
        }
    } catch (error) {
        console.error('Error loading data:', error);
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 2rem; color: var(--error);">
                    <p>Gagal memuat data. Pastikan URL Google Apps Script sudah benar.</p>
                    <p style="font-size: 0.875rem; margin-top: 0.5rem;">Error: ${error.message}</p>
                </td>
            </tr>
        `;
    }
}

// Render Table
function renderTable(data) {
    if (!data || data.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                    Belum ada data
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = data.map((row, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHtml(row.nama)}</td>
            <td>
                <a href="${row.fileUrl}" target="_blank" class="btn-link">
                    ${escapeHtml(row.fileName)}
                </a>
            </td>
            <td>${formatDate(row.timestamp)}</td>
            <td>
                <button class="btn btn-delete" onclick="deleteData('${row.id}')">
                    Hapus
                </button>
            </td>
        </tr>
    `).join('');
}

// Delete Data
async function deleteData(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus data ini?')) {
        return;
    }
    
    showLoading('Menghapus data...');
    
    try {
        const data = {
            action: 'deleteData',
            id: id
        };
        
        await fetch(CONFIG.scriptUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        hideLoading();
        showMessage('Data berhasil dihapus!', 'success');
        
        setTimeout(() => {
            loadData();
        }, 1000);
        
    } catch (error) {
        hideLoading();
        console.error('Error:', error);
        showMessage('Terjadi kesalahan saat menghapus data.', 'error');
    }
}

// Utility Functions
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const base64 = reader.result.split(',')[1];
            resolve(base64);
        };
        reader.onerror = error => reject(error);
    });
}

function formatDate(timestamp) {
    if (!timestamp) return '-';
    const date = new Date(timestamp);
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showMessage(message, type) {
    formMessage.textContent = message;
    formMessage.className = `form-message show ${type}`;
    
    setTimeout(() => {
        formMessage.classList.remove('show');
    }, 5000);
}

function showLoading(text = 'Memproses...') {
    loadingText.textContent = text;
    loadingOverlay.style.display = 'flex';
}

function hideLoading() {
    loadingOverlay.style.display = 'none';
}
