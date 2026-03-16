const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const QRCode = require('qrcode');
const path = require('path');
const { connectDB, Menu, Order, User, Slot, Category } = require('./database');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

// Low-stock threshold (items with stock below this get flagged)
const LOW_STOCK_THRESHOLD = 5;

// Helper: check and emit low-stock alerts for a list of menu item IDs
async function emitLowStockAlerts(itemIds) {
  try {
    const query = itemIds ? { _id: { $in: itemIds } } : {};
    const allUpdated = await Menu.find(query);
    const lowStock = allUpdated.filter(m => m.stock < LOW_STOCK_THRESHOLD && m.stock >= 0);
    if (lowStock.length > 0) {
      io.emit('lowStockAlert', lowStock.map(m => ({ id: m._id, name: m.name, stock: m.stock, threshold: LOW_STOCK_THRESHOLD })));
    }
  } catch (e) {
    console.error('Error emitting low stock alerts:', e);
  }
}

// Connect to MongoDB
connectDB();

app.use(cors());
app.use(express.json());

// Serve static files from frontend folder
app.use(express.static(path.join(__dirname, '../frontend')));

// Root route - serve index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});


// API Routes

// Get all categories
app.get('/api/categories', async (req, res) => {
  try {
    const categories = await Category.find().sort({ order: 1 });
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add new category
app.post('/api/categories/add', async (req, res) => {
  try {
    const { name, icon, order } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'name is required' });
    }

    const category = new Category({ name, icon, order });
    const savedCategory = await category.save();

    res.json({ success: true, category: savedCategory });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all menu items
app.get('/api/menu', async (req, res) => {
  try {
    const menuItems = await Menu.find();
    res.json(menuItems);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update menu item availability / stock / imageUrl
app.post('/api/menu/update', async (req, res) => {
  try {
    const { id, available, stock, imageUrl, prepTime } = req.body;
    const updateData = {};
    if (available !== undefined) updateData.available = available;
    if (stock !== undefined) updateData.stock = stock;
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
    if (prepTime !== undefined) updateData.prepTime = prepTime;

    const menuItem = await Menu.findByIdAndUpdate(id, updateData, { new: true });
    if (!menuItem) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    const updatedMenuItems = await Menu.find();
    io.emit('menuUpdate', updatedMenuItems);

    // Emit low-stock alert if this item's stock is now below threshold
    if (stock !== undefined && stock < LOW_STOCK_THRESHOLD) {
      io.emit('lowStockAlert', [{ id: menuItem._id, name: menuItem.name, stock: menuItem.stock, threshold: LOW_STOCK_THRESHOLD }]);
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET today's special item
app.get('/api/menu/today-special', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const special = await Menu.findOne({
      isSpecial: true,
      specialDate: { $gte: today, $lt: tomorrow }
    });
    res.json(special || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle today's special
app.post('/api/menu/special', async (req, res) => {
  try {
    const { id, isSpecial } = req.body;

    if (isSpecial) {
      // Clear any previous special for today first
      await Menu.updateMany({}, { isSpecial: false, specialDate: null });
      await Menu.findByIdAndUpdate(id, { isSpecial: true, specialDate: new Date() });
    } else {
      await Menu.findByIdAndUpdate(id, { isSpecial: false, specialDate: null });
    }

    const updatedMenuItems = await Menu.find();
    io.emit('menuUpdate', updatedMenuItems);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add new menu item
app.post('/api/menu/add', async (req, res) => {
  try {
    const { name, price, category, available, stock, imageUrl, prepTime } = req.body;
    if (!name || price == null || !category) {
      return res.status(400).json({ error: 'name, price and category are required' });
    }

    const menuItem = new Menu({
      name,
      price,
      category,
      available: available || false,
      stock: stock || 0,
      imageUrl: imageUrl || '',
      prepTime: prepTime || 5
    });

    const savedItem = await menuItem.save();

    const updatedMenuItems = await Menu.find();
    io.emit('menuUpdate', updatedMenuItems);

    res.json({ success: true, item: savedItem });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get low-stock menu items (stock < threshold)
app.get('/api/menu/low-stock', async (req, res) => {
  try {
    const threshold = parseInt(req.query.threshold) || LOW_STOCK_THRESHOLD;
    const lowStockItems = await Menu.find({ stock: { $lt: threshold, $gte: 0 } }).sort({ stock: 1 });
    res.json({ threshold, items: lowStockItems });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all available slots
app.get('/api/slots', async (req, res) => {
  try {
    const slots = await Slot.find().sort({ timeRange: 1 });
    res.json(slots);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get order queue — high priority (faculty) orders first, then by position
app.get('/api/queue', async (req, res) => {
  try {
    const orders = await Order.find({ status: { $ne: 'Completed' } })
      .sort({ priority: -1, position: 1 })
      .limit(50);
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all orders for a customer by userId
app.get('/api/orders/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const orders = await Order.find({ userId }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get latest active order for a customer by userId
app.get('/api/orders/user/:userId/active', async (req, res) => {
  try {
    const { userId } = req.params;
    const order = await Order.findOne({ 
      userId, 
      status: { $in: ['Waiting', 'Preparing', 'Ready'] } 
    }).sort({ createdAt: -1 });
    res.json(order || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Get all orders for a customer by name (for My Orders tab - works without auth)
app.get('/api/orders', async (req, res) => {
  try {
    const { name } = req.query;
    if (!name) return res.status(400).json({ error: 'name query param required' });

    const orders = await Order.find({
      customerName: { $regex: new RegExp(`^${name.trim()}$`, 'i') }
    }).sort({ createdAt: -1 }).limit(20);

    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Queue status - for smart queue warning
app.get('/api/queue-status', async (req, res) => {
  try {
    const QUEUE_WARNING_THRESHOLD = 10;

    const pendingCount = await Order.countDocuments({
      status: { $in: ['Waiting', 'Preparing'] }
    });

    const isHighDemand = pendingCount >= QUEUE_WARNING_THRESHOLD;

    // Daily progress stats
    const today = new Date();
    today.setHours(0,0,0,0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayTotalCount = await Order.countDocuments({
      createdAt: { $gte: today, $lt: tomorrow },
      status: { $ne: 'Cancelled' }
    });
    const todayCompletedCount = await Order.countDocuments({
      createdAt: { $gte: today, $lt: tomorrow },
      status: 'Completed'
    });

    // Estimate wait time: each active order ~5 minutes
    const estimatedWaitMinutes = pendingCount * 5;

    let warningLevel = 'normal';
    let warningMessage = null;
    if (pendingCount >= QUEUE_WARNING_THRESHOLD && pendingCount < QUEUE_WARNING_THRESHOLD * 1.5) {
      warningLevel = 'high';
      warningMessage = `⚠️ High demand! ${pendingCount} orders in queue. Estimated wait: ~${estimatedWaitMinutes} min.`;
    } else if (pendingCount >= QUEUE_WARNING_THRESHOLD * 1.5) {
      warningLevel = 'critical';
      warningMessage = `🔴 Very high demand! ${pendingCount} orders in queue. Please come back later or choose a later slot. Estimated wait: ~${estimatedWaitMinutes} min.`;
    }

    res.json({
      pendingCount,
      isHighDemand,
      warningLevel,
      warningMessage,
      estimatedWaitMinutes,
      todayTotalCount,
      todayCompletedCount
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get current token being prepared
app.get('/api/current-token', async (req, res) => {
  try {
    const order = await Order.findOne({
      status: { $in: ['Preparing', 'Ready'] }
    });
    res.json(order || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create new order
app.post('/api/order', async (req, res) => {
  try {
    let { customerName, items, slot, userId, orderType } = req.body;
    console.log(`\n--- NEW ORDER REQUEST ---`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));

    // Determine priority from orderType
    if (!orderType) orderType = 'student';
    const priority = orderType === 'faculty' ? 'high' : 'normal';

    if (!slot) {
      slot = 'Instant'; // Default to Instant if nothing is passed
    }

    let isSlotBooking = slot !== 'Instant';
    console.log(`Received order. User slot value: '${slot}', isSlotBooking: ${isSlotBooking}`);
    let selectedSlot = null;

    if (isSlotBooking) {
      // Check slot availability
      selectedSlot = await Slot.findOne({ timeRange: slot });
      if (!selectedSlot) {
        return res.status(404).json({ error: 'Selected time slot not found' });
      }

      if (selectedSlot.currentBookings >= selectedSlot.maxLimit) {
        return res.status(400).json({ error: 'Selected time slot is fully booked' });
      }
    }

    // Check stock and find max prep time for all items
    let totalPrepTime = 0;
    for (const item of items) {
      const menuItem = await Menu.findById(item.itemId);
      if (!menuItem) {
        return res.status(404).json({ error: 'Menu item not found' });
      }
      if (menuItem.stock < item.quantity) {
        return res.status(400).json({ error: `Not enough stock for ${menuItem.name}` });
      }
      if (menuItem.prepTime > totalPrepTime) {
        totalPrepTime = menuItem.prepTime;
      }
    }

    // Deduct stock
    for (const item of items) {
      await Menu.findByIdAndUpdate(item.itemId, { $inc: { stock: -item.quantity } });
    }

    // Check for low-stock after deduction and alert admin
    await emitLowStockAlerts(items.map(i => i.itemId));

    // Book the slot if applicable
    if (isSlotBooking && selectedSlot) {
      await Slot.findByIdAndUpdate(selectedSlot._id, { $inc: { currentBookings: 1 } });
    }

    // Broadcast menu update to connected clients so they see the new stock
    const updatedMenuItems = await Menu.find();
    io.emit('menuUpdate', updatedMenuItems);

    const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Get next order position
    const pendingOrdersCount = await Order.countDocuments({
      status: { $ne: 'Completed' }
    });

    const position = pendingOrdersCount + 1;
    const avgServeTime = 5; // minutes per order
    const estimatedWaitTime = pendingOrdersCount * avgServeTime;

    const generateTokenNum = () => {
      const random4Digit = Math.floor(1000 + Math.random() * 9000);
      const prefix = isSlotBooking ? 'S' : 'I';
      return `${prefix}-${random4Digit}`;
    };

    const order = new Order({
      tokenNumber: generateTokenNum(),
      customerName,
      totalAmount,
      slot,
      estimatedWaitTime,
      position,
      status: 'Waiting',
      orderType,
      priority,
      items,
      userId,
      totalPrepTime
    });

    const savedOrder = await order.save();

    if (userId) {
      await User.findByIdAndUpdate(userId, { $push: { previousOrders: savedOrder._id } });
    }

    io.emit('newOrder', savedOrder);
    res.json(savedOrder);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update order status
app.post('/api/admin/update-status', async (req, res) => {
  try {
    const { tokenNumber, status } = req.body;

    const updateData = { status };
    if (status === 'Preparing') {
      updateData.servedAt = new Date();
    } else if (status === 'Ready') {
      updateData.readyAt = new Date();
    }

    const order = await Order.findOneAndUpdate(
      { tokenNumber },
      updateData,
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    io.emit('statusUpdate', order);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Cancel Order endpoint
app.post('/api/order/cancel', async (req, res) => {
  try {
    const { tokenNumber } = req.body;
    const order = await Order.findOne({ tokenNumber });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'Waiting') {
      return res.status(400).json({ error: 'Only Waiting orders can be cancelled' });
    }

    const elapsed = Date.now() - new Date(order.createdAt).getTime();
    if (elapsed > 60000) {
      return res.status(400).json({ error: 'Cancellation window (1 minute) has expired' });
    }

    // Restore stock
    if (order.items && order.items.length > 0) {
      for (const item of order.items) {
        await Menu.updateOne(
          { name: item.name },
          { $inc: { stock: item.quantity } }
        );
      }
    }

    // Restore slot if it wasn't Instant
    if (order.slot && order.slot !== 'Instant') {
      await Slot.updateOne(
        { timeRange: order.slot },
        { $inc: { currentBookings: -1 } }
      );
    }

    // Update status to Cancelled
    order.status = 'Cancelled';
    await order.save();

    // Broadcast updates
    const updatedMenuItems = await Menu.find();
    io.emit('menuUpdate', updatedMenuItems);
    io.emit('statusUpdate', order);

    res.json({ success: true, message: 'Order cancelled successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Pay Order endpoint
app.post('/api/order/pay', async (req, res) => {
  try {
    const { tokenNumber, paymentMethod } = req.body;
    const order = await Order.findOneAndUpdate(
      { tokenNumber },
      { paymentStatus: 'Paid', paymentMethod: paymentMethod || 'UPI' },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    io.emit('statusUpdate', order);
    res.json({ success: true, message: 'Payment successful', order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get top 3 most ordered items from yesterday
app.get('/api/analytics/top-items-yesterday', async (req, res) => {
  try {
    const startOfYesterday = new Date();
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    startOfYesterday.setHours(0, 0, 0, 0);

    const endOfYesterday = new Date();
    endOfYesterday.setDate(endOfYesterday.getDate() - 1);
    endOfYesterday.setHours(23, 59, 59, 999);

    const topItems = await Order.aggregate([
      // 1. Match only orders from yesterday that were not cancelled
      {
        $match: {
          createdAt: { $gte: startOfYesterday, $lte: endOfYesterday },
          status: { $ne: 'Cancelled' }
        }
      },
      // 2. Unwind the items array so each item is a separate document
      { $unwind: "$items" },
      // 3. Group by the item name and sum the quantities
      {
        $group: {
          _id: "$items.name",
          totalOrdered: { $sum: "$items.quantity" },
          price: { $first: "$items.price" }
        }
      },
      // 4. Sort by highest quantity ordered
      { $sort: { totalOrdered: -1 } },
      // 5. Limit to top 3
      { $limit: 3 },
      // 6. Project clearly returning name and quantity
      {
        $project: {
          _id: 0,
          name: "$_id",
          totalOrdered: 1,
          price: 1
        }
      }
    ]);

    res.json(topItems);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Student Leaderboard
app.get('/api/analytics/leaderboard', async (req, res) => {
  try {
    const leaderboard = await Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: "$customerName",
          totalOrders: { $sum: 1 },
          lastOrderDate: { $max: "$createdAt" }
        }
      },
      { $sort: { totalOrders: -1, lastOrderDate: -1 } },
      { $limit: 10 },
      {
        $project: {
          _id: 0,
          customerName: "$_id",
          totalOrders: 1
        }
      }
    ]);
    res.json(leaderboard);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get trending items (ordered > 5 times in last 7 days)
app.get('/api/analytics/trending-items', async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const trending = await Order.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo }, status: { $ne: 'Cancelled' } } },
      { $unwind: "$items" },
      { $group: { _id: "$items.itemId", count: { $sum: "$items.quantity" } } },
      { $match: { count: { $gt: 5 } } },
      { $project: { _id: 1 } }
    ]);

    const trendingIds = trending.map(t => t._id);
    res.json(trendingIds);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get analytics data
app.get('/api/analytics', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // 1. Basic today stats (total orders and revenue)
    const basicResult = await Order.aggregate([
      { $match: { createdAt: { $gte: today, $lt: tomorrow } } },
      { $group: { _id: null, totalOrders: { $sum: 1 }, totalRevenue: { $sum: '$totalAmount' } } }
    ]);
    const analytics = basicResult[0] || { totalOrders: 0, totalRevenue: 0 };

    // 2. Hourly order distribution (all time) for peak hour
    const hourlyResult = await Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $hour: { date: '$createdAt', timezone: 'Asia/Kolkata' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Build 24-hour array
    const hourlyData = Array(24).fill(0);
    hourlyResult.forEach(h => { hourlyData[h._id] = h.count; });

    // Peak and least busy
    let peakHourIndex = 0, leastHourIndex = 0;
    hourlyData.forEach((count, i) => {
      if (count > hourlyData[peakHourIndex]) peakHourIndex = i;
      if (count < hourlyData[leastHourIndex]) leastHourIndex = i;
    });

    const formatHour = (h) => {
      const ampm = h >= 12 ? 'PM' : 'AM';
      const hour12 = h % 12 || 12;
      return `${hour12}:00 ${ampm}`;
    };

    // 3. All-time most selling items
    const mostSelling = await Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.name', totalSold: { $sum: '$items.quantity' }, price: { $first: '$items.price' } } },
      { $sort: { totalSold: -1 } },
      { $limit: 3 },
      { $project: { _id: 0, name: '$_id', totalSold: 1, price: 1 } }
    ]);

    res.json({
      totalOrders: analytics.totalOrders,
      totalRevenue: analytics.totalRevenue,
      hourlyData,
      peakHour: { hour: peakHourIndex, label: formatHour(peakHourIndex), ordersCount: hourlyData[peakHourIndex] },
      leastBusy: { hour: leastHourIndex, label: formatHour(leastHourIndex), ordersCount: hourlyData[leastHourIndex] },
      mostSelling
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Submit rating for an order
app.post('/api/orders/:id/rate', async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, feedback } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'Completed') {
      return res.status(400).json({ error: 'Can only rate completed orders' });
    }

    if (order.rating) {
      return res.status(400).json({ error: 'Order already rated' });
    }

    order.rating = rating;
    order.feedback = feedback || '';
    await order.save();

    io.emit('newRating', order);

    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get recent ratings for admin
app.get('/api/admin/ratings', async (req, res) => {
  try {
    const ratings = await Order.find({ rating: { $exists: true } })
      .sort({ createdAt: -1 })
      .limit(30);
    res.json(ratings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Socket.IO
io.on('connection', (socket) => {
  console.log('Client connected');

  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});

// Add auth routes
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

server.listen(3000, () => {
  console.log('Server running on port 3000');
});
