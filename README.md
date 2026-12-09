# Northstar — Online Banking Demo

A responsive, browser-only banking dashboard built with plain HTML, CSS, and JavaScript. It demonstrates account summaries and simulated transactions without connecting to a bank or moving real money.

## Run it

Open `index.html` in a modern browser. No build step, package manager, or dependencies are required. Alternatively, serve the repository with any static file server:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Included demo features

- Overview dashboard with checking and savings sample balances
- Three sample accounts and recent transaction activity
- Simulated deposits, withdrawals, and transfers between demo accounts
- Balance validation and insufficient-funds checks
- Search activity and export transactions to CSV
- Hide/show balances and reset all sample data
- Responsive layout, keyboard focus states, and accessible form labels
- Demo account state saved in this browser's local storage under `northstar-demo-bank-v1`

## Important security and product limitations

This is a front-end demonstration, **not a production banking application**. It has no authentication, server, bank connection, payment processing, encryption, or fraud controls. All balances and transaction records are fictional and stored locally in the browser, where a user can inspect or change them. Do not use it to store credentials, personal financial information, or real account data. A real client banking product requires a secure backend, vetted financial service integrations, appropriate compliance and security reviews, and professional implementation.

Reset the demo from the dashboard footer. Clearing browser site data also clears the locally saved demo state.
