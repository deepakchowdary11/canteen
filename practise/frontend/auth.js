// Customer Authentication
const API = 'http://localhost:3000';

function showRegister() {
    const loginPanel = document.getElementById('loginPanel');
    const regPanel = document.getElementById('registerPanel');
    loginPanel.style.display = 'none';
    regPanel.style.display = 'block';
    // prevent any scrolling (vertical or horizontal) while auth panels are visible
    document.body.style.overflow = 'hidden';
    // ensure panel is centred in case scrollbar disappearance nudged viewport
    window.scrollTo(0, 0);
}

function showLogin() {
    const loginPanel = document.getElementById('loginPanel');
    const regPanel = document.getElementById('registerPanel');
    regPanel.style.display = 'none';
    loginPanel.style.display = 'block';
    // restore body scrolling
    document.body.style.overflow = '';
    window.scrollTo(0, 0);
}

function checkAuth() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');

    if (token && user) {
        // Verify the token is still valid before showing the app
        verifyTokenAndShow(token, user);
        return true;
    }
    return false;
}

async function verifyTokenAndShow(token, userStr) {
    try {
        const user = JSON.parse(userStr);
        if (!user || !user.id) { showMainApp(); return; }

        const res = await fetch(`${API}/api/auth/profile/${user.id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.status === 401 || res.status === 403) {
            // Token expired or invalid — force re-login
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            document.getElementById('loginPanel').style.display = 'block';
            document.getElementById('mainApp').style.display = 'none';
            const errEl = document.getElementById('loginError');
            if (errEl) errEl.textContent = 'Session expired. Please log in again.';
            return;
        }

        showMainApp();
    } catch (e) {
        // Network error – still show the app (server might just be slow)
        showMainApp();
    }
}

function showMainApp() {
    document.getElementById('loginPanel').style.display = 'none';
    document.getElementById('registerPanel').style.display = 'none';
    document.getElementById('mainApp').style.display = 'block';

    const user = JSON.parse(localStorage.getItem('user'));
    if (user) {
        const userNameEl = document.getElementById('userNameDisplay');
        if (userNameEl) userNameEl.textContent = user.username;
        
        // Refresh customer data if instance exists
        if (typeof customer !== 'undefined') {
            customer.refreshUser();
            customer.loadOrderHistory();
            customer.loadActiveOrder();
        }
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    location.reload();
}

// Login Form Handler
document.addEventListener('DOMContentLoaded', () => {
    if (checkAuth()) {
        return;
    }

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('loginUsername').value;
            const password = document.getElementById('loginPassword').value;

            try {
                const response = await fetch(`${API}/api/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });

                const data = await response.json();

                if (!response.ok) {
                    document.getElementById('loginError').textContent = data.error || 'Login failed';
                    return;
                }

                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                showMainApp();
            } catch (err) {
                document.getElementById('loginError').textContent = 'Connection error';
            }
        });
    }

    // Register Form Handler
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('regUsername').value;
            const email = document.getElementById('regEmail').value;
            const password = document.getElementById('regPassword').value;

            try {
                const response = await fetch(`${API}/api/auth/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, email, password })
                });

                const data = await response.json();

                if (!response.ok) {
                    document.getElementById('registerError').textContent = data.error || 'Registration failed';
                    return;
                }

                document.getElementById('registerError').textContent = 'Registration successful! Please login.';
                document.getElementById('registerError').style.color = 'green';
                setTimeout(() => showLogin(), 1500);
            } catch (err) {
                document.getElementById('registerError').textContent = 'Connection error';
            }
        });
    }
});
