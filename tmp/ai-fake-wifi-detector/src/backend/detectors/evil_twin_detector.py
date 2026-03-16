class EvilTwinDetector:
    def __init__(self):
        self.networks = []
        self.risk_scores = {}

    def analyze_networks(self, scanned_networks):
        self.networks = scanned_networks
        self.risk_scores = {network['SSID']: self.calculate_risk_score(network) for network in scanned_networks}

    def calculate_risk_score(self, network):
        risk_score = 0
        # Example detection rules
        if network['security'] == 'WEP':
            risk_score += 3
        if network['signal_strength'] < -70:
            risk_score += 2
        if self.is_evil_twin(network):
            risk_score += 5
        return risk_score

    def is_evil_twin(self, network):
        # Placeholder for actual evil twin detection logic
        return False

    def get_risk_scores(self):
        return self.risk_scores