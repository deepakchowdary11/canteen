class AdminDashboard {
    constructor() {
        this.menu = [];
        this.categories = [];
        this.LOW_STOCK_THRESHOLD = 5;
        this.socket = io('http://localhost:3000');
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadCategories();
        this.loadMenu();
        this.loadQueue();
        this.loadAnalytics();
        this.loadLowStockAlerts();
        this.loadRatings();
        this.startSocket();
        this.initThemeToggle();
    }

    bindEvents() {
        const addBtn = document.getElementById('addMenuItemBtn');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.addItem());
        }

        const addCategoryBtn = document.getElementById('addCategoryBtn');
        if (addCategoryBtn) {
            addCategoryBtn.addEventListener('click', () => this.addCategory());
        }

        const nextTokenBtn = document.getElementById('nextToken');
        if (nextTokenBtn) {
            nextTokenBtn.addEventListener('click', () => this.processNextToken());
        }

        const skipTokenBtn = document.getElementById('skipToken');
        if (skipTokenBtn) {
            skipTokenBtn.addEventListener('click', () => this.skipNextToken());
        }
    }

    async loadCategories() {
        try {
            const res = await fetch('http://localhost:3000/api/categories');
            this.categories = await res.json();
            this.populateCategoryDropdown();
        } catch (err) {
            console.error('Failed to load categories', err);
        }
    }

    populateCategoryDropdown() {
        const select = document.getElementById('newItemCategory');
        if (!select) return;
        select.innerHTML = '<option value="">Select Category...</option>' +
            this.categories.map(c => `<option value="${c.name}">${c.icon} ${c.name}</option>`).join('');
    }

    async addCategory() {
        const nameInput = document.getElementById('newCategoryName');
        const iconInput = document.getElementById('newCategoryIcon');
        if (!nameInput || !nameInput.value.trim()) return;

        try {
            const res = await fetch('http://localhost:3000/api/categories/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: nameInput.value.trim(),
                    icon: iconInput.value.trim() || '🍽️',
                    order: this.categories.length + 1
                })
            });

            if (res.ok) {
                nameInput.value = '';
                iconInput.value = '';
                this.showNotification('Category added successfully! 🏷️');
                this.loadCategories(); // reload dropdown
            } else {
                const data = await res.json();
                this.showNotification('Error adding category: ' + data.error);
            }
        } catch (err) {
            console.error(err);
        }
    }

    async loadMenu() {
        try {
            const res = await fetch('http://localhost:3000/api/menu');
            this.menu = await res.json();
            this.renderMenu();
            this.loadLowStockAlerts(); // Refresh low-stock panel whenever menu reloads
        } catch (err) {
            console.error('Failed to load menu', err);
        }
    }

    renderMenu() {
        const container = document.getElementById('menuManagement');
        if (!container) return;
        container.innerHTML = this.menu.map(item => {
            const imgSrc = item.imageUrl || '/food-placeholder.png';
            const stock = item.stock || 0;
            const T = this.LOW_STOCK_THRESHOLD;
            const isOutOfStock   = stock === 0;
            const isLow          = stock > 0 && stock < T;
            const stockBadgeHtml = isOutOfStock
                ? `<span class="stock-badge stock-badge--out">🚫 Out of Stock</span>`
                : isLow
                    ? `<span class="stock-badge stock-badge--low">⚠️ Low Stock (${stock})</span>`
                    : `<span class="stock-badge stock-badge--ok">✅ In Stock (${stock})</span>`;
            const borderColor = isOutOfStock ? '#e74c3c' : isLow ? '#f39c12' : '#10b981';
            return `
            <div class="menu-item-admin" data-id="${item._id || item.id}" style="border-left-color:${borderColor};">
                <div style="display:flex; align-items:center; gap:12px;">
                    <img src="${imgSrc}" alt="${item.name}"
                         onerror="this.src='/food-placeholder.png'"
                         style="width:52px; height:52px; border-radius:10px; object-fit:cover; border:1.5px solid var(--border); flex-shrink:0;">
                    <div style="flex:1; min-width:0;">
                        <div style="font-weight:700; font-size:14px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            ${item.isSpecial ? '<span>⭐</span>' : ''}${item.name}
                            <small style="font-weight:400; color:var(--text-secondary);">[${item.category}] – ₹${item.price}</small>
                            ${stockBadgeHtml}
                        </div>
                    </div>
                    <span style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <button class="special-btn control-btn" title="${item.isSpecial ? 'Remove Today\'s Special' : 'Mark as Today\'s Special'}" style="
                            padding: 3px 10px; font-size: 12px; min-width:auto;
                            background: ${item.isSpecial ? 'linear-gradient(135deg,#f5a623,#e09010)' : 'var(--bg-secondary)'};
                            color: ${item.isSpecial ? '#fff' : 'var(--text-secondary)'};
                            border: 1.5px solid ${item.isSpecial ? '#f5a623' : 'var(--border)'};
                            border-radius: 20px; cursor:pointer; transition:0.3s;"
                        >${item.isSpecial ? '⭐ Special' : '☆ Set Special'}</button>
                        <label>Stock: <input type="number" class="stock-input" style="width:60px;" value="${stock}"></label>
                        <button class="update-stock-btn control-btn" style="padding: 2px 8px; font-size: 12px; min-width:auto;">Update</button>
                        <label><input type="checkbox" class="avail-checkbox" ${item.available ? 'checked' : ''}/> Available</label>
                    </span>
                </div>
                <div style="display:flex; gap:8px; align-items:center;">
                    <span style="font-size:12px; color:var(--text-secondary); white-space:nowrap;">🖼️ Image URL:</span>
                    <input type="url" class="image-url-input" value="${item.imageUrl || ''}" placeholder="Paste image URL here..."
                        style="flex:1; padding:6px 10px; border-radius:8px; border:1px solid var(--border);
                               background:var(--bg-secondary); color:var(--text-primary); font-size:12px;">
                    <button class="update-image-btn control-btn" style="padding:4px 12px; font-size:12px; min-width:auto; white-space:nowrap;">Save Image</button>
                </div>
            </div>`;
        }).join('');

        // Special toggle handlers
        container.querySelectorAll('.special-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                const itemDiv = e.target.closest('.menu-item-admin');
                const id = itemDiv.dataset.id;
                const menuItem = this.menu.find(m => (m._id || m.id) == id);
                this.toggleSpecial(id, !menuItem?.isSpecial);
            });
        });

        // attach change handlers
        container.querySelectorAll('.avail-checkbox').forEach(ch => {
            ch.addEventListener('change', e => {
                const id = e.target.closest('.menu-item-admin').dataset.id;
                this.updateAvailability(id, e.target.checked);
            });
        });

        // attach stock update handlers
        container.querySelectorAll('.update-stock-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                const itemDiv = e.target.closest('.menu-item-admin');
                const id = itemDiv.dataset.id;
                const stock = parseInt(itemDiv.querySelector('.stock-input').value, 10);
                this.updateStock(id, isNaN(stock) ? 0 : stock);
            });
        });

        // attach image URL update handlers
        container.querySelectorAll('.update-image-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                const itemDiv = e.target.closest('.menu-item-admin');
                const id = itemDiv.dataset.id;
                const imageUrl = itemDiv.querySelector('.image-url-input').value.trim();
                this.updateImageUrl(id, imageUrl);
            });
        });
    }

    async updateStock(id, stock) {
        try {
            await fetch('http://localhost:3000/api/menu/update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, stock })
            });
            this.loadMenu();
            if (stock < this.LOW_STOCK_THRESHOLD) {
                this.showLowStockToast(`Stock updated to ${stock} — this item is now low stock!`);
            }
        } catch (err) {
            console.error('Failed to update stock', err);
        }
    }

    async updateImageUrl(id, imageUrl) {
        try {
            await fetch('http://localhost:3000/api/menu/update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, imageUrl })
            });
            this.showNotification('Image updated! 🖼️');
            this.loadMenu();
        } catch (err) {
            console.error('Failed to update image URL', err);
        }
    }

    async toggleSpecial(id, isSpecial) {
        try {
            await fetch('http://localhost:3000/api/menu/special', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, isSpecial })
            });
            this.loadMenu(); // Refresh to reflect new special
            this.showNotification(
                isSpecial ? "⭐ Today's Special updated!" : "Special removed.",
                'info'
            );
        } catch (err) {
            console.error('Failed to toggle special', err);
        }
    }


    async updateAvailability(id, available) {
        try {
            await fetch('http://localhost:3000/api/menu/update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, available })
            });
        } catch (err) {
            console.error('Failed to update availability', err);
        }
    }

    async addItem() {
        const name = document.getElementById('newItemName').value.trim();
        const price = parseFloat(document.getElementById('newItemPrice').value);
        const category = document.getElementById('newItemCategory').value.trim();
        const available = document.getElementById('newItemAvailable').checked;
        const stock = parseInt(document.getElementById('newItemStock').value, 10);
        const prepTime = parseInt(document.getElementById('newItemPrepTime')?.value, 10) || 5;
        const imageUrl = (document.getElementById('newItemImageUrl')?.value || '').trim();
        const errorEl = document.getElementById('addItemError');

        if (!name || isNaN(price) || !category) {
            errorEl.textContent = 'All fields except available are required';
            return;
        }

        try {
            const res = await fetch('http://localhost:3000/api/menu/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, price, category, available, stock: isNaN(stock) ? 0 : stock, imageUrl, prepTime })
            });
            const data = await res.json();
            if (!res.ok) {
                errorEl.textContent = data.error || 'Failed to add item';
                return;
            }
            errorEl.textContent = '';
            document.getElementById('newItemName').value = '';
            document.getElementById('newItemPrice').value = '';
            document.getElementById('newItemCategory').value = '';
            document.getElementById('newItemStock').value = '0';
            if (document.getElementById('newItemPrepTime')) document.getElementById('newItemPrepTime').value = '5';
            document.getElementById('newItemAvailable').checked = true;
            if (document.getElementById('newItemImageUrl')) document.getElementById('newItemImageUrl').value = '';
            this.loadMenu();
        } catch (err) {
            console.error('Error adding item', err);
            errorEl.textContent = 'Connection error';
        }
    }

    async loadQueue() {
        try {
            const res = await fetch('http://localhost:3000/api/queue');
            this.queue = await res.json();
            this.renderQueue();

            // Update current queue stat
            const queueEl = document.getElementById('currentQueue');
            if (queueEl) queueEl.textContent = this.queue.length;

            // Wait time stat
            const waitEl = document.getElementById('avgWaitTime');
            if (waitEl) waitEl.textContent = `${Math.round(this.queue.length * 5)} min`;

            // Rush Indicator stat
            const rushBadge = document.getElementById('rushLevelBadge');
            const rushCard = document.getElementById('rushIndicatorCard');
            if (rushBadge && rushCard) {
                const len = this.queue.length;
                if (len < 5) {
                    rushBadge.textContent = 'Low';
                    rushCard.style.background = 'linear-gradient(135deg, #27ae60, #2ecc71)'; // Green
                } else if (len < 10) {
                    rushBadge.textContent = 'Medium';
                    rushCard.style.background = 'linear-gradient(135deg, #f39c12, #f1c40f)'; // Orange/Yellow
                } else {
                    rushBadge.textContent = 'High';
                    rushCard.style.background = 'linear-gradient(135deg, #c0392b, #e74c3c)'; // Red
                }
            }

        } catch (err) {
            console.error('Failed to load queue', err);
        }
    }

    renderQueue() {
        const container = document.getElementById('adminQueueList');
        if (!container) return;

        if (!this.queue || this.queue.length === 0) {
            container.innerHTML = '<p style="text-align:center; padding: 20px;">No active orders in queue</p>';
            return;
        }

        container.innerHTML = this.queue.map((order, index) => {
            const isFaculty = order.orderType === 'faculty' || order.priority === 'high';
            const priorityBadge = isFaculty
                ? `<span style="background:#f5a623; color:#fff; font-size:11px; font-weight:700; padding:2px 8px; border-radius:10px; margin-left:6px;">⭐ FACULTY</span>`
                : '';
            const borderStyle = isFaculty ? 'border-left: 4px solid #f5a623;' : '';

            return `
            <div class="queue-item ${index === 0 ? 'active' : ''}" style="${borderStyle}">
                <div class="queue-item-header">
                    <strong>Token ${order.tokenNumber} <span style="font-size: 0.85em; color: var(--primary-color);">(${order.slot || 'N/A'})</span>${priorityBadge}</strong>
                    <div style="display: flex; gap: 5px; align-items: center;">
                        <span class="status-badge status-${(order.paymentMethod || 'None').toLowerCase()}" style="font-size:10px; background:#eee; color:#333;">${order.paymentMethod || 'N/A'}</span>
                        <span class="status-badge status-${(order.paymentStatus || 'Pending').toLowerCase()}">${order.paymentStatus || 'Pending'}</span>
                        <span class="status-badge status-${order.status.toLowerCase()}">${order.status}</span>
                    </div>
                </div>
                <div>${order.customerName} - ₹${order.totalAmount}</div>
                <div style="font-size: 13px; color: #666; margin-top: 5px;">
                    ${order.items.map(i => `${i.quantity}x ${i.name || 'Item'}`).join(', ')}
                </div>
                <div style="margin-top: 10px; display: flex; gap: 5px;">
                    ${order.status === 'Waiting' ?
                    `<button class="control-btn" onclick="adminDashboard.updateOrderStatus('${order.tokenNumber}', 'Preparing')">Start Prep</button>` : ''}
                    ${order.status === 'Preparing' ?
                    `<button class="control-btn" style="background:var(--success-color);" onclick="adminDashboard.updateOrderStatus('${order.tokenNumber}', 'Ready')">Mark Ready</button>` : ''}
                    ${order.status === 'Ready' ?
                    `<button class="control-btn" style="background:var(--secondary-color);" onclick="adminDashboard.updateOrderStatus('${order.tokenNumber}', 'Completed')">Complete</button>` : ''}
                </div>
            </div>
        `;
        }).join('');
    }


    async updateOrderStatus(tokenNumber, status) {
        try {
            await fetch('http://localhost:3000/api/admin/update-status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tokenNumber, status })
            });
            this.loadQueue();
            this.loadAnalytics();
        } catch (err) {
            console.error('Failed to update status', err);
        }
    }

    processNextToken() {
        if (!this.queue || this.queue.length === 0) return;

        // Find next token waiting or preparing
        const nextOrder = this.queue.find(o => o.status === 'Waiting' || o.status === 'Preparing' || o.status === 'Ready');
        if (nextOrder) {
            let nextStatus = 'Preparing';
            if (nextOrder.status === 'Preparing') nextStatus = 'Ready';
            if (nextOrder.status === 'Ready') nextStatus = 'Completed';

            this.updateOrderStatus(nextOrder.tokenNumber, nextStatus);
        }
    }

    skipNextToken() {
        if (!this.queue || this.queue.length === 0) return;
        const nextOrder = this.queue[0];
        if (nextOrder && confirm(`Are you sure you want to skip token ${nextOrder.tokenNumber}?`)) {
            this.updateOrderStatus(nextOrder.tokenNumber, 'Completed');
        }
    }

    async loadAnalytics() {
        try {
            const res = await fetch('http://localhost:3000/api/analytics');
            const data = await res.json();

            const ordersEl = document.getElementById('totalOrders');
            if (ordersEl) ordersEl.textContent = data.totalOrders || 0;

            const revEl = document.getElementById('totalRevenue');
            if (revEl) revEl.textContent = `₹${data.totalRevenue || 0}`;

            // Peak Order Time
            const peakEl = document.getElementById('peakOrderTime');
            if (peakEl && data.peakHour) {
                peakEl.textContent = data.peakHour.label || '--';
                peakEl.title = `${data.peakHour.ordersCount} orders at peak`;
            }

            // Existing peak/least busy info panel
            const peakHourEl = document.getElementById('peakHour');
            if (peakHourEl && data.peakHour) {
                peakHourEl.textContent = `${data.peakHour.label} (${data.peakHour.ordersCount} orders)`;
            }
            const leastBusyEl = document.getElementById('leastBusy');
            if (leastBusyEl && data.leastBusy) {
                leastBusyEl.textContent = `${data.leastBusy.label} (${data.leastBusy.ordersCount} orders)`;
            }

            // Most Selling Item
            const mostSellingEl = document.getElementById('mostSellingItem');
            if (mostSellingEl && data.mostSelling && data.mostSelling.length > 0) {
                const top = data.mostSelling[0];
                mostSellingEl.innerHTML = `${top.name}<br><small style="font-size:0.75em; opacity:0.85;">${top.totalSold} sold</small>`;
            }

            // Draw rush hour chart if chart.js available and hourly data exists
            if (data.hourlyData && data.hourlyData.length > 0 && window.Chart) {
                const ctx = document.getElementById('rushHourChart');
                if (ctx) {
                    // Destroy existing chart if present
                    if (this._rushHourChart) this._rushHourChart.destroy();
                    const labels = Array.from({ length: 24 }, (_, i) => {
                        const ampm = i >= 12 ? 'PM' : 'AM';
                        const h = i % 12 || 12;
                        return `${h}${ampm}`;
                    });
                    this._rushHourChart = new Chart(ctx, {
                        type: 'bar',
                        data: {
                            labels,
                            datasets: [{
                                label: 'Orders',
                                data: data.hourlyData,
                                backgroundColor: data.hourlyData.map((v, i) =>
                                    i === data.peakHour.hour ? '#ffb703' : 'rgba(108,77,255,0.6)'
                                ),
                                borderRadius: 4
                            }]
                        },
                        options: {
                            responsive: true,
                            plugins: { legend: { display: false } },
                            scales: {
                                y: { beginAtZero: true, ticks: { stepSize: 1 } }
                            }
                        }
                    });
                }
            }

        } catch (err) {
            console.error('Failed to load analytics', err);
        }
    }

    showNotification(message, type = 'info') {
        const modal = document.getElementById('notificationModal');
        const textEl = document.getElementById('notificationText');
        if (!modal || !textEl) return;

        textEl.textContent = message;
        modal.style.display = 'flex';
        setTimeout(() => modal.style.display = 'none', 5000);
    }

    startSocket() {
        this.socket.on('newOrder', (order) => {
            this.loadQueue();
            this.loadAnalytics();
            if (order && order.tokenNumber) {
                const itemsStr = (order.items || []).map(i => `${i.quantity}x ${i.name || 'Item'}`).join(', ');
                this.showNotification(`New Order! Token ${order.tokenNumber} by ${order.customerName}: ${itemsStr}`);
            }
        });
        this.socket.on('statusUpdate', () => {
            this.loadQueue();
            this.loadAnalytics();
        });
        this.socket.on('menuUpdate', () => {
            this.loadLowStockAlerts();
        });
        this.socket.on('lowStockAlert', (items) => {
            if (!items || items.length === 0) return;
            this.loadLowStockAlerts();
            const outOfStock = items.filter(i => i.stock === 0);
            const lowOnly    = items.filter(i => i.stock > 0);
            if (outOfStock.length > 0) {
                const names = outOfStock.map(i => i.name).join(', ');
                this.showLowStockToast(`🚫 OUT OF STOCK: ${names}`, 'critical');
            } else if (lowOnly.length > 0) {
                const names = lowOnly.map(i => `${i.name} (${i.stock} left)`).join(', ');
                this.showLowStockToast(`⚠️ Low Stock: ${names}`, 'warning');
            }
        });
        this.socket.on('newRating', (order) => {
            this.loadRatings();
            if (order.rating >= 4) {
                this.showNotification(`New ${order.rating}★ rating! 🎉`, 'success');
            }
        });
    }

    async loadRatings() {
        try {
            const res = await fetch('http://localhost:3000/api/admin/ratings');
            const ratings = await res.json();
            const container = document.getElementById('ratingsList');
            if (!container) return;

            if (!ratings || ratings.length === 0) {
                container.innerHTML = '<p style="color:var(--text-secondary); text-align:center; padding: 20px;">No ratings yet</p>';
                return;
            }

            container.innerHTML = ratings.map(r => {
                const date = new Date(r.createdAt).toLocaleDateString('en-IN', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
                const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
                return `
                <div style="background:var(--bg-primary); border:1px solid var(--border); border-radius:10px; padding:15px; display:flex; flex-direction:column; gap:6px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                        <div>
                            <span style="font-weight:700;">${r.customerName}</span> <span style="font-size:12px; color:var(--text-secondary);">(${r.tokenNumber})</span>
                            <div style="color:#f5a623; font-size:16px;">${stars}</div>
                        </div>
                        <span style="font-size:11px; color:var(--text-secondary);">${date}</span>
                    </div>
                    ${r.feedback ? `<div style="font-style:italic; font-size:13px; color:var(--text-secondary); background:var(--bg-secondary); padding:8px 12px; border-radius:6px;">"${r.feedback}"</div>` : ''}
                    <div style="font-size:11px; color:#888;">Ordered: ${r.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}</div>
                </div>`;
            }).join('');
        } catch (e) {
            console.error('Failed to load ratings', e);
        }
    }

    async loadLowStockAlerts() {
        try {
            const res = await fetch(`http://localhost:3000/api/menu/low-stock?threshold=${this.LOW_STOCK_THRESHOLD}`);
            const data = await res.json();
            const panel = document.getElementById('lowStockPanel');
            const list  = document.getElementById('lowStockList');
            const title = document.getElementById('lowStockTitle');
            if (!panel || !list) return;

            const items = data.items || [];
            if (items.length === 0) {
                panel.style.display = 'none';
                return;
            }

            const outCount = items.filter(i => i.stock === 0).length;
            const lowCount = items.filter(i => i.stock > 0).length;
            let titleStr = '';
            if (outCount > 0 && lowCount > 0) titleStr = `⚠️ ${outCount} out of stock, ${lowCount} running low`;
            else if (outCount > 0) titleStr = `🚫 ${outCount} item${outCount > 1 ? 's' : ''} out of stock`;
            else titleStr = `⚠️ ${lowCount} item${lowCount > 1 ? 's' : ''} running low`;
            if (title) title.textContent = titleStr;

            list.innerHTML = items.map(item => {
                const isOut = item.stock === 0;
                return `
                <div style="
                    display:flex; align-items:center; gap:8px;
                    background:${isOut ? '#ffd5d5' : '#fff3cd'};
                    border:1.5px solid ${isOut ? '#e74c3c' : '#f39c12'};
                    border-radius:10px; padding:8px 14px; font-size:13px; font-weight:600;
                ">
                    <span style="font-size:18px;">${isOut ? '🚫' : '⚠️'}</span>
                    <span style="color:${isOut ? '#c0392b' : '#856404'};">${item.name}</span>
                    <span class="${isOut ? 'stock-badge stock-badge--out' : 'stock-badge stock-badge--low'}">
                        ${isOut ? 'Out of Stock' : `${item.stock} left`}
                    </span>
                </div>`;
            }).join('');

            panel.style.display = 'block';
        } catch (e) {
            console.error('Failed to load low stock alerts', e);
        }
    }

    showLowStockToast(message, type = 'warning') {
        const modal = document.getElementById('notificationModal');
        const textEl = document.getElementById('notificationText');
        const contentEl = modal?.querySelector('.notification-content');
        if (!modal || !textEl) return;

        if (contentEl) {
            contentEl.style.background = type === 'critical'
                ? 'linear-gradient(135deg, #c0392b, #e74c3c)'
                : 'linear-gradient(135deg, #f39c12, #e67e22)';
        }
        textEl.textContent = message;
        modal.style.display = 'flex';
        setTimeout(() => {
            modal.style.display = 'none';
            if (contentEl) contentEl.style.background = '';
        }, 6000);
    }

    initThemeToggle() {
        const btn = document.getElementById('adminThemeBtn');
        const defaultContainer = document.querySelector('.container');

        // Check local storage for theme
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme && defaultContainer) {
            defaultContainer.className = `container ${savedTheme}-theme admin-container`;
        }

        if (btn && defaultContainer) {
            btn.addEventListener('click', () => {
                const isDark = defaultContainer.classList.contains('dark-theme');
                const newTheme = isDark ? 'light' : 'dark';

                defaultContainer.className = `container ${newTheme}-theme admin-container`;
                localStorage.setItem('theme', newTheme);
            });
        }
    }
}

// instantiate
window.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('adminDashboard')) {
        window.adminDashboard = new AdminDashboard();
    }
});