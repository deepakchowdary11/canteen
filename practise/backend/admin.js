class CanteenAdmin {
    constructor() {
        this.currentQueue = [];
        this.socket = io('http://localhost:3000');
        this.chart = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.startUpdates();
        this.initThemeToggle();
        this.loadAnalytics();
    }

    bindEvents() {
        document.getElementById('nextToken').addEventListener('click', () => {
            this.nextToken();
        });

        document.getElementById('skipToken').addEventListener('click', () => {
            this.skipToken();
        });

        this.socket.on('newOrder', () => {
            this.updateQueue();
            this.updateStats();
        });

        this.socket.on('statusUpdate', () => {
            this.updateQueue();
            this.updateStats();
        });
    }

    async updateQueue() {
        const res = await fetch('http://localhost:3000/api/queue');
        this.currentQueue = await res.json();
        this.renderQueue();
    }

    renderQueue() {
        const container = document.getElementById('adminQueueList');
        container.innerHTML = this.currentQueue.map((order, index) => `
            <div class="queue-item">
                <div>
                    <div class="token">${order.tokenNumber}</div>
                    <small>${order.customerName} - ₹${order.totalAmount}</small>
                </div>
                <div style="display: flex; gap: 5px;">
                    <select onchange="admin.updateStatus('${order.tokenNumber}', this.value)">
                        <option value="Waiting" ${order.status === 'Waiting' ? 'selected' : ''}>Waiting</option>
                        <option value="Preparing" ${order.status === 'Preparing' ? 'selected' : ''}>Preparing</option>
                        <option value="Ready" ${order.status === 'Ready' ? 'selected' : ''}>Ready</option>
                        <option value="Completed" ${order.status === 'Completed' ? 'selected' : ''}>Completed</option>
                    </select>
                </div>
            </div>
        `).join('');
    }

    async updateStatus(tokenNumber, status) {
        await fetch('http://localhost:3000/api/admin/update-status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tokenNumber, status })
        });
    }

    async nextToken() {
        if (this.currentQueue.length > 0) {
            await this.updateStatus(this.currentQueue[0].tokenNumber, 'Preparing');
        }
    }

    async skipToken() {
        if (this.currentQueue.length > 1) {
            await this.updateStatus(this.currentQueue[0].tokenNumber, 'Waiting');
            await this.updateStatus(this.currentQueue[1].tokenNumber, 'Preparing');
        }
    }

    async updateStats() {
        const res = await fetch('http://localhost:3000/api/analytics');
        const stats = await res.json();

        document.getElementById('totalOrders').textContent = stats.totalOrders;
        document.getElementById('totalRevenue').textContent = `₹${stats.totalRevenue}`;
        document.getElementById('currentQueue').textContent = this.currentQueue.length;
        
        // Update chart
        this.updateRushHourChart(stats.hourlyData);
    }

    updateRushHourChart(hourlyData) {
        const ctx = document.getElementById('rushHourChart').getContext('2d');
        
        if (this.chart) this.chart.destroy();

        this.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: hourlyData.map(h => `${h.hour}:00`),
                datasets: [{
                    label: 'Orders',
                    data: hourlyData.map(h => h.ordersCount),
                    backgroundColor: 'rgba(59, 130, 246, 0.8)',
                    borderColor: 'rgba(59, 130, 246, 1)',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });

        if (hourlyData.length > 0) {
            const peak = hourlyData.reduce((max, curr) => curr.ordersCount > max.ordersCount ? curr : max);
            const least = hourlyData.reduce((min, curr) => curr.ordersCount < min.ordersCount ? curr : min);
            
            document.getElementById('peakHour').textContent = `${peak.hour}:00 (${peak.ordersCount} orders)`;
            document.getElementById('leastBusy').textContent = `${least.hour}:00 (${least.ordersCount} orders)`;
        }
    }

    async loadAnalytics() {
        const res = await fetch('http://localhost:3000/api/analytics');
        const data = await res.json();
        this.updateRushHourChart(data.hourlyData);
    }

    startUpdates() {
        setInterval(() => {
            this.updateQueue();
            this.updateStats();
        }, 3000);
        
        this.updateQueue();
        this.updateStats();
    }

    initThemeToggle() {
        document.getElementById('adminThemeBtn').addEventListener('click', () => {
            document.body.classList.toggle('dark-theme');
            document.body.classList.toggle('light-theme');
        });
    }
}

const admin = new CanteenAdmin();
