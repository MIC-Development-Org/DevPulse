import * as React from "react";
import { CodeBlock } from "@/components/reader/code-block";
import { DataTable, Figure } from "./parts";
import type { LessonParts, PracticeData } from "./types";

function DappArchitectureFigure() {
  const nodes = [
    { x: 12, title: "1. Web Frontend", sub: "HTML + ethers.js", accent: false },
    { x: 172, title: "2. Browser Wallet", sub: "MetaMask (Signs Tx)", accent: true },
    { x: 332, title: "3. Sepolia RPC", sub: "Broadcasts to P2P", accent: false },
    { x: 492, title: "4. Smart Contract", sub: "EVM State + Logs", accent: true },
  ];
  return (
    <svg
      viewBox="0 0 644 130"
      className="w-full h-auto min-w-[560px] text-foreground"
      role="img"
      aria-labelledby="bc-dapp-arch-title"
    >
      <title id="bc-dapp-arch-title">
        End-to-end dApp flow from web frontend through wallet and RPC node to the Sepolia smart contract
      </title>
      <defs>
        <marker
          id="bc-dapp-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
        </marker>
      </defs>
      {nodes.map((n, i) => (
        <g key={n.title} className={n.accent ? "text-teal-700 dark:text-mint" : "text-foreground"}>
          <rect
            x={n.x}
            y={18}
            width={140}
            height={68}
            rx={8}
            fill="currentColor"
            fillOpacity={n.accent ? 0.12 : 0.05}
            stroke="currentColor"
            strokeOpacity={n.accent ? 0.85 : 0.35}
          />
          <text x={n.x + 12} y={44} fontSize={12.5} fontWeight={700} fill="currentColor">
            {n.title}
          </text>
          <text x={n.x + 12} y={66} fontSize={11.5} fill="currentColor" fillOpacity={0.75}>
            {n.sub}
          </text>
          {i < nodes.length - 1 && (
            <line
              x1={n.x + 140}
              y1={52}
              x2={n.x + 158}
              y2={52}
              stroke="currentColor"
              strokeWidth={1.5}
              markerEnd="url(#bc-dapp-arrow)"
            />
          )}
        </g>
      ))}
      <text x={12} y={114} fontSize={12} fill="currentColor" fillOpacity={0.75}>
        Reads (eth_call) query the RPC node for free; writes (eth_sendTransaction) require a wallet signature and Sepolia test ETH.
      </text>
    </svg>
  );
}

function Concept() {
  return (
    <div className="space-y-4 text-sm leading-relaxed text-foreground/80">
      <p>
        A decentralized application (<strong>dApp</strong>) replaces a centralized backend API and database with a{" "}
        <strong>smart contract</strong> deployed on a blockchain. Your frontend remains standard HTML, CSS, and
        JavaScript, while state transitions are validated by network consensus and recorded transparently on-chain.
      </p>

      <Figure caption="Figure 6.1: Request path for a browser-based dApp interacting with a contract on the Sepolia test network.">
        <DappArchitectureFigure />
      </Figure>

      <h4 className="text-base font-semibold text-foreground pt-2">Four Building Blocks of a Working dApp</h4>
      <DataTable
        head={["Component", "What It Does", "How Your Frontend Uses It"]}
        rows={[
          [
            "Contract Address",
            "The 20-byte hex identifier (0x…) created when your contract is deployed to Sepolia.",
            "Tells ethers.js which on-chain account holds your contract code and storage.",
          ],
          [
            "ABI (Application Binary Interface)",
            "A JSON list describing your contract's functions, parameter types, return values, and events.",
            "Encodes JavaScript function calls into EVM calldata and decodes return bytes.",
          ],
          [
            "Provider (RPC)",
            "A read-only connection to an Ethereum node (exposed via window.ethereum or an RPC URL).",
            "Executes view/pure calls (eth_call) with zero gas and no wallet popup.",
          ],
          [
            "Signer (Wallet)",
            "An account controller (such as MetaMask) that holds private keys for signing transactions.",
            "Signs and broadcasts state-changing transactions (eth_sendTransaction) using test ETH.",
          ],
        ]}
      />

      <h4 className="text-base font-semibold text-foreground pt-2">The Four-Step Build &amp; Deploy Workflow</h4>
      <ol className="list-decimal pl-5 space-y-2">
        <li>
          <strong>Compile in Remix IDE:</strong> Write your Solidity contract (<code>pragma solidity ^0.8.20;</code>) in{" "}
          <code>remix.ethereum.org</code>, compile it with the Solidity compiler, and copy the generated{" "}
          <strong>ABI</strong> from the compilation tab.
        </li>
        <li>
          <strong>Fund a Testnet Wallet:</strong> Switch MetaMask to the <strong>Sepolia</strong> test network (Chain ID{" "}
          <code>11155111</code>) and claim free test ETH from a public Sepolia faucet so you can pay gas fees.
        </li>
        <li>
          <strong>Deploy via Injected Provider:</strong> In Remix&apos;s <em>Deploy &amp; Run Transactions</em> panel,
          select <strong>Injected Provider - MetaMask</strong>, pass your initial constructor argument, confirm the
          transaction in your wallet, and copy the deployed contract address.
        </li>
        <li>
          <strong>Verify on Sepolia Etherscan:</strong> Open <code>sepolia.etherscan.io</code>, search your transaction
          hash or contract address, inspect the gas used and emitted event logs, and optionally publish your Solidity
          source code so anyone can read and call it directly on the explorer.
        </li>
      </ol>
    </div>
  );
}

