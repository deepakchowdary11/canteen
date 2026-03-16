class WifiProfile:
    def __init__(self, ssid, bssid, signal_strength, security_type):
        self.ssid = ssid
        self.bssid = bssid
        self.signal_strength = signal_strength
        self.security_type = security_type
        self.risk_score = self.calculate_risk_score()

    def calculate_risk_score(self):
        # Basic risk scoring based on security type
        if self.security_type == 'WEP':
            return 3
        elif self.security_type == 'WPA':
            return 2
        elif self.security_type == 'WPA2':
            return 1
        else:
            return 0  # Open networks have the highest risk

    def __repr__(self):
        return f"WifiProfile(ssid={self.ssid}, bssid={self.bssid}, signal_strength={self.signal_strength}, security_type={self.security_type}, risk_score={self.risk_score})"