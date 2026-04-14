import React from 'react';

export default function Docs() {
  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 prose max-w-none">
      <h2 className="text-2xl font-bold mb-4">Project Documentation</h2>
      
      <h3 className="text-xl font-semibold mt-6 mb-2">1. Architecture Diagram</h3>
      <pre className="bg-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
{`[ ESP32 WROOM 32U ] --(HTTP POST)--> [ Node.js/Express Backend ] --(WebSocket)--> [ React Frontend ]
       |                                       |                                       |
  +----+----+                             +----+----+                             +----+----+
  | Sensors |                             | Scoring |                             | UI/Map  |
  +---------+                             +---------+                             +---------+`}
      </pre>

      <h3 className="text-xl font-semibold mt-6 mb-2">2. ESP32 Pin Connections</h3>
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-300">
          <thead>
            <tr className="bg-gray-100">
              <th className="py-2 px-4 border-b">Sensor</th>
              <th className="py-2 px-4 border-b">ESP32 Pin</th>
              <th className="py-2 px-4 border-b">Notes</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="py-2 px-4 border-b">pH Sensor</td>
              <td className="py-2 px-4 border-b">GPIO 34 (ADC1_CH6)</td>
              <td className="py-2 px-4 border-b">Analog input. Requires 5V power, signal output max 3.3V (use voltage divider if sensor outputs 5V).</td>
            </tr>
            <tr>
              <td className="py-2 px-4 border-b">Turbidity Sensor</td>
              <td className="py-2 px-4 border-b">GPIO 35 (ADC1_CH7)</td>
              <td className="py-2 px-4 border-b">Analog input.</td>
            </tr>
            <tr>
              <td className="py-2 px-4 border-b">TDS Sensor</td>
              <td className="py-2 px-4 border-b">GPIO 32 (ADC1_CH4)</td>
              <td className="py-2 px-4 border-b">Analog input.</td>
            </tr>
            <tr>
              <td className="py-2 px-4 border-b">Temp (DS18B20)</td>
              <td className="py-2 px-4 border-b">GPIO 4</td>
              <td className="py-2 px-4 border-b">Digital (OneWire). Requires 4.7kΩ pull-up resistor between VCC and Data pin.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-red-600 font-semibold">
        Warning: The ESP32 is a 3.3V device. If your sensors output 5V analog signals, you MUST use a voltage divider or logic level converter to avoid damaging the ESP32 pins.
      </p>

      <h3 className="text-xl font-semibold mt-6 mb-2">3. ESP32 C++ Code</h3>
      <p className="mb-2">Upload this code to your ESP32 using the Arduino IDE.</p>
      <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
{`#include <WiFi.h>
#include <HTTPClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>

// WiFi Credentials
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Backend API URL
const char* serverName = "https://YOUR_BACKEND_URL/api/data";

// Pin Definitions
#define PH_PIN 34
#define TURBIDITY_PIN 35
#define TDS_PIN 32
#define ONE_WIRE_BUS 4

OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature sensors(&oneWire);

// Location (Dhaka Adamjee Cantonment College)
float latitude = 23.8103;
float longitude = 90.4125;

void setup() {
  Serial.begin(115200);
  sensors.begin();

  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while(WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println(" Connected!");
}

void loop() {
  if(WiFi.status() == WL_CONNECTED){
    HTTPClient http;
    http.begin(serverName);
    http.addHeader("Content-Type", "application/json");

    // Read Sensors
    int phRaw = analogRead(PH_PIN);
    float ph = map(phRaw, 0, 4095, 0, 140) / 10.0; // Simplified calibration

    int turbRaw = analogRead(TURBIDITY_PIN);
    float turbidity = map(turbRaw, 0, 4095, 100, 0); // Simplified calibration

    int tdsRaw = analogRead(TDS_PIN);
    float tds = map(tdsRaw, 0, 4095, 0, 1000); // Simplified calibration

    sensors.requestTemperatures(); 
    float temperature = sensors.getTempCByIndex(0);

    // Create JSON payload
    String jsonPayload = "{";
    jsonPayload += "\\"ph\\":" + String(ph) + ",";
    jsonPayload += "\\"turbidity\\":" + String(turbidity) + ",";
    jsonPayload += "\\"tds\\":" + String(tds) + ",";
    jsonPayload += "\\"temperature\\":" + String(temperature) + ",";
    jsonPayload += "\\"lat\\":" + String(latitude) + ",";
    jsonPayload += "\\"lng\\":" + String(longitude);
    jsonPayload += "}";

    int httpResponseCode = http.POST(jsonPayload);
    Serial.print("HTTP Response code: ");
    Serial.println(httpResponseCode);
    
    http.end();
  }
  
  // Real mode: delay(60000);
  delay(60000); 
}`}
      </pre>

      <h3 className="text-xl font-semibold mt-6 mb-2">4. Pollution Algorithm Explanation</h3>
      <p>
        The backend calculates a pollution score from 0 to 100, where 0 is perfectly clean and 100 is highly polluted.
      </p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong>pH:</strong> Ideal is 7.0. Deviations add to the penalty score.</li>
        <li><strong>Turbidity:</strong> Ideal is &lt; 5 NTU. Values above 5 add to the penalty.</li>
        <li><strong>TDS:</strong> Ideal is &lt; 300 ppm. Values above 300 add to the penalty.</li>
        <li><strong>Temperature:</strong> Ideal is 20-30 °C. Values outside this range add to the penalty.</li>
      </ul>
      <p className="mt-2">The total score is mapped to a color and level:</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><span className="text-blue-600 font-bold">0-20: Blue (Clean)</span></li>
        <li><span className="text-green-600 font-bold">21-40: Green (Safe)</span></li>
        <li><span className="text-yellow-600 font-bold">41-60: Yellow (Moderate)</span></li>
        <li><span className="text-orange-600 font-bold">61-80: Orange (Polluted)</span></li>
        <li><span className="text-red-600 font-bold">81-100: Red (Highly Polluted)</span></li>
      </ul>

      <h3 className="text-xl font-semibold mt-6 mb-2">5. Deployment Instructions (Free Server)</h3>
      <p>To deploy this backend for free, you can use <strong>Render</strong> or <strong>Vercel</strong>.</p>
      <ol className="list-decimal pl-5 space-y-2 mt-2">
        <li>Push your code to a GitHub repository.</li>
        <li>Go to <a href="https://render.com" className="text-blue-600 hover:underline" target="_blank" rel="noreferrer">Render.com</a> and sign up.</li>
        <li>Click "New Web Service" and connect your GitHub repo.</li>
        <li>Set the Build Command to <code>npm install && npm run build</code>.</li>
        <li>Set the Start Command to <code>npm start</code>.</li>
        <li>Click "Create Web Service". Once deployed, you will get a URL (e.g., <code>https://my-water-app.onrender.com</code>).</li>
        <li>Update the <code>serverName</code> in your ESP32 code with this new URL.</li>
      </ol>

      <h3 className="text-xl font-semibold mt-6 mb-2">6. Bonus Improvements for Judges</h3>
      <ul className="list-disc pl-5 space-y-2">
        <li><strong>Database Integration:</strong> Connect MongoDB or Firebase to store historical data persistently. Currently, data is kept in memory and lost on restart.</li>
        <li><strong>Machine Learning:</strong> Use a simple ML model (like Random Forest) to predict future pollution levels based on historical trends.</li>
        <li><strong>Alert System:</strong> Integrate Twilio or a Telegram Bot API to send SMS/messages when the water becomes "Highly Polluted".</li>
        <li><strong>Solar Power:</strong> Power the ESP32 using a small solar panel and an 18650 battery shield to make it a truly remote IoT node.</li>
      </ul>
    </div>
  );
}
