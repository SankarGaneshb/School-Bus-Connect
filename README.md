# School Bus Connect 🚌

A real-time school bus tracking and attendance management system powered by React and Google Gemini AI.

## 🌟 Features

- **Role-Based Dashboards**: Distinct views for Admins, Drivers, and Parents.
- **Live Map Visualization**: dynamic rendering of routes, stops, students, and live traffic conditions.
- **AI Route Optimization**: Drivers can reorder their stops based on traffic density (Green/Orange/Red).
- **Safety Insights**: Parents can use AI to analyze the safety and surroundings of their child's bus stop.
- **Attendance Management**: Parents can mark students as "Absent" or "Planned" to update the driver's manifest instantly.

## 📖 User Guide

### 1. For Admins (The Command Center)
*   **Fleet Monitor**: Upon logging in, you see the dashboard for the first active driver.
*   **Switching Views**: Use the User Menu (top right) to switch between "Admin", "Driver", or "Parent" personas for testing.
*   **Managing Assignments**:
    *   Select a driver from the list to zoom into their specific route.
    *   Use the dropdowns next to student names to reassign them to different drivers.
*   **Simulation**: Click **"Simulate"** to move buses along their path. Click **"Refresh Traffic"** (top right) to randomize road conditions and test the optimization logic.

### 2. For Drivers (The Co-Pilot)
*   **Digital Manifest**: Your control panel lists stops in order. You can see how many students are at each stop.
*   **Traffic Awareness**: The map displays route segments in color:
    *   🟢 **Green**: Low Traffic
    *   🟠 **Orange**: Medium Traffic
    *   🔴 **Red**: Heavy Traffic
*   **Optimization**: If your route is red, click the **"Optimize"** button (Sparkles icon). The system will calculate a more efficient stop order based on current traffic data.
*   **Next Stop**: Click "Next Stop" to advance your bus position manually.

### 3. For Parents (Peace of Mind)
*   **Status Update**: In the dashboard, toggle your child's status:
    *   **Going**: Child is waiting for the bus (Blue).
    *   **Not Going**: Child is absent (Red). The driver sees this instantly and won't wait.
*   **Stop Safety Check**: Click **"Verify Stop Safety"**. This uses Google Gemini AI to pull real-world data about the bus stop's location (surroundings, safety features) and displays a summary.
*   **Live Tracking**: Watch the bus icon move in real-time relative to your assigned stop.

## 🛠 Technical Stack

*   **Frontend**: React 19, TypeScript
*   **Styling**: Tailwind CSS
*   **Icons**: Lucide React
*   **AI/ML**: Google GenAI SDK (Gemini 2.5 Flash)
*   **Map Engine**: Custom SVG-based coordinate mapping system (No external map API costs).

## 🚀 Getting Started

1.  Clone the repository.
2.  Ensure you have a valid `API_KEY` for Google Gemini in your environment variables.
3.  Run `npm install` and `npm start`.
