class EnhancedCustomerDashboard {
    constructor() {
        this.user = JSON.parse(localStorage.getItem('user'));
        this.token = localStorage.getItem('token');
        this.cart = {};
        this.myOrders = [];
        this.socket = io('http://localhost:3000');
        this.init();
    }

    async init() {
        if (!this.user || !this.token) {
            window.location.href = 'login.html';
            return;
        }

        await this.loadUserProfile();
        this.bindEvents();
        this.startRealTimeUpdates();
        this.updateDashboardStats();
    }

    async loadUserProfile() {
        const res = await fetch(`http://localhost:3000/api/auth/profile/${this.user.id}`, {
            headers: { 'Authorization': `Bearer ${this.token}` }
        });
        const profile = await res.json();
        
        this.myOrders = profile.previousOrders || [];
        document.getElementById('customerName').textContent = profile.username;
        document.getElementById('customerId').textContent = `ID: ${profile._id.slice(-6)}`;
        this.updateOrderStats();
    }

    updateOrderStats() {
        const activeOrders = this.myOrders.filter(o => ['Waiting', 'Preparing', 'Ready'].includes(o.status));
        const totalSpent = this.myOrders.reduce((sum, o) => sum + o.totalAmount, 0);

        document.getElementById('activeOrders').textContent = activeOrders.length;
        document.getElementById('totalSpent').textContent = `₹${totalSpent.toFixed(0)}`;
    }

    // Enhanced payment integration
    async processPayment(order) {
        // Simulate payment gateway (Razorpay/UPI)
        const paymentData = {
            orderId: order.tokenNumber,
            amount: order.totalAmount * 100, // paise
            customerId: this.user.id
        };

        // Show payment modal
        this.showPaymentModal(order, paymentData);
    }

    showPaymentModal(order, paymentData) {
        const modal = document.createElement('div');
        modal.className = 'payment-modal';
        modal.innerHTML = `
            <div class="payment-content">
                <h3>Complete Payment</h3>
                <div class="payment-details">
                    <div>Token: ${order.tokenNumber}</div>
                    <div>Amount: ₹${order.totalAmount}</div>
                </div>
                <div class="payment-methods">
                    <button onclick="customer.processUPI()">UPI</button>
                    <button onclick="customer.processCard()">Card</button>
                    <button onclick="customer.processCash()">Cash</button>
                </div>
                <button class="close-payment" onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
        `;
        document.body.appendChild(modal);
    }

    async processUPI() {
        // Integrate actual UPI payment
        alert('Redirecting to UPI app...');
        // this.confirmPayment();
    }

    // Enhanced queue estimation with rush hour prediction
    async getSmartWaitTime(queueLength, currentHour) {
        const res = await fetch('http://localhost:3000/api/analytics');
        const analytics = await res.json();
        
        const rushMultiplier = analytics.hourlyData?.find(h => h.hour === currentHour)?.rushFactor || 1;
        return Math.round(queueLength * 4 * rushMultiplier); // 4 min base + rush factor
    }

    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    }
}

// Initialize
const customer = new EnhancedCustomerDashboard();
