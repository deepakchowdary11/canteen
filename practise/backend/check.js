const { connectDB, Order } = require('./database');

async function checkOrders() {
    await connectDB();
    const orders = await Order.find();
    console.log(`Total Orders in DB: ${orders.length}`);

    orders.forEach(o => {
        console.log(`Token: ${o.tokenNumber} | Status: ${o.status} | Placed: ${o.createdAt}`);
    });

    process.exit(0);
}

checkOrders();
