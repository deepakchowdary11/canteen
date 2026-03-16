from scapy.all import *
import time

class WifiScanner:
    def __init__(self):
        self.networks = []

    def scan(self, duration=10):
        self.networks = []
        print("Scanning for WiFi networks...")
        sniff(prn=self.packet_handler, timeout=duration)

    def packet_handler(self, packet):
        if packet.haslayer(Dot11):
            ssid = packet[Dot11].info.decode('utf-8', errors='ignore')
            bssid = packet[Dot11].addr2
            signal_strength = packet[Dot11].dBm_AntSignal
            security = self.get_security(packet)

            network_info = {
                'SSID': ssid,
                'BSSID': bssid,
                'Signal Strength': signal_strength,
                'Security': security
            }

            if network_info not in self.networks:
                self.networks.append(network_info)
                print(f"Detected network: {network_info}")

    def get_security(self, packet):
        if packet.haslayer(WEP):
            return 'WEP'
        elif packet.haslayer(RSN):
            return 'WPA2'
        elif packet.haslayer(WPA):
            return 'WPA'
        else:
            return 'Open'

    def get_networks(self):
        return self.networks

    def clear_networks(self):
        self.networks = []