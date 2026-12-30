# StockPilot — Inventory Management System

A responsive dark-themed inventory management project built with HTML, CSS and vanilla JavaScript.

## Run the project
1. Extract the ZIP file.
2. Open `index.html` in Chrome, Edge or Firefox.
3. No installation, build process or server is required.

For development, you can open the folder in VS Code and use the Live Server extension.

## Features
- Dashboard with product, unit, inventory value and low-stock statistics
- Product create, read, update and delete operations
- SKU duplicate validation
- Category and supplier management
- Stock-in and stock-out movements with validation
- Transaction history and search/filter controls
- Low-stock alerts
- Category stock chart
- Inventory CSV export
- Responsive desktop and mobile layout
- Data persistence with browser localStorage

## Data storage and limitations
This is a front-end academic project. Data is stored in the browser's localStorage on the device/browser where it is used. Clearing browser site data can erase the saved inventory. It does not provide multi-user login, cloud synchronisation or server-side backups. For a real business deployment, add a backend API, database, authentication, authorisation and automated backups.

## Reset demo data
To reset the app, open browser Developer Tools → Console and run:
```js
localStorage.removeItem("stockpilot_inventory_v1");
location.reload();
```

## Files
- `index.html` — page structure
- `style.css` — dark responsive interface
- `script.js` — application logic and local storage
