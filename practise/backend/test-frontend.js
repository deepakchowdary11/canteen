const fetch = require('node-fetch');

async function debugFrontendRequest() {
    const items = [{
        itemId: '67cbde0a4a82fca9441113c0', // Needs a real DB item here
        name: 'TestItem',
        quantity: 1,
        price: 150
    }];

    const slot = 'Instant';
    const customerName = 'Guest';

    try {
        const res = await fetch('http://localhost:3000/api/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customerName: customerName,
                items,
                slot,
                userId: undefined // frontend sends undefined if no user
            })
        });

        const order = await res.json();
        console.log("Status:", res.ok);
        console.log("Response Token:", order);
    } catch (e) {
        console.error("Frontend Exception:", e);
    }
}

debugFrontendRequest();
