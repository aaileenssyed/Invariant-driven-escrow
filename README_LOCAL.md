# Local Development Guide: Invariant-Driven Escrow

Follow these steps to run this project on your own machine. This setup is optimized for local smart contract development and testing.

## 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [MetaMask](https://metamask.io/) Extension
- A code editor (like VS Code)

## 2. Installation
```bash
# Install npm packages
npm install
```

## 3. Running the Blockchain (Hardhat)
Open a terminal and start the local node:
```bash
npx hardhat node
```
*Keep this terminal open. It will print 20 test accounts and their private keys. You will need these to get test ETH.*

## 4. Deploying Contracts
Open a second terminal and run:
```bash
npx hardhat run scripts/deploy.cjs --network localhost
```
*Copy the addresses for `EscrowVulnerable` and `EscrowSecure` printed in the terminal.*

## 5. Running the Frontend
```bash
# Start the custom server (which handles the RPC proxy)
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 6. MetaMask Configuration (Crucial)

To connect MetaMask to your local instance, you must add the network manually.

### Option A: Using the RPC Proxy (Recommended for consistency)
This uses the same port as your web app (3000) and proxies requests to the blockchain.
- **Network Name:** Hardhat Proxy
- **RPC URL:** `http://localhost:3000/api/rpc`
- **Chain ID:** `1337`
- **Currency:** `ETH`

### Option B: Direct Connection
- **Network Name:** Hardhat Direct
- **RPC URL:** `http://127.0.0.1:8545`
- **Chain ID:** `31337`
- **Currency:** `ETH`

---

## 7. Troubleshooting "Unable to Connect"

If MetaMask says "Could not fetch chain ID" or "Unable to connect":

1. **Reset MetaMask Account**:
   - Open MetaMask > Settings > Advanced.
   - Click **Clear activity tab data** (or **Reset Account**).
   - *Why?* MetaMask often gets "stuck" if you've run a local node previously with the same Chain ID but different block history.

2. **Check CORS / Private Network Access**:
   - Modern browsers (Chrome, Brave) block requests to local servers unless the server sends the `Access-Control-Allow-Private-Network: true` header.
   - The `server.ts` in this project is already configured to send this header.

3. **Check the Terminal**:
   - Look at the terminal where you ran `npm run dev`.
   - If you see `[RPC Proxy] Method: ...` logs, it means MetaMask is successfully talking to your server.
   - If you see `Hardhat node not reachable`, ensure `npx hardhat node` is still running in the other terminal.

4. **Import a Test Account**:
   - To get test ETH, copy one of the **Private Keys** from the `npx hardhat node` terminal.
   - In MetaMask, click Account > Import Account and paste the key.
   - You should immediately see 10,000 ETH.

## 8. Testing the Invariants
- Paste the **Vulnerable** address into the app.
- Deposit some ETH, then click "Emergency Pause".
- Notice you can still withdraw—this is the invariant violation.
- Switch to the **Secure** address and try the same—it will block you correctly.
