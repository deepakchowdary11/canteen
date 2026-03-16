const mongoose = require('mongoose');
const Menu = require('./models/Menu');

async function fix() {
    await mongoose.connect('mongodb://localhost:27017/canteen-queue-system');
    await Menu.updateMany({ stock: { $exists: false } }, { $set: { stock: 20 } });
    await Menu.updateMany({ stock: 0 }, { $set: { stock: 20 } });
    console.log("Database updated");
    process.exit(0);
}
fix();
