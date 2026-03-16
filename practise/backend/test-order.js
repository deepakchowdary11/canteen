const fetch = require('node-fetch');

async function testOrder() {
    const items = [{
        itemId: '67cc4be760ed946e3add6bb5', // Valid ID is needed here, but since the server is running, the error should happen before if slot logic is bad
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
        console.log(data);
    } catch (e) {
        console.error(e);
    }
}

testOrder();
