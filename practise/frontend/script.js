console.log("script.js loaded and executing");
class CanteenCustomer {
    constructor() {
        this.cart = {};
        this.myOrder = null;
        this.categories = [];
        this.activeCategory = 'All';
        this.isFacultyOrder = false;
        this.socket = io('http://localhost:3000');
        this.init();
    }

    init() {
        this.bindEvents();
        this.initHungerMeter();
        this.initFoodJokes();
        this.startHungryAlarm();
        this.loadTopItems();
        this.loadStudentLeaderboard();
        this.loadCategories();
        this.loadMenu();
        this.loadSlots();
        this.loadQueueWarning();
        this.loadTodaySpecial();
        this.startQueueUpdates();
        this.initThemeToggle();
        this.updateLiveStatus();
        this.loadOrderHistory();
    }

    initHungerMeter() {
        const levels = [
            { emoji: '🥨', text: 'Slightly Peckish' },
            { emoji: '🍕', text: 'Pizza Dreams...' },
            { emoji: '🍔', text: 'Burger Hungry!' },
            { emoji: '🍟', text: 'Need Fries ASAP!' },
            { emoji: '🦖', text: 'Ready to Eat a Dinosaur!' },
            { emoji: '🍪', text: 'Cookie Monster Mode' },
            { emoji: '🍜', text: 'Ramen Rescue Needed' }
        ];

        const randomLevel = levels[Math.floor(Math.random() * levels.length)];
        const emojiEl = document.getElementById('hungerEmoji');
        const textEl = document.getElementById('hungerText');

        if (emojiEl && textEl) {
            emojiEl.textContent = randomLevel.emoji;
            textEl.textContent = randomLevel.text;
        }
    }

    initFoodJokes() {
        const jokes = [
            "Why did the student eat their homework? Because the teacher said it was a piece of cake! 🍰",
            "What do you call a fake noodle? An Impasta! 🍝",
            "Why don't scientists trust atoms? Because they make up everything, even sandwiches! 🥪",
            "What did the structural engineer say to the burger? 'We need to discuss your foundation.' 🍔",
            "I'm on a seafood diet. I see food and I eat it! 🍤",
            "What’s the best thing to put in a pie? Your teeth! 🥧",
            "Why was the math book sad? Because it had too many problems and no snacks. 🥨",
            "Life is uncertain. Eat dessert first! 🍦",
            "Don't go breaking my heart... I couldn't if I fried! 🍳"
        ];
        
        const randomJoke = jokes[Math.floor(Math.random() * jokes.length)];
        const jokeEl = document.getElementById('foodJokeSection');
        if (jokeEl) {
            jokeEl.textContent = `😂 Food For Thought: "${randomJoke}"`;
        }
    }

    startHungryAlarm() {
        if (this.hungryAlarmTimer) clearTimeout(this.hungryAlarmTimer);
        this.hungryAlarmTimer = setTimeout(() => {
            if (Object.keys(this.cart).length === 0) {
                this.showNotification("🍕 Still undecided? Your stomach is starting to growl! Better grab something fast!", "warning");
            } else {
                this.showNotification("🤔 Thinking about adding more? Your snacks are waiting to be ordered! 🍔", "warning");
            }
        }, 60000); // 1 minute
    }

    bindEvents() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                e.target.classList.add('active');
                document.getElementById(e.target.dataset.tab).classList.add('active');

