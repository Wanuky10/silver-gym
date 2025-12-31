// UI Helpers: Toast Notification
const showToast = (message, type = 'success') => {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast-message toast-${type}`;
    
    // Icon
    const icon = type === 'success' ? '✅' : '⚠️';
    toast.innerHTML = `<span style="margin-right:10px">${icon}</span> <span>${message}</span>`;
    
    container.appendChild(toast);

    // Auto remove after 3s
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
};

// UI Helpers: Loading State
const setLoading = (buttonId, isLoading, originalText = 'Submit') => {
    const btn = document.getElementById(buttonId);
    if (isLoading) {
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Loading...`;
    } else {
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
};

// Handle Login
const handleLogin = async (e) => {
    e.preventDefault();
    const btnId = 'loginBtn';
    setLoading(btnId, true);

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (data.success) {
            showToast(data.message, 'success');
            setTimeout(() => window.location.href = data.redirectUrl, 1000);
        } else {
            showToast(data.message, 'error');
            setLoading(btnId, false, 'Login');
        }
    } catch (error) {
        showToast('Terjadi kesalahan koneksi.', 'error');
        setLoading(btnId, false, 'Login');
    }
};

// Handle Register
const handleRegister = async (e) => {
    e.preventDefault();
    const btnId = 'registerBtn';
    setLoading(btnId, true, 'Register');

    const fullName = document.getElementById('fullName').value;
    const email = document.getElementById('email').value;
    const phone = document.getElementById('phone').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName, email, phone, password, confirmPassword })
        });

        const data = await response.json();

        if (data.success) {
            showToast(data.message, 'success');
            setTimeout(() => window.location.href = '/login', 2000);
        } else {
            showToast(data.message, 'error');
            setLoading(btnId, false, 'Register');
        }
    } catch (error) {
        showToast('Terjadi kesalahan koneksi.', 'error');
        setLoading(btnId, false, 'Register');
    }
};

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    if (loginForm) loginForm.addEventListener('submit', handleLogin);
    if (registerForm) registerForm.addEventListener('submit', handleRegister);
});