function Example() {
  const solidityCode = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract HelloWorld {
    string private message;

    event MessageUpdated(
        address indexed sender,
        string oldMessage,
        string newMessage
    );

    constructor(string memory initialMessage) {
        require(bytes(initialMessage).length > 0, "Message cannot be empty");
        message = initialMessage;
    }

    function getMessage() external view returns (string memory) {
        return message;
    }

    function updateMessage(string calldata newMessage) external {
        require(bytes(newMessage).length > 0, "Message cannot be empty");
        string memory previous = message;
        message = newMessage;
        emit MessageUpdated(msg.sender, previous, newMessage);
    }
}`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>HelloWorld Sepolia dApp</title>
  <script src="https://cdn.jsdelivr.net/npm/ethers@6.13.4/dist/ethers.umd.min.js"></script>
</head>
<body>
  <h2>HelloWorld dApp (Sepolia)</h2>
  <button id="connectBtn">Connect Wallet</button>
  <p id="status">Not connected</p>

  <p><strong>On-chain message:</strong> <span id="currentMsg">—</span></p>
  <button id="readBtn">Refresh Message</button>

  <div style="margin-top: 12px;">
    <input id="msgInput" type="text" placeholder="Enter a new greeting" />
    <button id="writeBtn">Update On-Chain</button>
  </div>

  <script>
    const CONTRACT_ADDRESS = "0xYourDeployedSepoliaContractAddress";
    const ABI = [
      "function getMessage() view returns (string)",
      "function updateMessage(string newMessage)"
    ];

    let provider, signer, contract;

    document.getElementById("connectBtn").onclick = async () => {
      if (!window.ethereum) return alert("Install MetaMask first.");
      provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      signer = await provider.getSigner();
      contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
      document.getElementById("status").textContent = "Connected: " + (await signer.getAddress());
      document.getElementById("currentMsg").textContent = await contract.getMessage();
    };

    document.getElementById("readBtn").onclick = async () => {
      if (!contract) return alert("Connect wallet first.");
      document.getElementById("currentMsg").textContent = await contract.getMessage();
    };

    document.getElementById("writeBtn").onclick = async () => {
      if (!contract) return alert("Connect wallet first.");
      const nextMsg = document.getElementById("msgInput").value.trim();
      if (!nextMsg) return;
      document.getElementById("status").textContent = "Confirm transaction in MetaMask...";
      const tx = await contract.updateMessage(nextMsg);
      document.getElementById("status").textContent = "Waiting for block confirmation...";
      await tx.wait();
      document.getElementById("status").textContent = "Confirmed! Tx: " + tx.hash;
      document.getElementById("currentMsg").textContent = await contract.getMessage();
    };
  </script>
</body>
</html>`;

  return (
    <div className="space-y-4 text-sm leading-relaxed text-foreground/80">
      <p>
        First, deploy <code>HelloWorld.sol</code> to Sepolia using Remix IDE with an initial message such as{" "}
        <code>&quot;Hello, DevPulse!&quot;</code>. Notice that <code>getMessage()</code> is marked <code>view</code>{" "}
        (free to call), whereas <code>updateMessage()</code> modifies contract storage and emits a{" "}
        <code>MessageUpdated</code> log for block explorers.
      </p>

      <CodeBlock language="solidity" filename="HelloWorld.sol" code={solidityCode} />

      <p>
        Next, paste your deployed contract address into <code>index.html</code> below and serve the file locally (for
        example with VS Code Live Server or <code>npx serve</code>). Note how <code>ethers</code> v6 accepts human-readable
        ABI signatures directly.
      </p>

      <CodeBlock language="html" filename="index.html" code={htmlCode} />
    </div>
  );
}

