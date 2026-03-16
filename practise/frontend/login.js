class LoginManager {
    constructor() {
        this.init();
    }

    init() {
        this.bindEvents();
        this.switchTabs();
    }

    bindEvents() {
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });
    }

    switchTabs() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });
    }

    async handleLogin() {
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const roleTab = document.querySelector('.tab-btn.active').dataset.role;

        const loginBtn = document.querySelector('.login-btn');
        const loginText = document.getElementById('loginText');
        const spinner = document.getElementById('loginSpinner');

        loginBtn.disabled = true;
        loginText.style.display = 'none';
        spinner.style.display = 'inline-block';

        try {
            const res = await fetch('http://localhost:3000/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.error);

            // Store token and redirect
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));

            const role = data.user.role;
            if (role === 'customer') {
                window.location.href = 'customer.html';
            } else if (role === 'admin') {
                window.location.href = 'admin.html';
            }

        } catch (error) {
            document.getElementById('loginError').textContent = error.message;
        } finally {
            loginBtn.disabled = false;
            loginText.style.display = 'inline';
            spinner.style.display = 'none';
        }
    }
}

new LoginManager();
