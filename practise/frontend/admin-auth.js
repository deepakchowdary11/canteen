// Admin Authentication
const ADMIN_API = 'http://localhost:3000';

function adminCheckAuth() {
    const token = localStorage.getItem('adminToken');
    const admin = localStorage.getItem('admin');
    
    if (token && admin) {
        showAdminDashboard();
        return true;
    }
    return false;
}

function showAdminDashboard() {
    document.getElementById('adminLoginPanel').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'block';
    
    const admin = JSON.parse(localStorage.getItem('admin'));
    if (admin) {
        document.getElementById('adminNameDisplay').textContent = admin.username;
    }
}

function adminLogout() {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('admin');
    location.reload();
}

// Admin Login Form Handler
document.addEventListener('DOMContentLoaded', () => {
    // Skip if this is customer page
    if (document.getElementById('adminLoginPanel') === null) {
        return;
    }

    if (adminCheckAuth()) {
        return;
    }

    const adminLoginForm = document.getElementById('adminLoginForm');
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('adminUsername').value;
            const password = document.getElementById('adminPassword').value;
            
            try {
                const response = await fetch(`${ADMIN_API}/api/auth/admin-login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                
                const data = await response.json();
                
                if (!response.ok) {
                    document.getElementById('adminLoginError').textContent = data.error || 'Admin login failed';
                    return;
                }
                
                localStorage.setItem('adminToken', data.token);
                localStorage.setItem('admin', JSON.stringify(data.admin));
                showAdminDashboard();
            } catch (err) {
                document.getElementById('adminLoginError').textContent = 'Connection error';
            }
        });
    }
});
