# AI-Based Fake WiFi Access Point Detector

## Overview
The AI-Based Fake WiFi Access Point Detector is a cybersecurity tool designed to detect Evil Twin attacks by analyzing nearby WiFi networks. This project leverages machine learning algorithms to assess the risk of detected networks and provides a modern dashboard for real-time monitoring and alerts.

## Features
- **Evil Twin Detection**: Identifies potential Evil Twin attacks by analyzing WiFi network attributes.
- **Real-time Monitoring**: Continuously scans for nearby WiFi networks and updates risk assessments.
- **User-friendly Dashboard**: A modern web interface for visualizing network data and alerts.
- **Modular Architecture**: Built with a modular backend for easy maintenance and scalability.
- **Security Utilities**: Includes various security features for risk analysis and network profiling.

## Project Structure
```
ai-fake-wifi-detector
├── src
│   ├── backend
│   ├── dashboard
│   └── config
├── tests
├── requirements.txt
├── pyproject.toml
└── README.md
```

## Installation
1. Clone the repository:
   ```
   git clone https://github.com/yourusername/ai-fake-wifi-detector.git
   cd ai-fake-wifi-detector
   ```

2. Install the required dependencies:
   ```
   pip install -r requirements.txt
   ```

## Usage
1. Start the backend application:
   ```
   python src/backend/app.py
   ```

2. Launch the dashboard:
   ```
   streamlit run src/dashboard/dashboard.py
   ```

3. Access the dashboard in your web browser at `http://localhost:8501`.

## Testing
To run the tests, use the following command:
```
pytest tests/
```

## Contributing
Contributions are welcome! Please open an issue or submit a pull request for any enhancements or bug fixes.

## License
This project is licensed under the MIT License. See the LICENSE file for more details.