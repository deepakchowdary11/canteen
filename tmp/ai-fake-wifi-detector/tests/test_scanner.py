import unittest
from src.backend.sensors.wifi_scanner import WifiScanner

class TestWifiScanner(unittest.TestCase):

    def setUp(self):
        self.scanner = WifiScanner()

    def test_scan_networks(self):
        networks = self.scanner.scan_networks()
        self.assertIsInstance(networks, list)
        self.assertGreater(len(networks), 0)

    def test_network_attributes(self):
        networks = self.scanner.scan_networks()
        for network in networks:
            self.assertIn('SSID', network)
            self.assertIn('BSSID', network)
            self.assertIn('signal_strength', network)
            self.assertIn('security_type', network)

if __name__ == '__main__':
    unittest.main()