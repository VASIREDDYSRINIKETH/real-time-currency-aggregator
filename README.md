# Forex Tracker - Real-Time Data Aggregation Service

A highly reliable currency exchange rate tracker designed to solve the problem of unreliable free public APIs by using multiple data sources and an intelligent fallback strategy.

## Initial Thought Process & Strategy

When reading the prompt, the primary constraint was to fix the conversion rate drop caused by broken trust on the free tier. 
Free users don't necessarily need millisecond accuracy; they need **reliability** and **transparency**. 

**My approach:**
1. **Never Crash**: The backend must handle all API failures cleanly. 
2. **Layered Fallbacks**: 
    1. Primary: `exchangerate-api.com`
    2. Secondary: `frankfurter.app` (If primary fails)
    3. Cache: In-memory last-known-good rates (If both APIs fail)
3. **Transparent UI**: Users are more forgiving if you tell them *why* data is delayed. I designed a "Freshness Indicator" component based on the backend's response status (`fresh`, `fallback`, `stale`).

## Setup Instructions

### Prerequisites
- Node.js (v18+)
- npm

### 1. Build and Run Backend

```bash
cd backend
npm install
npm start
```
The backend server will run on `http://localhost:3000`.

### 2. Build and Run Frontend

Open a new terminal window:

```bash
cd frontend
npm install
npm run dev
```
The application will usually run on `http://localhost:5173`.

## Architecture Details

- **Backend (Express)**: Exposes a single `/api/rates` endpoint. Includes a `currencyService` that wraps axios calls in try/catch blocks with strict timeouts to prevent hanging requests when public APIs are slow. 
- **Frontend (React + Vite + TailwindCSS)**: A modern, modular frontend calling the backend. It includes auto-refresh logic (5 mins), manual refresh constraints, and conditional UI rendering based on network state.
