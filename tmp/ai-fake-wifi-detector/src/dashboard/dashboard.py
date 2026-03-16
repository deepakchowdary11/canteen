from flask import Flask, render_template
import json
import os

app = Flask(__name__)

@app.route('/')
def index():
    # Load WiFi data from a JSON file or database
    wifi_data = load_wifi_data()
    return render_template('index.html', wifi_data=wifi_data)

def load_wifi_data():
    # This function should load WiFi data from a source
    # For now, it returns dummy data
    return [
        {
            "ssid": "Home_Network",
            "bssid": "00:11:22:33:44:55",
            "signal_strength": -50,
            "security_type": "WPA2",
            "risk_score": 2
        },
        {
            "ssid": "Evil_Twin_Network",
            "bssid": "00:11:22:33:44:66",
            "signal_strength": -70,
            "security_type": "WPA2",
            "risk_score": 8
        }
    ]

if __name__ == '__main__':
    app.run(debug=True)