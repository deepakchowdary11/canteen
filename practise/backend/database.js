const mongoose = require('mongoose');
const Menu = require('./models/Menu');
const Order = require('./models/Order');
const User = require('./models/User');
const Slot = require('./models/Slot');
const Category = require('./models/Category');

const connectDB = async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/canteen-queue-system');
    console.log('Connected to MongoDB');
    await initializeDatabase();
  } catch (err) {
    console.error('Error connecting to MongoDB:', err.message);
    process.exit(1);
  }
};

async function initializeDatabase() {
  try {
    // Check if category items exist
    const categoryCount = await Category.countDocuments();
    if (categoryCount === 0) {
      const defaultCategories = [
        { name: 'Main Course', icon: '🍛', order: 1 },
        { name: 'Side Dish', icon: '🥗', order: 2 },
        { name: 'Beverage', icon: '🥤', order: 3 },
        { name: 'Dessert', icon: '🍰', order: 4 }
      ];

      await Category.insertMany(defaultCategories);
      console.log('Default categories inserted');
    }

    // Check if menu items exist
    const menuCount = await Menu.countDocuments();
    if (menuCount === 0) {
      const defaultItems = [
        { name: 'Chicken Biryani', price: 150, category: 'Main Course', available: true, stock: 20 },
        { name: 'Veg Biryani', price: 120, category: 'Main Course', available: true, stock: 20 },
        { name: 'Chicken Fry', price: 100, category: 'Side Dish', available: true, stock: 15 },
        { name: 'Raita', price: 30, category: 'Side Dish', available: true, stock: 50 },
        { name: 'Cold Drink', price: 25, category: 'Beverage', available: true, stock: 100 },
        { name: 'Water Bottle', price: 20, category: 'Beverage', available: true, stock: 100 }
      ];

      await Menu.insertMany(defaultItems);
      console.log('Default menu items inserted');
    }

    // Check if default slots exist
    const slotCount = await Slot.countDocuments();
    if (slotCount === 0) {
      const defaultSlots = [
        { timeRange: '12:00 - 12:10', maxLimit: 5, currentBookings: 0 },
        { timeRange: '12:10 - 12:20', maxLimit: 5, currentBookings: 0 },
        { timeRange: '12:20 - 12:30', maxLimit: 5, currentBookings: 0 },
        { timeRange: '12:30 - 12:40', maxLimit: 5, currentBookings: 0 },
        { timeRange: '12:40 - 12:50', maxLimit: 5, currentBookings: 0 },
        { timeRange: '12:50 - 13:00', maxLimit: 5, currentBookings: 0 }
      ];
      await Slot.insertMany(defaultSlots);
      console.log('Default slots inserted');
    }

    // Check if default order exists
    const orderCount = await Order.countDocuments({ customerName: 'John Doe' });
    if (orderCount === 0) {
      const defaultOrder = {
        tokenNumber: '123456',
        customerName: 'John Doe',
        totalAmount: 270,
        slot: '12:00 - 12:10',
        estimatedWaitTime: 5,
        position: 1,
        status: 'Waiting',
        items: [
          { name: 'Chicken Biryani', price: 150, quantity: 1 },
          { name: 'Raita', price: 30, quantity: 1 },
          { name: 'Cold Drink', price: 25, quantity: 1 }
        ]
      };

      await Order.create(defaultOrder);
      console.log('Default order for John Doe inserted');
    }

    // Check if admin user exists
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount === 0) {
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash('admin123', 10);

      await User.create({
        username: 'admin',
        email: 'admin@canteen.com',
        password: hashedPassword,
        role: 'admin'
      });
      console.log('Default admin user created');
    }

  } catch (err) {
    console.error('Error initializing database:', err);
  }
}

module.exports = { connectDB, Menu, Order, User, Slot, Category };