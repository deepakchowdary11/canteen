const updateNetworkData = (data) => {
    const networkList = document.getElementById('network-list');
    networkList.innerHTML = '';

    data.forEach(network => {
        const listItem = document.createElement('li');
        listItem.textContent = `SSID: ${network.ssid}, BSSID: ${network.bssid}, Signal Strength: ${network.signalStrength} dBm, Risk Score: ${network.riskScore}`;
        networkList.appendChild(listItem);
    });
};

const fetchNetworkData = async () => {
    try {
        const response = await fetch('/api/networks');
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();
        updateNetworkData(data);
    } catch (error) {
        console.error('Error fetching network data:', error);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    fetchNetworkData();
    setInterval(fetchNetworkData, 5000); // Refresh data every 5 seconds
});