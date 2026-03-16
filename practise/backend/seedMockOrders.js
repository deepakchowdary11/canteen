const mongoose = require('mongoose');
const Order = require('./models/Order');

async function seedYesterdayOrders() {
    try {
        await mongoose.connect('mongodb://localhost:27017/canteen-queue-system');
        console.log('Connected to DB for mocking...');

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(12, 0, 0, 0); // Noon yesterday

        const mockOrders = [
            {
                tokenNumber: 'Y-001',
                customerName: 'Mock 1',
                totalAmount: 450,
                slot: 'Instant',
                status: 'Completed',
                createdAt: yesterday,
                items: [
                    { name: 'Chicken Biryani', price: 150, quantity: 2 }, // 2
                    { name: 'Cold Drink', price: 25, quantity: 2 }, // 2
                    { name: 'Raita', price: 30, quantity: 1 } // 1
                ]
            },
            {
                tokenNumber: 'Y-002',
                customerName: 'Mock 2',
                totalAmount: 345,
                slot: 'Instant',
                status: 'Completed',
                createdAt: yesterday,
                items: [
                    { name: 'Chicken Biryani', price: 150, quantity: 2 }, // Total 4
                    { name: 'Cold Drink', price: 25, quantity: 1 }, // Total 3
                    { name: 'Water Bottle', price: 20, quantity: 1 } // 1
                ]
            },
            {
                tokenNumber: 'Y-003',
                customerName: 'Mock 3',
                totalAmount: 240,
                slot: 'Instant',
                status: 'Completed',
                createdAt: yesterday,
                items: [
                    { name: 'Veg Biryani', price: 120, quantity: 2 } // Total 2
                ]
            }
        ];

        await Order.insertMany(mockOrders);
        console.log('Inserted mock orders for yesterday!');

        // Expected output:
        // 1. Chicken Biryani (4)
        // 2. Cold Drink (3)
        // 3. Veg Biryani (2)

    } catch (e) {
        console.error(e);
    } finally {
        mongoose.connection.close();
    }
}

seedYesterdayOrders();