function Mistakes() {
  const items = [
    {
      title: "Deploying to Remix VM instead of Injected Provider",
      body: "Remix defaults to an in-memory browser simulator (Remix VM). Contracts deployed there exist only in your browser tab and cannot be found on Sepolia Etherscan or reached by an external page. Always switch Environment to Injected Provider - MetaMask before clicking Deploy.",
    },
    {
      title: "Wrong Network Chain ID or Stale ABI",
      body: "If MetaMask is set to Ethereum Mainnet instead of Sepolia (Chain ID 11155111), your contract address will return empty bytecode (0x) and calls will fail. Whenever you edit Solidity function signatures, update the ABI in your frontend as well.",
    },
    {
      title: "Reading State Before Waiting for tx.wait()",
      body: "Calling contract.updateMessage() only submits the transaction to the mempool; the blockchain state has not changed yet. Always await tx.wait() before calling getMessage(), otherwise your UI will re-read the old value.",
    },
    {
      title: "Hardcoding Private Keys in Frontend Files",
      body: "Never paste a wallet private key or 12-word recovery phrase into HTML/JavaScript or commit it to Git. Automated bots scan public repositories continuously and drain exposed wallets within seconds—even on testnets. Always delegate signing to window.ethereum.",
    },
  ];

  return (
    <div className="space-y-3 text-sm leading-relaxed text-foreground/80">
      {items.map((m) => (
        <div
          key={m.title}
          className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-1"
        >
          <p className="font-semibold text-foreground">{m.title}</p>
          <p className="text-foreground/75">{m.body}</p>
        </div>
      ))}
    </div>
  );
}

const PRACTICE: PracticeData = {
  task:
    "Extend HelloWorld.sol into GuestbookGreeting.sol by adding two public state variables: uint256 public updateCount (initialized to 0) and address public lastUpdater (initialized to msg.sender in the constructor). Increment updateCount and set lastUpdater = msg.sender inside updateMessage(). Deploy the contract to Sepolia, call updateMessage() twice, verify the transaction logs on Sepolia Etherscan, and display updateCount alongside the greeting in your HTML page.",
  filename: "GuestbookGreeting.sol",
  language: "solidity",
  code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract GuestbookGreeting {
    string private message;
    uint256 public updateCount;
    address public lastUpdater;

    event MessageUpdated(
        address indexed sender,
        string oldMessage,
        string newMessage,
        uint256 newCount
    );

    constructor(string memory initialMessage) {
        require(bytes(initialMessage).length > 0, "Message cannot be empty");
        message = initialMessage;
        lastUpdater = msg.sender;
    }

    function getMessage() external view returns (string memory) {
        return message;
    }

    function updateMessage(string calldata newMessage) external {
        require(bytes(newMessage).length > 0, "Message cannot be empty");
        string memory previous = message;
        message = newMessage;
        updateCount += 1;
        lastUpdater = msg.sender;
        emit MessageUpdated(msg.sender, previous, newMessage, updateCount);
    }
}`,
};

export const capstone: LessonParts = {
  concept: Concept,
  example: Example,
  mistakes: Mistakes,
  practice: PRACTICE,
};