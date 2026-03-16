import unittest
from src.backend.detectors.evil_twin_detector import EvilTwinDetector
from src.backend.models.wifi_profile import WifiProfile

class TestEvilTwinDetector(unittest.TestCase):

    def setUp(self):
        self.detector = EvilTwinDetector()
        self.valid_wifi_profiles = [
            WifiProfile(ssid="HomeNetwork", bssid="00:11:22:33:44:55", signal_strength=-50, security_type="WPA2"),
            WifiProfile(ssid="HomeNetwork", bssid="00:11:22:33:44:56", signal_strength=-60, security_type="WPA2"),
            WifiProfile(ssid="PublicWiFi", bssid="00:11:22:33:44:57", signal_strength=-70, security_type="WPA2"),
        ]

    def test_detect_evil_twin(self):
        # Simulate detection of an evil twin
        self.detector.analyze_networks(self.valid_wifi_profiles)
        results = self.detector.detect_evil_twins()
        self.assertGreater(len(results), 0, "Should detect at least one evil twin")

    def test_no_evil_twin(self):
        # Test with unique networks
        unique_profiles = [
            WifiProfile(ssid="UniqueNetwork1", bssid="00:11:22:33:44:58", signal_strength=-50, security_type="WPA2"),
            WifiProfile(ssid="UniqueNetwork2", bssid="00:11:22:33:44:59", signal_strength=-60, security_type="WPA2"),
        ]
        self.detector.analyze_networks(unique_profiles)
        results = self.detector.detect_evil_twins()
        self.assertEqual(len(results), 0, "Should not detect any evil twins")

    def test_risk_score_assignment(self):
        # Test risk score assignment
        profile = WifiProfile(ssid="RiskyNetwork", bssid="00:11:22:33:44:60", signal_strength=-30, security_type="WEP")
        risk_score = self.detector.assign_risk_score(profile)
        self.assertGreaterEqual(risk_score, 0, "Risk score should be non-negative")
        self.assertLessEqual(risk_score, 100, "Risk score should not exceed 100")

if __name__ == '__main__':
    unittest.main()