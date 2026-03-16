const fetch = require('node-fetch');

async function testOrder() {
    const items = [{
        itemId: 'invalid-id-just-to-reach-endpoint',
        quantity: 1,
        price: 150
    }];

    try {
        const res = await fetch('http://localhost:3000/api/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customerName: 'Test',
                items,
                slot: 'Instant'
            })
        });
        const data = await res.json();
        console.log("Server Response:", data);
    } catch (e) {
        console.error("Fetch Error:", e);
    }
}

testOrder();