                // Auto-refresh order history when My Orders tab is clicked
                if (e.target.dataset.tab === 'orders') {
                    this.loadOrderHistory();
                }
            });
        });

        // Customer name
        document.getElementById('customerName').addEventListener('input', (e) => {
            this.toggleGenerateBtn();
        });

        // Search bar
        const searchInput = document.getElementById('menuSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const term = e.target.value.toLowerCase().trim();
                let filtered = this.menu || [];

                if (term) {
                    filtered = filtered.filter(m => m.name.toLowerCase().includes(term));
                }

                if (this.activeCategory !== 'All') {
                    filtered = filtered.filter(m => m.category === this.activeCategory);
                }

                this.renderMenu(filtered, true);
            });
        }

        // Generate token
        document.getElementById('generateToken').addEventListener('click', () => {
            this.generateToken();
        });

        // Socket events
        this.socket.on('newOrder', (order) => {
            this.updateQueue();
            this.loadQueueWarning(); // Refresh warning when new order arrives
        });

        this.socket.on('statusUpdate', (order) => {
            if (this.myOrder && this.myOrder.tokenNumber === order.tokenNumber) {
                this.myOrder = order;
                this.updateOrderStatus();
            }
            this.updateQueue();
            this.loadOrderHistory(); // Refresh statuses in history
        });

        this.socket.on('menuUpdate', (menu) => {
            this.menu = menu;
            this.renderMenu(menu);
            this.updateTotal();
            this.renderComboBuilder();
        });
    }

    async loadMenu() {
        const res = await fetch('http://localhost:3000/api/menu');
        const menu = await res.json();
        this.menu = menu;
        this.renderMenu(menu);
        this.renderComboBuilder();
        this.showRandomSuggestion();
    }

    showRandomSuggestion() {
        const panel = document.getElementById('suggestionPanel');
        if (!panel || !this.menu || this.menu.length === 0) return;

        const availableItems = this.menu.filter(item => item.available && item.stock > 0);
        if (availableItems.length === 0) {
            panel.style.display = 'none';
            return;
        }

        const randomItem = availableItems[Math.floor(Math.random() * availableItems.length)];
        
        panel.innerHTML = `
            <div style="display:flex; align-items:center; gap:15px;">
                <div style="font-size:30px;">🎁</div>
                <div style="flex:1;">
                    <div style="font-size:10px; font-weight:700; text-transform:uppercase; color:var(--accent); letter-spacing:1px; margin-bottom:2px;">Try Something New</div>
                    <div style="font-size:16px; font-weight:800; color:var(--text-primary);">${randomItem.name}</div>
                    <div style="font-size:13px; color:var(--text-secondary);">₹${randomItem.price} · Only ${randomItem.stock} left in stock!</div>
                </div>
                <button onclick="customer.incrementItem('${randomItem._id || randomItem.id}'); customer.showNotification('Great choice! Added to cart 🎉', 'success');" 
                        style="background:var(--accent); color:#fff; border:none; padding:8px 16px; border-radius:20px; font-weight:700; cursor:pointer; font-size:13px; box-shadow:0 4px 10px rgba(108,77,255,0.2);">
                    Add to Cart
                </button>
                <button onclick="customer.showRandomSuggestion()" style="background:none; border:none; color:var(--text-secondary); cursor:pointer; font-size:18px;" title="See another suggestion">🔄</button>
            </div>
        `;
        panel.style.display = 'block';
    }

    renderComboBuilder() {
        const mainSelect = document.getElementById('comboMain');
        const sideSelect = document.getElementById('comboSide');
        const drinkSelect = document.getElementById('comboDrink');

        if (!mainSelect || !sideSelect || !drinkSelect) return;

        const availableItems = (this.menu || []).filter(item => item.available && item.stock > 0);
        
        const buildOptions = (defaultText) => {
            return `<option value="">${defaultText}</option>` + availableItems.map(item => `
                <option value="${item._id || item.id}" data-price="${item.price}">${item.name} - ₹${item.price}</option>
            `).join('');
        };

        mainSelect.innerHTML = buildOptions('Select Main...');
        sideSelect.innerHTML = buildOptions('Select Side...');
        drinkSelect.innerHTML = buildOptions('Select Drink...');

        this.updateComboTotal();
    }

    updateComboTotal() {
        const mainSelect = document.getElementById('comboMain');
        const sideSelect = document.getElementById('comboSide');
        const drinkSelect = document.getElementById('comboDrink');

        if (!mainSelect || !sideSelect || !drinkSelect) return;

        let total = 0;
        if (mainSelect.selectedIndex > 0) total += parseFloat(mainSelect.options[mainSelect.selectedIndex].dataset.price);
        if (sideSelect.selectedIndex > 0) total += parseFloat(sideSelect.options[sideSelect.selectedIndex].dataset.price);
        if (drinkSelect.selectedIndex > 0) total += parseFloat(drinkSelect.options[drinkSelect.selectedIndex].dataset.price);

        const totalEl = document.getElementById('comboTotal');
        if (totalEl) totalEl.textContent = `₹${total}`;
    }

    addComboToCart() {
        const mainId = document.getElementById('comboMain').value;
        const sideId = document.getElementById('comboSide').value;
        const drinkId = document.getElementById('comboDrink').value;
        
        if (!mainId && !sideId && !drinkId) {
            this.showNotification('Please select at least one item for your combo.', 'warning');
            return;
        }

        if (mainId) this.incrementItem(mainId);
        if (sideId) this.incrementItem(sideId);
        if (drinkId) this.incrementItem(drinkId);

        // Reset inputs
        document.getElementById('comboMain').value = '';
        document.getElementById('comboSide').value = '';
        document.getElementById('comboDrink').value = '';
        this.updateComboTotal();

        this.showNotification('Combo added to cart! 🍔🍤🥤', 'success');
    }

    async loadSlots() {
        try {
            const res = await fetch('http://localhost:3000/api/slots');
            const ObjectSlots = await res.json();
            const slotSelect = document.getElementById('slotSelect');
            if (!slotSelect) return;

            slotSelect.innerHTML = '<option value="Instant">-- Order Now (Instant) --</option>';

            ObjectSlots.forEach(slot => {
                const opt = document.createElement('option');
                opt.value = slot.timeRange;
                const available = slot.maxLimit - slot.currentBookings;
                const ratio = slot.currentBookings / slot.maxLimit;

                let label = '';
                if (available <= 0) {
                    label = `[FULL]`;
                    opt.disabled = true;
                    opt.style.color = 'red';
                } else if (available <= 3 || ratio >= 0.8) {
                    label = `[ALMOST FULL]`;
                    opt.style.color = '#e67e22'; // Orange
                } else {
                    label = `[AVAILABLE]`;
                }

                opt.textContent = `${slot.timeRange} - ${label} (${slot.currentBookings}/${slot.maxLimit} booked)`;
                slotSelect.appendChild(opt);
            });
        } catch (e) {
            console.error("Failed to load slots", e);
        }
    }

    async loadTopItems() {
        try {
            const res = await fetch('http://localhost:3000/api/analytics/top-items-yesterday');
            const topItems = await res.json();

            const section = document.getElementById('topItemsSection');
            const container = document.getElementById('topItemsContainer');

            if (!section || !container) return;

            if (topItems && topItems.length > 0) {
                section.style.display = 'block';
                container.innerHTML = topItems.map((item, index) => `
                    <div style="
                        flex: 0 0 auto; 
                        width: 140px; 
                        padding: 15px; 
                        background: linear-gradient(135deg, var(--bg-primary), var(--bg-secondary)); 
                        border: 2px solid ${index === 0 ? '#ffb703' : 'var(--border)'}; 
                        border-radius: 12px; 
                        text-align: center;
                        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                        cursor: pointer;
                        transition: transform 0.2s;"
                        onclick="const s = document.getElementById('menuSearch'); if (s) { s.value = '${item.name}'; s.dispatchEvent(new Event('input')); }"
                        onmouseover="this.style.transform='translateY(-5px)'"
                        onmouseout="this.style.transform='translateY(0)'"
                    >
                        <div style="font-size: 24px; margin-bottom: 5px;">${index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}</div>
                        <h4 style="font-size: 14px; margin-bottom: 5px; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.name}</h4>
                        <div style="color: var(--accent); font-weight: bold; font-size: 12px;">₹${item.price}</div>
                        <div style="color: var(--text-secondary); font-size: 11px; margin-top: 5px;">${item.totalOrdered} ordered</div>
                    </div>
                `).join('');
            } else {
                section.style.display = 'none';
            }
        } catch (e) {
            console.error("Failed to load top items", e);
        }
    }

    async loadStudentLeaderboard() {
        try {
            const res = await fetch('http://localhost:3000/api/analytics/leaderboard');
            const leaderboard = await res.json();

            const section = document.getElementById('studentLeaderboardSection');
            const container = document.getElementById('studentLeaderboardContainer');

            if (!section || !container) return;

            if (leaderboard && leaderboard.length > 0) {
                section.style.display = 'block';
                container.innerHTML = leaderboard.slice(0, 3).map((student, index) => {
                    let trophy = '';
                    let border = 'var(--border)';
                    if (index === 0) { trophy = '👑'; border = '#ffea00'; }
                    else if (index === 1) { trophy = '🥈'; border = '#C0C0C0'; }
                    else if (index === 2) { trophy = '🥉'; border = '#cd7f32'; }
                    else { trophy = '⭐'; }

                    return `
                    <div style="
                        flex: 0 0 auto; 
                        width: 140px; 
                        padding: 15px; 
                        background: linear-gradient(135deg, var(--bg-primary), var(--bg-secondary)); 
                        border: 2px solid ${border}; 
                        border-radius: 12px; 
                        text-align: center;
                        box-shadow: 0 4px 6px rgba(0,0,0,0.05);
                        transition: transform 0.2s;"
                        onmouseover="this.style.transform='translateY(-3px)'"
                        onmouseout="this.style.transform='translateY(0)'"
                    >
                        <div style="font-size: 22px; margin-bottom: 5px;">${trophy}</div>
                        <h4 style="font-size: 14px; margin-bottom: 5px; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${student.customerName}</h4>
                        <div style="color: #27ae60; font-weight: bold; font-size: 16px;">${student.totalOrders}</div>
                        <div style="color: var(--text-secondary); font-size: 10px; text-transform:uppercase;">Orders Placed</div>
                    </div>
                    `;
                }).join('');
            } else {
                section.style.display = 'none';
            }
        } catch (e) {
            console.error("Failed to load student leaderboard", e);
        }
    }

    async loadQueueWarning() {
        try {
            const res = await fetch('http://localhost:3000/api/queue-status');
            const status = await res.json();
            const banner = document.getElementById('queueWarningBanner');
            if (!banner) return;

            if (status.warningLevel === 'normal' || !status.warningMessage) {
                banner.style.display = 'none';
                return;
            }

            // Style based on level
            if (status.warningLevel === 'critical') {
                banner.style.background = 'linear-gradient(135deg, #c0392b, #e74c3c)';
                banner.style.color = '#fff';
                banner.style.border = '2px solid #c0392b';
            } else {
                banner.style.background = 'linear-gradient(135deg, #f39c12, #e67e22)';
                banner.style.color = '#fff';
                banner.style.border = '2px solid #e67e22';
            }

            banner.innerHTML = `
                <span>${status.warningMessage}</span>
                <button onclick="this.parentElement.style.display='none'" style="
                    margin-left:12px; background:rgba(255,255,255,0.2); border:none;
                    color:#fff; border-radius:50%; width:22px; height:22px; cursor:pointer;
                    font-size:14px; line-height:1; vertical-align:middle;">✕</button>
            `;
            banner.style.display = 'block';

            // Update progress bar stats
            const progressText = document.getElementById('queueProgressText');
            const progressDetail = document.getElementById('queueProgressDetail');
            const progressBar = document.getElementById('queueProgressBar');
            
            if (progressText && progressDetail && progressBar) {
                const total = status.todayTotalCount || 0;
                const completed = status.todayCompletedCount || 0;
                const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
                
                progressText.textContent = `${percent}% Complete`;
                progressDetail.textContent = `${completed}/${total} Orders`;
                progressBar.style.width = `${percent}%`;
            }
        } catch (e) {
            console.error('Failed to load queue warning', e);
        }
    }

    async loadCategories() {

        try {
            const res = await fetch('http://localhost:3000/api/categories');
            this.categories = await res.json();
            this.renderCategoryTabs();
        } catch (err) {
            console.error('Failed to load categories', err);
        }
    }

    async loadTodaySpecial() {
        try {
            const res = await fetch('http://localhost:3000/api/menu/today-special');
            const special = await res.json();
            const section = document.getElementById('todaySpecialSection');
            if (!section) return;

            if (!special) {
                section.style.display = 'none';
                return;
            }

            this.todaySpecial = special; // store for cart action

            const nameEl = document.getElementById('todaySpecialName');
            const priceEl = document.getElementById('todaySpecialPrice');
            const addBtn = document.getElementById('addSpecialToCart');

            if (nameEl) nameEl.textContent = special.name;
            if (priceEl) priceEl.textContent = `₹${special.price}  •  Stock: ${special.stock}`;
            if (addBtn) {
                addBtn.onclick = () => {
                    if (!special.available || special.stock <= 0) {
                        this.showNotification('This item is currently unavailable', 'error');
                        return;
                    }
                    const id = special._id || special.id;
                    this.incrementItem(id);
                    this.showNotification(`${special.name} added to cart! 🎉`, 'success');
                };
            }

            section.style.display = 'block';
        } catch (e) {
            console.error('Failed to load today\'s special', e);
        }
    }


    renderCategoryTabs() {
        const container = document.getElementById('categoryTabs');
        if (!container) return;

        let tabsHTML = `<button class="category-tab ${this.activeCategory === 'All' ? 'active' : ''}" data-category="All" style="padding: 8px 16px; border-radius: 20px; border: none; background: ${this.activeCategory === 'All' ? 'var(--accent)' : 'var(--bg-secondary)'}; color: ${this.activeCategory === 'All' ? '#fff' : 'var(--text-primary)'}; cursor: pointer; white-space: nowrap; transition: 0.3s; font-weight: bold;">All</button>`;

        if (this.categories && this.categories.length) {
            tabsHTML += this.categories.map(c => `
                <button class="category-tab ${this.activeCategory === c.name ? 'active' : ''}" data-category="${c.name}" style="padding: 8px 16px; border-radius: 20px; border: none; background: ${this.activeCategory === c.name ? 'var(--accent)' : 'var(--bg-secondary)'}; color: ${this.activeCategory === c.name ? '#fff' : 'var(--text-primary)'}; cursor: pointer; white-space: nowrap; transition: 0.3s; font-weight: bold;">
                    ${c.icon || ''} ${c.name}
                </button>
            `).join('');
        }

        container.innerHTML = tabsHTML;

        // Bind clicks
        container.querySelectorAll('.category-tab').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.activeCategory = e.target.closest('button').dataset.category;
                this.renderCategoryTabs(); // Re-render tabs for styling

                // Filter menu
                const term = document.getElementById('menuSearch')?.value.toLowerCase().trim() || '';
                let filtered = this.menu;

                if (term) {
                    filtered = filtered.filter(m => m.name.toLowerCase().includes(term));
                }

                if (this.activeCategory !== 'All') {
                    filtered = filtered.filter(m => m.category === this.activeCategory);
                }

                this.renderMenu(filtered, true);
            });
        });
    }

    renderMenu(menu, isFiltered = false) {
        // if no menu passed (and not filtering), use stored full list
        if (!isFiltered) {
            menu = menu && menu.length ? menu : (this.menu || []);
        }
        const container = document.getElementById('menuGrid');
        if (!menu || menu.length === 0) {
            container.innerHTML = '<p style="text-align:center; width:100%">No items found</p>';
        } else {
            const LOW = 5;
            const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;
            container.innerHTML = menu.map(item => {
                const isAvailable = item.available && item.stock > 0;
                const isLow = isAvailable && item.stock < LOW;
                const imgSrc = item.imageUrl || '/food-placeholder.png';
                const isNew = item.createdAt && (Date.now() - new Date(item.createdAt).getTime() < THREE_DAYS);
                const newBadgeHtml = isNew ? `<span style="background:linear-gradient(135deg,#ff4757,#ff6b81);color:#fff;font-size:9px;font-weight:800;padding:2px 6px;border-radius:12px;margin-left:6px;text-transform:uppercase;letter-spacing:0.5px;box-shadow:0 2px 4px rgba(255,71,87,0.3);">New</span>` : '';

                return `
                <div class="menu-item ${!isAvailable ? 'unavailable' : ''}" data-id="${item._id || item.id}" data-price="${item.price}"
                     style="padding:0; overflow:hidden; display:flex; flex-direction:column;">
                    <div style="position:relative; width:100%; height:140px; overflow:hidden; background:var(--bg-secondary);">
                        <img src="${imgSrc}" alt="${item.name}"
                             onerror="this.src='/food-placeholder.png'"
                             style="width:100%; height:100%; object-fit:cover; display:block; transition:transform 0.35s ease;"
                             onmouseover="this.style.transform='scale(1.07)'"
                             onmouseout="this.style.transform='scale(1)'">
                        ${!isAvailable
                            ? `<div style="position:absolute;inset:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;">
                                <span style="color:#fff;font-weight:800;font-size:13px;background:rgba(220,40,40,0.85);padding:4px 12px;border-radius:20px;">🚫 Out of Stock</span>
                               </div>`
                            : isLow
                                ? `<div style="position:absolute;top:8px;left:8px;background:rgba(243,156,18,0.92);color:#fff;font-size:11px;font-weight:800;padding:3px 10px;border-radius:20px;box-shadow:0 2px 6px rgba(0,0,0,0.2);animation:pulse 1.5s infinite;">
                                    ⚠️ Only ${item.stock} left!
                                   </div>`
                                : ''}
                    </div>
                    <div style="padding:12px 14px; flex:1; display:flex; flex-direction:column; gap:6px;">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                            <h4 style="margin:0; font-size:14px; font-weight:700; line-height:1.3; display:flex; align-items:center;">
                                ${item.name}${newBadgeHtml}
                            </h4>
                            <div class="price" style="white-space:nowrap; flex-shrink:0;">
                                ₹${item.price}
                                ${isAvailable ? `<small style="color:${isLow ? '#e67e22' : '#888'}; display:block; font-size:11px; text-align:right; font-weight:${isLow ? '700' : '400'};">Stock: ${item.stock}</small>` : ''}
                            </div>
                        </div>
                        ${isAvailable ? `
                            <div class="quantity-selector" style="margin-top:auto;">
                                <button onclick="customer.decrementItem('${item._id || item.id}')">-</button>
                                <span class="quantity">${this.cart[item._id || item.id]?.quantity || 0}</span>
                                <button onclick="customer.incrementItem('${item._id || item.id}')">+</button>
                            </div>
                        ` : ''}
                    </div>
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
            this.showSuggestions(menuItem); // Smart suggestion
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

    // Rule-based suggestion map: keyword → list of suggested keywords to match
    getSuggestions(menuItem) {
        const name = menuItem.name.toLowerCase();
        const category = (menuItem.category || '').toLowerCase();

        const rules = [
            { match: ['biryani'], suggest: ['cold drink', 'raita', 'dessert', 'water'] },
            { match: ['dosa', 'idli', 'vada', 'south indian'], suggest: ['coffee', 'tea', 'sambar', 'chutney'] },
            { match: ['burger', 'sandwich', 'wrap'], suggest: ['fries', 'cold drink', 'milkshake'] },
            { match: ['pizza'], suggest: ['cold drink', 'garlic bread', 'fries'] },
            { match: ['noodles', 'pasta', 'fried rice'], suggest: ['soup', 'cold drink'] },
            { match: ['coffee', 'tea'], suggest: ['biscuit', 'cake', 'snack', 'sandwich'] },
            { match: ['chicken', 'mutton', 'fish', 'meat'], suggest: ['raita', 'cold drink', 'naan', 'roti'] },
            { match: ['main course', 'meal'], suggest: ['cold drink', 'dessert', 'water'] },
        ];

        const suggestedKeywords = [];
        for (const rule of rules) {
            const matches = rule.match.some(kw => name.includes(kw) || category.includes(kw));
            if (matches) {
                suggestedKeywords.push(...rule.suggest);
                break;
            }
        }

        if (!suggestedKeywords.length) return [];

        // Find real menu items matching the suggested keywords (that aren't already in cart)
        return (this.menu || []).filter(m => {
            const mName = m.name.toLowerCase();
            const alreadySuggested = (m._id || m.id) == (menuItem._id || menuItem.id);
            const inCart = this.cart[m._id || m.id]?.quantity > 0;
            const matchesSuggest = suggestedKeywords.some(kw => mName.includes(kw));
            return !alreadySuggested && !inCart && matchesSuggest && m.available && m.stock > 0;
        }).slice(0, 3);
    }

    showSuggestions(menuItem) {
        const suggestions = this.getSuggestions(menuItem);
        const panel = document.getElementById('suggestionPanel');
        if (!panel) return;

        if (!suggestions.length) {
            panel.style.display = 'none';
            return;
        }

        // Clear any auto-hide timeout
        if (this._suggestionTimeout) clearTimeout(this._suggestionTimeout);

        panel.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                <strong style="color:var(--accent);">🤖 You might also like...</strong>
                <button onclick="customer.hideSuggestions()" style="background:none; border:none; cursor:pointer; font-size:18px; color:var(--text-secondary);">&times;</button>
            </div>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
                ${suggestions.map(item => `
                    <div style="
                        flex:1;
                        min-width:100px;
                        padding:10px;
                        background:var(--bg-secondary);
                        border:1.5px solid var(--border);
                        border-radius:10px;
                        text-align:center;
                        cursor:pointer;
                        transition:transform 0.2s, box-shadow 0.2s;"
                        onmouseover="this.style.transform='translateY(-3px)'; this.style.boxShadow='0 6px 16px rgba(0,0,0,0.15)'"
                        onmouseout="this.style.transform=''; this.style.boxShadow=''"
                    >
                        <div style="font-weight:600; font-size:13px; margin-bottom:4px; color:var(--text-primary);">${item.name}</div>
                        <div style="color:var(--accent); font-size:12px; margin-bottom:8px;">₹${item.price}</div>
                        <button onclick="customer.addSuggestedItem('${item._id || item.id}')" style="
                            padding:5px 12px;
                            border:none;
                            border-radius:20px;
                            background:var(--accent);
                            color:#fff;
                            font-size:12px;
                            cursor:pointer;
                            font-weight:bold;">+ Add</button>
                    </div>
                `).join('')}
            </div>
        `;
        panel.style.display = 'block';

        // Auto-hide after 8 seconds
        this._suggestionTimeout = setTimeout(() => this.hideSuggestions(), 8000);
    }

    hideSuggestions() {
        const panel = document.getElementById('suggestionPanel');
        if (panel) panel.style.display = 'none';
        if (this._suggestionTimeout) clearTimeout(this._suggestionTimeout);
    }

    addSuggestedItem(id) {
        this.incrementItem(id);
        this.hideSuggestions();
        this.renderMenu();
    }

    toggleFacultyOrder() {
        this.isFacultyOrder = !this.isFacultyOrder;
        const card = document.getElementById('facultyToggleCard');
        const sw = document.getElementById('facultyToggleSwitch');
        const thumb = document.getElementById('facultyToggleThumb');

        if (this.isFacultyOrder) {
            if (card) {
                card.style.border = '2px solid #f5a623';
                card.style.background = 'rgba(245,166,35,0.12)';
            }
            if (sw) sw.style.background = '#f5a623';
            if (thumb) thumb.style.left = '22px';
        } else {
            if (card) {
                card.style.border = '2px solid var(--border)';
                card.style.background = 'var(--bg-secondary)';
            }
            if (sw) sw.style.background = 'var(--border)';
            if (thumb) thumb.style.left = '2px';
        }
    }

    updateTotal() {
        const total = Object.entries(this.cart).reduce((sum, [id, item]) => {
            // find price from stored menu
            const menuItem = (this.menu || []).find(m => (m._id || m.id) == id);
            const price = menuItem ? menuItem.price : 0;
            return sum + (price * item.quantity);
        }, 0);

        const totalStr = `₹${total.toFixed(2)}`;
        document.getElementById('totalAmount').textContent = totalStr;
        
        // Update floating bar
        const floatingBar = document.getElementById('floatingCartBar');
        const floatingTotal = document.getElementById('floatingTotalAmount');
        if (floatingBar && floatingTotal) {
            floatingTotal.textContent = totalStr;
            if (total > 0) {
                floatingBar.style.display = 'flex';
                // Trigger animation
                floatingBar.style.transform = 'translateX(-50%) translateY(0)';
            } else {
                floatingBar.style.display = 'none';
            }
        }

        this.toggleGenerateBtn();
    }

    toggleGenerateBtn() {
        const name = document.getElementById('customerName').value.trim();
        const hasItems = Object.values(this.cart).some(item => item.quantity > 0);
        document.getElementById('generateToken').disabled = !name || !hasItems;
    }

    async generateToken() {
        const name = document.getElementById('customerName').value.trim();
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
        const orderType = this.isFacultyOrder ? 'faculty' : 'student';

        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const payload = { customerName: name, items, slot, orderType };
            if (user && user.id) payload.userId = user.id;

            const res = await fetch('http://localhost:3000/api/order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const order = await res.json();
            if (!res.ok) {
                this.showNotification(order.error || 'Failed to generate token', 'error');
                return;
            }

            this.myOrder = order;
            localStorage.setItem('lastOrderName', name); // persist for My Orders tab
            // this.showNotification('Token generated successfully!', 'success'); // Replaced by celebration

            this.showCelebration(order.tokenNumber);

            // Switch to Status tab immediately
            const statusBtn = document.querySelector('.tab-btn[data-tab="status"]');
            if (statusBtn) statusBtn.click();

            this.updateOrderStatus();
            this.clearCart();
            this.loadOrderHistory();
            this.startHungryAlarm(); // Reset timer after ordering
        } catch (e) {
            console.error("Failed to generate token", e);
            this.showNotification('Failed to generate token', 'error');
        }
    }

    clearCart() {
        this.cart = {};
        const nameInput = document.getElementById('customerName');
        if (nameInput) nameInput.value = '';
        if (document.getElementById('slotSelect')) document.getElementById('slotSelect').value = 'Instant';
        
        this.updateTotal(); // This will hide the floating bar and reset total amount
        this.renderMenu(); // Refresh menu with zeroed quantities
        this.loadSlots(); // Refresh slot availability
    }

    async updateQueue() {
        const res = await fetch('http://localhost:3000/api/queue');
        const queue = await res.json();

        // Update current token
        const currentRes = await fetch('http://localhost:3000/api/current-token');
        const current = await currentRes.json();
        document.getElementById('currentToken').textContent = current.tokenNumber || '--';
        document.getElementById('nowTokenNum').textContent = current.tokenNumber || '--';

        // Next tokens
        const nextTokens = queue.slice(0, 3);
        document.getElementById('nextTokens').innerHTML = nextTokens.map(order => `
            <div class="token-card next">
                Token ${order.tokenNumber}<br>
                <small>${order.customerName}</small>
            </div>
        `).join('') || '<div>No tokens waiting</div>';

        // Queue stats
        document.getElementById('queueLength').textContent = queue.length;
        document.getElementById('waitTime').textContent = `${Math.round(queue.length * 5)} min`;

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
    }

    updateOrderStatus() {
        const container = document.getElementById('orderStatus');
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
                    Position: ${this.myOrder.position}<br>
                    Est. Wait: ${this.myOrder.estimatedWaitTime} min
                </div>
                <div class="status-badge status-${this.myOrder.status.toLowerCase()}">
                    ${this.myOrder.status}
                </div>
                ${this.myOrder.status === 'Preparing' ? `<div class="prep-timer" data-served="${this.myOrder.servedAt}" data-preptime="${this.myOrder.totalPrepTime || 5}" style="margin-top:15px; background:var(--bg-secondary); padding:10px; border-radius:8px;"></div>` : ''}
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
            // Refresh explicitly
            this.loadMenu();
            this.updateQueue();
            this.loadOrderHistory();
        } catch (e) {
            console.error("Failed to cancel order", e);
            this.showNotification('Error connecting to server', 'error');
        }
    }

    async updateLiveStatus() {
        setInterval(() => this.updateQueue(), 3000);
    }

    // filter current menu using search term
    handleSearch(term) {
        term = term.trim().toLowerCase();
        if (!term) {
            this.renderMenu(this.menu);
            return;
        }
        const filtered = (this.menu || []).filter(item => {
            return item.name.toLowerCase().includes(term) ||
                item.category.toLowerCase().includes(term);
        });
        this.renderMenu(filtered);
    }

    showNotification(message, type = 'info') {
        const modal = document.getElementById('notificationModal');
        document.getElementById('notificationText').textContent = message;
        modal.style.display = 'block';
        setTimeout(() => modal.style.display = 'none', 4000);
    }

    initThemeToggle() {
        const btn = document.getElementById('themeBtn');
        const defaultContainer = document.querySelector('.container');

        // Check local storage for theme
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) {
            defaultContainer.className = `container ${savedTheme}-theme`;
        }

        if (btn) {
            btn.addEventListener('click', () => {
                const isDark = defaultContainer.classList.contains('dark-theme');
                const newTheme = isDark ? 'light' : 'dark';

                defaultContainer.className = `container ${newTheme}-theme`;
                localStorage.setItem('theme', newTheme);
            });
        }
    }

    startQueueUpdates() {
        setInterval(() => this.updateQueue(), 5000);
        this.updateQueue(); // Initial load
        
        // Start live prep timers
        setInterval(() => this.updateTimers(), 1000);
    }

    updateTimers() {
        const timers = document.querySelectorAll('.prep-timer');
        timers.forEach(el => {
            const servedAt = el.dataset.served;
            const prepTime = parseInt(el.dataset.preptime) || 5;
            if (!servedAt) return;

            const servedDate = new Date(servedAt).getTime();
            const targetDate = servedDate + (prepTime * 60 * 1000);
            const now = Date.now();
            const diff = targetDate - now;

            if (diff <= 0) {
                el.innerHTML = '<span style="color:#27ae60; font-weight:800; font-size:12px;">✅ Almost Ready!</span>';
            } else {
                const m = Math.floor(diff / 60000);
                const s = Math.floor((diff % 60000) / 1000);
                el.innerHTML = `<span style="color:#6c4dff; font-weight:700; font-size:12px;">⏳ Preparing – ${m}m ${s}s remaining</span>`;
            }
        });
    }

    showCelebration(token) {
        const overlay = document.getElementById('celebrationOverlay');
        const display = document.getElementById('celebrationTokenDisplay');
        if (!overlay || !display) return;

        display.textContent = token;
        overlay.style.display = 'flex';

        this.createConfetti();

        // Auto hide after 5 seconds if not closed
        setTimeout(() => {
            overlay.style.display = 'none';
        }, 5000);
    }

    createConfetti() {
        const container = document.getElementById('confettiContainer');
        if (!container) return;
        container.innerHTML = '';

        for (let i = 0; i < 50; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * 100 + 'vw';
            confetti.style.backgroundColor = `hsl(${Math.random() * 360}, 100%, 50%)`;
            confetti.style.animationDelay = Math.random() * 2 + 's';
            confetti.style.width = Math.random() * 10 + 5 + 'px';
            confetti.style.height = confetti.style.width;
            container.appendChild(confetti);
        }
    }

    async loadOrderHistory() {
        const container = document.getElementById('orderHistoryList');
        if (!container) return;

        // Show loading state
        container.innerHTML = '<p style="text-align:center; color:var(--text-secondary);">Loading orders...</p>';

        // Primary: look up by customer name entered in the form or stored session
        const nameInput = document.getElementById('customerName');
        const sessionName = nameInput ? nameInput.value.trim() : '';
        const storedName = localStorage.getItem('lastOrderName') || '';
        const lookupName = sessionName || storedName;

        // Also try auth profile if user is logged in
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        const token = localStorage.getItem('token');

        let orders = [];

        // Try getting from /api/orders by name first (works for everyone)
        if (lookupName) {
            try {
                const res = await fetch(`http://localhost:3000/api/orders?name=${encodeURIComponent(lookupName)}`);
                if (res.ok) {
                    orders = await res.json();
                }
            } catch (e) {
                console.error('Failed to load orders by name', e);
            }
        }

        // Fallback to auth profile endpoint if logged in
        if (orders.length === 0 && user && user.id && token) {
            try {
                const res = await fetch(`http://localhost:3000/api/auth/profile/${user.id}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const profile = await res.json();
                    orders = profile.previousOrders || [];
                }
                // 401/403 means token expired — skip silently, auth.js will handle re-login on next page load
            } catch (e) {
                console.error('Failed to load auth order history', e);
            }
        }

        this.renderOrderHistory(orders, lookupName);
    }

    renderOrderHistory(orders, lookupName) {
        const container = document.getElementById('orderHistoryList');
        if (!container) return;

        if (!orders || orders.length === 0) {
            container.innerHTML = `
                <div style="text-align:center; padding:30px; color:var(--text-secondary);">
                    <div style="font-size:40px; margin-bottom:12px;">📋</div>
                    <div style="font-weight:600; margin-bottom:6px;">No orders found</div>
                    <div style="font-size:13px;">${lookupName ? `No orders for "<strong>${lookupName}</strong>"` : 'Enter your name above and generate a token to place an order.'}</div>
                </div>`;
            return;
        }

        orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        const statusColors = {
            waiting: '#f5a623',
            preparing: '#6c4dff',
            ready: '#27ae60',
            completed: '#2ecc71',
            cancelled: '#e74c3c'
        };

        container.innerHTML = orders.map(order => {
            const statusKey = (order.status || 'waiting').toLowerCase();
            const color = statusColors[statusKey] || '#999';
            const isFaculty = order.orderType === 'faculty';
            const date = new Date(order.createdAt);
            const dateStr = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
            const timeStr = date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
            return `
            <div style="
                background: var(--bg-primary);
                border: 1.5px solid var(--border);
                border-left: 5px solid ${color};
                border-radius: 12px;
                padding: 16px;
                margin-bottom: 12px;
                box-shadow: 0 2px 8px rgba(0,0,0,0.07);
                transition: transform 0.2s;"
                onmouseover="this.style.transform='translateY(-2px)'"
                onmouseout="this.style.transform=''">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:10px;">
                    <div>
                        <span style="font-weight:800; font-size:15px;">🎟️ ${order.tokenNumber}</span>
                        ${isFaculty ? '<span style="background:#f5a623; color:#fff; font-size:10px; padding:2px 7px; border-radius:10px; margin-left:6px;">⭐ Faculty</span>' : ''}
                    </div>
                    <span style="font-size:11px; color:var(--text-secondary);">${dateStr} at ${timeStr}</span>
                </div>
                <div style="font-size:13px; color:var(--text-secondary); margin-bottom:8px;">
                    ${order.items.map(i => `${i.quantity}× ${i.name}`).join(' · ')}
                </div>
                ${order.status === 'Preparing' ? `<div class="prep-timer" data-served="${order.servedAt}" data-preptime="${order.totalPrepTime || 5}" style="margin-bottom:8px;"></div>` : ''}
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-weight:700; font-size:15px; color:var(--accent);">₹${order.totalAmount}</span>
                    <span style="
                        background:${color}22; color:${color};
                        font-size:12px; font-weight:700;
                        padding:4px 12px; border-radius:20px;
                        border: 1px solid ${color}44;">${order.status || 'Waiting'}</span>
                </div>
                ${(() => {
                    const oId = order._id || order.id;
                    if (order.status === 'Completed') {
                        if (order.rating) {
                            const stars = '★'.repeat(order.rating) + '☆'.repeat(5 - order.rating);
                            return `
                            <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border); font-size: 13px;">
                                <span style="font-size:15px; color:#f5a623;">${stars}</span>
                                ${order.feedback ? `<span style="color:var(--text-secondary); margin-left:8px; font-style:italic;">"${order.feedback}"</span>` : ''}
                            </div>`;
                        } else {
                            return `
                            <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border);">
                                <div style="font-size: 12px; font-weight:600; margin-bottom: 6px; color:var(--text-secondary);">Rate this order:</div>
                                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                                    <span class="rating-stars" id="stars-${oId}" data-rating="0" style="cursor:pointer; font-size:18px;">
                                        ${[1,2,3,4,5].map(v => `<span class="star" data-val="${v}" onclick="customer.setRating('${oId}', ${v})" style="color:#ccc; transition:color 0.2s;">★</span>`).join('')}
                                    </span>
                                    <input type="text" id="feedback-${oId}" placeholder="Any feedback? (optional)" style="flex:1; padding: 4px 8px; border-radius:6px; border:1px solid var(--border); font-size:12px; min-width:120px; background:var(--bg-secondary); color:var(--text-primary);">
                                    <button onclick="customer.submitRating('${oId}')" style="padding: 4px 12px; border:none; background:var(--accent); color:#fff; border-radius:6px; cursor:pointer; font-size:12px; font-weight:600;">Rate</button>
                                </div>
                            </div>`;
                        }
                    }
                    return '';
                })()}
            </div>`;
        }).join('');
    }

    setRating(orderId, rating) {
        const container = document.getElementById(`stars-${orderId}`);
        if (!container) return;
        container.dataset.rating = rating;
        const stars = container.querySelectorAll('.star');
        stars.forEach(star => {
            const val = parseInt(star.dataset.val);
            star.style.color = val <= rating ? '#f5a623' : '#ccc';
            star.style.textShadow = val <= rating ? '0 0 5px rgba(245,166,35,0.4)' : 'none';
        });
    }

    async submitRating(orderId) {
        const container = document.getElementById(`stars-${orderId}`);
        const feedbackEl = document.getElementById(`feedback-${orderId}`);
        if (!container || !feedbackEl) return;
        
        const rating = parseInt(container.dataset.rating) || 0;
        const feedback = feedbackEl.value.trim();

        if (rating < 1) {
            this.showNotification('Please select a star rating first! ⭐', 'warning');
            return;
        }

        try {
            const res = await fetch(`http://localhost:3000/api/orders/${orderId}/rate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rating, feedback })
            });
            const data = await res.json();
            if (res.ok) {
                this.showNotification('Thank you for rating your order! 🎉', 'success');
                this.loadOrderHistory(); // Refresh the list
            } else {
                this.showNotification(data.error || 'Failed to submit rating', 'error');
            }
        } catch (e) {
            console.error('Rating failed', e);
            this.showNotification('Connection error while saving rating', 'error');
        }
    }

}

// Global customer instance
const customer = new CanteenCustomer();
