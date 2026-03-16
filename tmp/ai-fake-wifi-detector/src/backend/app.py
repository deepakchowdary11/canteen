from flask import Flask, jsonify
from src.backend.detectors.evil_twin_detector import EvilTwinDetector
from src.backend.sensors.wifi_scanner import WifiScanner
from src.backend.models.wifi_profile import WifiProfile

app = Flask(__name__)

@app.route('/scan', methods=['GET'])
def scan_wifi():
    scanner = WifiScanner()
    networks = scanner.scan()
    return jsonify(networks)

@app.route('/detect', methods=['POST'])
def detect_evil_twin():
    # Assuming the request contains a JSON body with the necessary data
    data = request.get_json()
    detector = EvilTwinDetector()
    result = detector.analyze(data['networks'])
    return jsonify(result)

if __name__ == '__main__':
    app.run(debug=True)