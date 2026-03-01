import express from "express";
import { createServer as createViteServer } from "vite";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Add CORS headers for MetaMask
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.header("Access-Control-Allow-Private-Network", "true");
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // 1. Start Hardhat Node in the background
  console.log("Starting Hardhat node...");
  const hardhatNode = spawn("npx", ["hardhat", "node"], {
    shell: true,
  });

  hardhatNode.stdout.on("data", (data) => {
    const output = data.toString();
    if (output.includes("Started HTTP and JSON-RPC server at")) {
      console.log("Hardhat node is ready. Deploying contracts...");
      // 2. Deploy contracts to the local node
      spawn("npx", ["hardhat", "run", "scripts/deploy.cjs", "--network", "localhost"], {
        shell: true,
      });
    }
  });

  // 3. RPC Proxy Endpoint
  // This allows MetaMask to talk to the internal Hardhat node via Port 3000
  app.post("/api/rpc", async (req, res) => {
    console.log(`[RPC Proxy] Method: ${req.body?.method}`);
    try {
      const response = await fetch("http://127.0.0.1:8545", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body),
      });
      const data = await response.json();
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: "Hardhat node not reachable" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`RPC Proxy available at http://localhost:${PORT}/api/rpc`);
  });
}

startServer();
