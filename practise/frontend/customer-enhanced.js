console.log("customer-enhanced.js loaded and executing");

class EnhancedCustomer {
    constructor() {
        this.cart = {};
        this.myOrder = null;
        this.socket = io('http://localhost:3000');
        this.user = JSON.parse(localStorage.getItem('user')) || { username: 'Guest' };
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadMenu();
        this.loadSlots();
        this.startQueueUpdates();
        this.loadActiveOrder();
        this.loadOrderHistory();
    }

    refreshUser() {
        this.user = JSON.parse(localStorage.getItem('user')) || { username: 'Guest' };
        console.log("User refreshed:", this.user);
        this.updateProfile();
    }

    updateProfile() {
        const nameEl = document.getElementById('customerName');
        if (nameEl) nameEl.textContent = `Welcome, ${this.user.username}`;
    }

    bindEvents() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => {
                    c.style.display = 'none';
                    c.classList.remove('active');
                });

                // Add active to button
                const targetBtn = e.target.closest('.tab-btn');
                targetBtn.classList.add('active');

                // Show content
                const tabId = targetBtn.dataset.tab;
                const tabContent = document.getElementById(tabId);
                if (tabContent) {
                    tabContent.style.display = 'block';
                    tabContent.classList.add('active');
                }
            });
        });

        // Search bar
        const searchInput = document.getElementById('menuSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.handleSearch(e.target.value));
        }

        // Generate token
        const generateBtn = document.getElementById('generateToken');
        if (generateBtn) {
            generateBtn.addEventListener('click', () => {
                this.generateToken();
            });
        }

        // Logout
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => logout());
        }

        // Socket events
        this.socket.on('newOrder', (order) => {
            this.updateQueue();
        });

        this.socket.on('statusUpdate', (order) => {
            if (this.myOrder && this.myOrder.tokenNumber === order.tokenNumber) {
                this.myOrder = order;
                this.updateOrderStatus();
            }
            this.updateQueue();
        });

        this.socket.on('menuUpdate', (menu) => {
            this.menu = menu;
            this.renderMenu(menu);
            this.updateTotal();
        });
    }

    async loadMenu() {
        try {
            const res = await fetch('http://localhost:3000/api/menu');
            const menu = await res.json();
            this.menu = menu;
            this.renderMenu(menu);
        } catch (e) {
            console.error("Failed to load menu", e);
        }
    }

    async loadSlots() {
        try {
            const res = await fetch('http://localhost:3000/api/slots');
            const ObjectSlots = await res.json();
            const slotSelect = document.getElementById('slotSelect');
            if (!slotSelect) return;

            // Keep the default option
            slotSelect.innerHTML = '<option value="Instant">-- Order Now (Instant) --</option>';

            ObjectSlots.forEach(slot => {
                const opt = document.createElement('option');
                opt.value = slot.timeRange;
                const available = slot.maxLimit - slot.currentBookings;

                if (available <= 0) {
                    opt.textContent = `${slot.timeRange} (Full)`;
                    opt.disabled = true;
                } else {
                    opt.textContent = `${slot.timeRange} (${available} remaining)`;
                }
                slotSelect.appendChild(opt);
            });
        } catch (e) {
            console.error("Failed to load slots", e);
        }
    }

    renderMenu(menu) {
        menu = menu && menu.length ? menu : (this.menu || []);
        const container = document.getElementById('menuGrid');
        if (!container) return;

        if (!menu || menu.length === 0) {
            container.innerHTML = '<p style="text-align:center; width:100%">No items found</p>';
        } else {
            container.innerHTML = menu.map(item => {
                const isAvailable = item.available && item.stock > 0;
                return `
                <div class="menu-item ${!isAvailable ? 'unavailable' : ''}" data-id="${item._id || item.id}" data-price="${item.price}">
                    <div class="menu-item-header">
                        <h4>${item.name}</h4>
                        <div class="price">
                            ₹${item.price}
                            ${isAvailable ? `<small style="color:#666; display:block; font-size:12px; margin-top:4px;">Stock: ${item.stock}</small>` : ''}
                        </div>
                    </div>
                    ${isAvailable ? `
                        <div class="quantity-selector">
                            <button onclick="customer.decrementItem('${item._id || item.id}')">-</button>
                            <span class="quantity">${this.cart[item._id || item.id]?.quantity || 0}</span>
                            <button onclick="customer.incrementItem('${item._id || item.id}')">+</button>
                        </div>
                    ` : '<div class="unavailable" style="color:red; font-size:14px; font-weight:bold; margin-top:10px;">Out of Stock</div>'}
                </div>
            `}).join('');
        }

        this.toggleGenerateBtn();
    }

    incrementItem(id) {
        const menuItem = (this.menu || []).find(m => (m._id || m.id) == id);
        if (!menuItem) return;

        this.cart[id] = this.cart[id] || { quantity: 0 };
        if (this.cart[id].quantity < menuItem.stock) {
            this.cart[id].quantity++;
            this.renderMenu();
            this.updateTotal();
        } else {
            this.showNotification(`Only ${menuItem.stock} items available`, 'error');
        }
    }

    decrementItem(id) {
        if (this.cart[id] && this.cart[id].quantity > 0) {
            this.cart[id].quantity--;
            if (this.cart[id].quantity === 0) delete this.cart[id];
            this.renderMenu();
            this.updateTotal();
        }
    }

    updateTotal() {
        const total = Object.entries(this.cart).reduce((sum, [id, item]) => {
            const menuItem = (this.menu || []).find(m => (m._id || m.id) == id);
            const price = menuItem ? menuItem.price : 0;
            return sum + (price * item.quantity);
        }, 0);

        const totalAmountEl = document.getElementById('totalAmount');
        if (totalAmountEl) totalAmountEl.textContent = `₹${total.toFixed(2)}`;
        this.toggleGenerateBtn();
    }

    toggleGenerateBtn() {
        const hasItems = Object.values(this.cart).some(item => item.quantity > 0);
        const btn = document.getElementById('generateToken');
        if (btn) btn.disabled = !hasItems;
    }

    async generateToken() {
        const name = this.user.username;
        const items = Object.entries(this.cart)
            .filter(([_, item]) => item.quantity > 0)
            .map(([id, item]) => {
                const menuItem = (this.menu || []).find(m => (m._id || m.id) == id);
                return {
                    itemId: id,
                    name: menuItem ? menuItem.name : 'Unknown Item',
                    quantity: item.quantity,
                    price: menuItem ? menuItem.price : 0
                };
            });

        if (items.length === 0) return;

        const slot = document.getElementById('slotSelect') ? document.getElementById('slotSelect').value : 'Instant';

        try {
            const res = await fetch('http://localhost:3000/api/order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customerName: name,
                    items,
                    slot,
                    userId: this.user.id
                })
            });

            const order = await res.json();
            if (!res.ok) {
                this.showNotification(order.error || 'Failed to generate token', 'error');
                return;
            }

            this.myOrder = order;
            this.showNotification('Token generated successfully!', 'success');

            // Switch to Orders tab
            document.querySelector('.tab-btn[data-tab="orders"]').click();

            this.updateOrderStatus();
            this.clearCart();
            this.loadOrderHistory();

            // Update quick stats
            const activeOrdersEl = document.getElementById('activeOrders');
            if (activeOrdersEl) {
                let current = parseInt(activeOrdersEl.textContent) || 0;
                activeOrdersEl.textContent = current + 1;
            }
            const totalSpentEl = document.getElementById('totalSpent');
            if (totalSpentEl) {
                let currentVal = parseFloat(totalSpentEl.textContent.replace('₹', '')) || 0;
                totalSpentEl.textContent = `₹${(currentVal + order.totalAmount).toFixed(2)}`;
            }

        } catch (e) {
            console.error("Failed to generate token", e);
            this.showNotification('Failed to generate token', 'error');
        }
    }

    clearCart() {
        this.cart = {};
        if (document.getElementById('slotSelect')) document.getElementById('slotSelect').value = 'Instant';
        this.renderMenu([]);
        this.updateTotal();
        this.loadSlots(); // Refresh slot availability
    }

    async updateQueue() {
        try {
            const res = await fetch('http://localhost:3000/api/queue');
            const queue = await res.json();

            // Update current token
            const currentRes = await fetch('http://localhost:3000/api/current-token');
            const current = await currentRes.json();

            const nowTokenEl = document.getElementById('nowTokenNum');
            if (nowTokenEl) nowTokenEl.textContent = current.tokenNumber || '--';

            // Next tokens
            const nextTokens = queue.slice(0, 3);
            const nextTokensEl = document.getElementById('nextTokens');
            if (nextTokensEl) {
                nextTokensEl.innerHTML = nextTokens.map(order => `
                    <div class="token-card next">
                        Token ${order.tokenNumber}<br>
                        <small>${order.customerName}</small>
                    </div>
                `).join('') || '<div>No tokens waiting</div>';
            }

            // Queue stats
            const queueLenEl = document.getElementById('queueLength');
            if (queueLenEl) queueLenEl.textContent = queue.length;

            const waitTimeEl = document.getElementById('waitTime');
            if (waitTimeEl) waitTimeEl.textContent = `${Math.round(queue.length * 5)} min`;

            // Check notifications
            if (this.myOrder && !['Ready', 'Completed'].includes(this.myOrder.status)) {
                const myPosition = queue.findIndex(q => q.tokenNumber === this.myOrder.tokenNumber);
                if (myPosition <= 2 && myPosition !== -1) {
                    if (!this.notifiedNext) {
                        this.showNotification('Your token is next! Please proceed to counter.', 'warning');
                        this.notifiedNext = true;
                    }
                } else {
                    this.notifiedNext = false;
                }
            }
        } catch (e) {
            console.error("Failed to update queue", e);
        }
    }

    updateOrderStatus() {
        const container = document.getElementById('orderStatus');
        if (!container) return;

        if (!this.myOrder) {
            container.innerHTML = '<p>No active order. Generate a token first!</p>';
            return;
        }

        container.innerHTML = `
            <div style="text-align: center;">
                <div class="token-card large">Token ${this.myOrder.tokenNumber}</div>
                <div style="margin: 20px 0;">
                    <strong>${this.myOrder.customerName}</strong><br>
                    Slot: <strong>${this.myOrder.slot || 'N/A'}</strong><br>
                    Total: ₹${this.myOrder.totalAmount}<br>
                    Position: ${this.myOrder.position || 'Ready'}<br>
                    Est. Wait: ${this.myOrder.estimatedWaitTime || 0} min
                </div>
                <div class="status-badge status-${this.myOrder.status.toLowerCase()}">
                    ${this.myOrder.status}
                </div>

                ${this.myOrder.paymentStatus === 'Pending' ? `
                    <div id="paymentContainer" style="margin-top: 20px; padding: 15px; background: rgba(255,193,7,0.1); border-radius: 12px; border: 1px dashed #ffc107;">
                        <p style="margin-bottom: 15px; font-weight: bold; color: #856404;">Select Payment Method</p>
                        
                        <div style="display: flex; gap: 10px; margin-bottom: 15px;">
                            <label style="flex: 1; cursor: pointer;">
                                <input type="radio" name="paymentMethod" value="UPI" checked style="display:none;" onchange="this.parentElement.parentElement.querySelectorAll('label').forEach(l => l.style.border='1px solid #ccc'); this.parentElement.style.border='2px solid #28a745'">
                                <div style="padding: 10px; border: 2px solid #28a745; border-radius: 8px; text-align: center; transition: 0.2s;" class="method-select">
                                    <i class="fas fa-mobile-alt"></i> UPI
                                </div>
                            </label>
                            <label style="flex: 1; cursor: pointer;">
                                <input type="radio" name="paymentMethod" value="Cash" style="display:none;" onchange="this.parentElement.parentElement.querySelectorAll('label').forEach(l => l.style.border='1px solid #ccc'); this.parentElement.style.border='2px solid #28a745'">
                                <div style="padding: 10px; border: 1px solid #ccc; border-radius: 8px; text-align: center; transition: 0.2s;" class="method-select">
                                    <i class="fas fa-money-bill-wave"></i> Cash
                                </div>
                            </label>
                        </div>

                        <button class="control-btn" style="background: linear-gradient(135deg, #28a745, #218838); width: 100%; color: white; border: none; padding: 12px; border-radius: 8px; font-weight: bold; cursor: pointer; transition: transform 0.2s;" onclick="customer.handlePayment('${this.myOrder.tokenNumber}')">
                            <i class="fas fa-credit-card"></i> Pay Now (₹${this.myOrder.totalAmount})
                        </button>
                    </div>
                ` : `
                    <div style="margin-top: 15px; color: #28a745; font-weight: bold; background: rgba(40,167,69,0.1); padding: 10px; border-radius: 8px;">
                        <i class="fas fa-check-circle"></i> Payment Received via ${this.myOrder.paymentMethod || 'UPI'}
                    </div>
                `}

                ${this.myOrder.qrCode ? `<img src="${this.myOrder.qrCode}" style="margin-top: 20px; max-width: 150px;">` : ''}
                <div id="cancelOrderContainer" style="margin-top: 15px;"></div>
            </div>
        `;

        this.updateCancelButton();
    }

    updateCancelButton() {
        if (this.cancelTimerInterval) {
            clearInterval(this.cancelTimerInterval);
        }

        const container = document.getElementById('cancelOrderContainer');
        if (!container || !this.myOrder || this.myOrder.status !== 'Waiting') {
            if (container) container.innerHTML = '';
            return;
        }

        const createdAt = new Date(this.myOrder.createdAt).getTime();

        this.cancelTimerInterval = setInterval(() => {
            const elapsed = Date.now() - createdAt;
            const remaining = 60000 - elapsed;

            if (remaining <= 0) {
                clearInterval(this.cancelTimerInterval);
                container.innerHTML = '';
            } else {
                const remainingSecs = Math.ceil(remaining / 1000);
                container.innerHTML = `
                    <button class="control-btn" style="background-color: #dc3545; width: 100%; border-radius: 6px;" onclick="customer.cancelOrder('${this.myOrder.tokenNumber}')">
                        <i class="fas fa-times-circle"></i> Cancel Order (${remainingSecs}s)
                    </button>
                    <small style="display:block; margin-top:5px; color:#666;">You can cancel within 1 minute of placing the order.</small>
                `;
            }
        }, 1000);
    }

    async cancelOrder(tokenNumber) {
        if (!confirm('Are you sure you want to cancel this order?')) return;

        try {
            const res = await fetch('http://localhost:3000/api/order/cancel', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tokenNumber })
            });

            const data = await res.json();
            if (!res.ok) {
                this.showNotification(data.error || 'Failed to cancel order', 'error');
                return;
            }

            this.showNotification('Order cancelled successfully', 'success');
            // Refresh explicit stat counters here
            const activeOrdersEl = document.getElementById('activeOrders');
            if (activeOrdersEl) {
                let current = parseInt(activeOrdersEl.textContent) || 0;
                activeOrdersEl.textContent = Math.max(0, current - 1);
            }
            const totalSpentEl = document.getElementById('totalSpent');
            if (totalSpentEl && this.myOrder) {
                let currentVal = parseFloat(totalSpentEl.textContent.replace('₹', '')) || 0;
                totalSpentEl.textContent = `₹${Math.max(0, currentVal - this.myOrder.totalAmount).toFixed(2)}`;
            }

            this.loadMenu();
            this.updateQueue();
            this.loadOrderHistory();
        } catch (e) {
            console.error("Failed to cancel order", e);
            this.showNotification('Error connecting to server', 'error');
        }
    }

    async handlePayment(tokenNumber) {
        const method = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'UPI';
        this.payOrder(tokenNumber, method);
    }

    async payOrder(tokenNumber, paymentMethod = 'UPI') {
        try {
            const res = await fetch('http://localhost:3000/api/order/pay', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tokenNumber, paymentMethod })
            });

            const data = await res.json();
            if (!res.ok) {
                this.showNotification(data.error || 'Payment failed', 'error');
                return;
            }

            // Success!
            this.myOrder = data.order;
            this.updateOrderStatus();
            this.showNotification('Payment Successful! Thank you.', 'success');
            
            // Trigger a little celebration animation?
            this.triggerConfetti();
        } catch (e) {
            console.error("Payment error", e);
            this.showNotification('Payment failed. Please try again.', 'error');
        }
    }

    triggerConfetti() {
        // Simple confetti effect using an external library if available, or just a CSS class
        const container = document.getElementById('orderStatus');
        if(container) {
            container.classList.add('celebrate');
            setTimeout(() => container.classList.remove('celebrate'), 2000);
        }
    }

    handleSearch(term) {
        term = term.trim().toLowerCase();
        if (!term) {
            this.renderMenu(this.menu);
            return;
        }
        const filtered = (this.menu || []).filter(item => {
            return item.name.toLowerCase().includes(term) ||
                (item.category && item.category.toLowerCase().includes(term));
        });
        this.renderMenu(filtered);
    }

    showNotification(message, type = 'info') {
        const modal = document.getElementById('notificationModal');
        const textEl = document.getElementById('notificationText');
        if (!modal || !textEl) return;

        textEl.textContent = message;
        modal.style.display = 'flex';
        setTimeout(() => modal.style.display = 'none', 4000);
    }

    startQueueUpdates() {
        setInterval(() => this.updateQueue(), 5000);
        this.updateQueue();
    }

    async loadActiveOrder() {
        if (!this.user || !this.user.id) return;

        try {
            const res = await fetch(`http://localhost:3000/api/orders/user/${this.user.id}/active`);
            if (res.ok) {
                const order = await res.json();
                if (order) {
                    this.myOrder = order;
                    this.updateOrderStatus();
                    
                    // Update quick stats from active order if needed
                    const activeOrdersEl = document.getElementById('activeOrders');
                    if (activeOrdersEl) {
                        activeOrdersEl.textContent = "1";
                    }
                }
            }
        } catch (e) {
            console.error("Failed to load active order", e);
        }
    }

    async loadOrderHistory() {
        this.refreshUser();
        if (!this.user || !this.user.id) {
            console.warn("Cannot load order history: No user ID found", this.user);
            return;
        }

        try {
            const res = await fetch(`http://localhost:3000/api/orders/user/${this.user.id}`);

            if (res.ok) {
                const orders = await res.json();
                this.renderOrderHistory(orders || []);
                
                // Update total spent stat
                const totalSpentEl = document.getElementById('totalSpent');
                if (totalSpentEl) {
                    const total = orders.reduce((sum, o) => sum + (o.status !== 'Cancelled' ? o.totalAmount : 0), 0);
                    totalSpentEl.textContent = `₹${total.toFixed(2)}`;
                }
            }
        } catch (e) {
            console.error("Failed to load order history", e);
        }
    }

    renderOrderHistory(orders) {
        const container = document.getElementById('orderHistoryList');
        if (!container) return;

        if (!orders || orders.length === 0) {
            container.innerHTML = '<p style="color: #666; text-align: center;">No previous orders found.</p>';
            return;
        }

        // Sort orders by date descending
        orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        container.innerHTML = orders.map(order => `
            <div class="history-card">
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                    <strong>Token: ${order.tokenNumber}</strong>
                    <span style="color: #666; font-size: 0.9em;">
                        ${new Date(order.createdAt).toLocaleDateString('en-IN', {
            year: 'numeric', month: 'short', day: 'numeric'
        })} at ${new Date(order.createdAt).toLocaleTimeString('en-IN', {
            hour: '2-digit', minute: '2-digit'
        })}
                    </span>
                </div>
                <div style="font-size: 0.9em; margin-bottom: 8px;">
                    ${order.items.map(item => `${item.quantity}x ${item.name}`).join(', ')}
                </div>
                <div style="display: flex; justify-content: space-between; font-weight: bold;">
                    <span>Wait Time: ${order.estimatedWaitTime || 0} min</span>
                    <span>₹${order.totalAmount}</span>
                </div>
                <div style="margin-top: 10px; text-align: right; display: flex; justify-content: flex-end; gap: 5px;">
                     <span class="status-badge status-${(order.paymentStatus || 'Pending').toLowerCase()}" style="font-size: 0.8em; padding: 3px 8px;">${order.paymentStatus || 'Pending'}</span>
                     <span class="status-badge status-${order.status.toLowerCase()}" style="font-size: 0.8em; padding: 3px 8px;">${order.status}</span>
                </div>
            </div>
        `).join('');
    }
}

// Global customer instance
let customer;
window.addEventListener('DOMContentLoaded', () => {
    customer = new EnhancedCustomer();
});
