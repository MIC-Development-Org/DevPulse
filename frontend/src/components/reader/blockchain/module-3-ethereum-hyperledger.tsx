import * as React from "react";
import { Callout } from "@/components/reader/callout";
import { CodeBlock } from "@/components/reader/code-block";
import { DataTable, Figure } from "./parts";
import { FlowFigure, H3 } from "./shared-figures";
import type { LessonParts, PracticeData } from "./types";

const EXAMPLE_CODE = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract PiggyBank {
    address public owner;
    mapping(address => uint256) public balances;

    event Deposited(address indexed from, uint256 amount);
    event Withdrawn(address indexed to, uint256 amount);

    constructor() {
        owner = msg.sender;                 // the deployer becomes the owner
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Not the owner");
        _;                                  // the wrapped function body runs here
    }

    function deposit() external payable {
        require(msg.value > 0, "Send some ETH");
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external {
        require(balances[msg.sender] >= amount, "Insufficient balance");   // Checks
        balances[msg.sender] -= amount;                                    // Effects
        (bool ok, ) = payable(msg.sender).call{value: amount}("");         // Interactions
        require(ok, "Transfer failed");
        emit Withdrawn(msg.sender, amount);
    }

    function myBalance() external view returns (uint256) {
        return balances[msg.sender];        // free to call off-chain
    }

    function setOwner(address newOwner) external onlyOwner {
        owner = newOwner;
    }
}`;

function Concept() {
  return (
    <div className="space-y-4 text-foreground/80 leading-relaxed">
      <H3>Ethereum: a programmable state machine</H3>
      <p>
        Bitcoin tracks unspent outputs. Ethereum keeps a global <strong>state</strong> that maps 20-byte addresses to account
        states, and the <strong>Ethereum Virtual Machine (EVM)</strong> updates it deterministically. There are two kinds of account:
      </p>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Externally owned account (EOA):</strong> controlled by a private key. It has an ETH balance and a nonce (transaction counter) but no code. Only an EOA can start a transaction.</li>
        <li><strong>Contract account:</strong> controlled by its bytecode. It has a balance and persistent storage, and runs only when a transaction or another contract calls it.</li>
      </ul>
      <p>
        The EVM is Turing-complete, so a buggy loop could freeze every node. <strong>Gas</strong> prevents that. Every opcode has
        a gas cost (adding two numbers is 3 gas, writing a new storage word up to 20,000). The sender sets a <em>gas limit</em> and
        a price per gas in Gwei (1 ETH = 10⁹ Gwei = 10¹⁸ Wei). If gas runs out, all state changes revert, but the gas spent is still paid.
      </p>

      <H3>Solidity in five minutes</H3>
      <p>
        Solidity is a statically typed, curly-brace language for the EVM. The rules that differ from ordinary programming: every
        state write costs gas, deployed code cannot be edited, and a transaction is all-or-nothing. A file starts with an SPDX
        license comment and a <code>pragma</code> version line, then one or more <code>contract</code> blocks (like classes).
      </p>
      <DataTable
        head={["Topic", "What to remember"]}
        rows={[
          ["Types", "bool, uint256 (0.8+ reverts on overflow), int256, address / address payable, string, bytes32, mapping(key => value), struct, enum"],
          ["Data locations", "storage = permanent on-chain state (most expensive). memory = temporary, per call. calldata = read-only call arguments; avoids a copy and saves gas."],
          ["Visibility", "public, external, internal (this contract and children), private (this contract only, but the data is still readable on the public ledger)"],
          ["Mutability", "view reads state, pure touches no state, payable accepts ETH"],
          ["Globals", "msg.sender (immediate caller), msg.value (Wei sent), block.timestamp (seconds)"],
          ["Errors", "require(condition, message) for input and access checks; revert with custom errors; events for off-chain logs"],
        ]}
      />

      <H3>From source code to a live contract</H3>
      <Figure caption="Figure 3.1: The compiler produces bytecode and an ABI; a deployment transaction with no recipient creates the contract.">
        <FlowFigure
          id="bc3-deploy"
          title="Four steps from Solidity source to a deployed contract"
          steps={[
            { t: "Source", s: ["Contract.sol", "(Solidity)"] },
            { t: "Compile", s: ["solc makes", "bytecode + ABI"] },
            { t: "Deploy tx", s: ["to = empty,", "data = bytecode"] },
            { t: "Live", s: ["new address,", "called via ABI"] },
          ]}
        />
      </Figure>
      <p>
        The <strong>ABI</strong> is a JSON description of the contract’s functions and types, so clients such as ethers.js know how to
        encode calls. The new contract’s address is derived from the deployer’s address and nonce. Common tools are the Remix IDE
        (in the browser), Hardhat and Foundry, and you can test on a local network or a public testnet such as Sepolia before mainnet.
      </p>

      <H3>Hyperledger Fabric: a permissioned alternative</H3>
      <p>
        Enterprises often need known participants, private deals, steady throughput and no volatile gas fees. Fabric (a Linux
        Foundation framework) is built for that:
      </p>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Permissioned identity:</strong> every actor holds an X.509 certificate issued by a Certificate Authority.</li>
        <li><strong>No native coin, no mining:</strong> consensus comes from a pluggable ordering service (for example Raft, or a BFT option).</li>
        <li><strong>Channels:</strong> private sub-ledgers so competitors on one network share only what concerns them.</li>
        <li><strong>Chaincode:</strong> smart contracts written in general-purpose languages (Go, Java, Node.js) and run in containers.</li>
      </ul>
      <DataTable
        head={["Component", "Responsibility"]}
        rows={[
          ["Client application / SDK", "Builds transaction proposals, collects endorsements, submits to the orderer"],
          ["Peers", "Hold ledger copies and run chaincode. Endorsing peers simulate and sign; committing peers validate and append blocks."],
          ["Ledger", "An append-only blockchain log plus a World State (LevelDB or CouchDB) holding the current key-value data"],
          ["Ordering service", "Puts endorsed transactions in a strict order, cuts blocks, and sends them to peers. It never runs chaincode."],
          ["Channels", "Each has its own ledger and chaincode instances"],
          ["Fabric CA", "Issues X.509 certificates"],
        ]}
      />
      <p>
        <strong>Identity.</strong> A CA issues a certificate binding a public key to attributes such as organization and role. The
        <strong> Membership Service Provider (MSP)</strong> is the configuration that says which CAs an organization trusts and turns
        certificates into roles (for example “admin of Org1MSP”). An <strong>endorsement policy</strong> says which organizations must
        sign a transaction, such as <code>{"AND('Org1MSP.peer', 'Org2MSP.peer')"}</code>.
      </p>
      <p>
        <strong>Go for chaincode.</strong> Go is the usual chaincode language. Struct types model assets, and fields must start with a
        capital letter so the JSON encoder can export them. Methods attach to a struct with a receiver, such as
        <code> func (c *AssetContract) CreateAsset(...)</code>. Go has no exceptions: functions return an <code>error</code> as the last
        value and callers check <code>if err != nil</code>. State is read and written through the stub with
        <code> GetState(id)</code> and <code>PutState(id, bytes)</code>.
      </p>

      <H3>Execute, order, validate</H3>
      <p>
        Bitcoin and Ethereum <em>order first, then execute</em> on every node. Fabric executes first on a few endorsing peers, then orders,
        then validates, so chaincode does not run on every peer at commit time.
      </p>
      <Figure caption="Figure 3.2: Fabric's transaction flow. Endorsers simulate without committing; committing peers check the policy and versions.">
        <FlowFigure
          id="bc3-fabric"
          title="Five steps of the Fabric transaction flow"
          steps={[
            { t: "Propose", s: ["Client asks", "endorsers"] },
            { t: "Endorse", s: ["Peers simulate,", "sign RW-set"] },
            { t: "Order", s: ["Orderer puts", "txs in a block"] },
            { t: "Deliver", s: ["Block sent to", "all peers"] },
            { t: "Validate", s: ["Policy + MVCC", "then commit"] },
          ]}
        />
      </Figure>
      <p>
        An endorsing peer produces a <strong>read-write set</strong>: the keys and versions it read, and the new values it wants to write.
        At commit time each peer checks the endorsement policy and runs <strong>multiversion concurrency control (MVCC)</strong>: the
        versions read must still match the World State. If another transaction changed the key first, this one is flagged invalid. It stays
        in the block for audit but changes no state.
      </p>

      <H3>Composer, briefly</H3>
      <p>
        Hyperledger Composer was a modeling layer on top of Fabric. A business network archive (<code>.bna</code>) holds four files:
        <code> models/network.cto</code> (assets, participants, transactions, events), <code>lib/logic.js</code> (JavaScript transaction
        processors), <code>permissions.acl</code> (who may do what) and <code>queries.qry</code> (named queries). It could also generate a
        REST server for the model.
      </p>
    </div>
  );
}

function Example() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-foreground/80 leading-relaxed">
        A small Solidity contract that takes deposits, lets each user withdraw their own balance, and lets the owner hand over
        ownership. It uses a modifier, events, a payable function, a view function and the Checks-Effects-Interactions order.
        You can paste it into the Remix IDE (remix.ethereum.org), compile it, and try it on the built-in test network.
      </p>
      <CodeBlock language="solidity" filename="PiggyBank.sol" code={EXAMPLE_CODE} />
      <Callout type="tip" title="Why the balance is reduced before the ETH is sent">
        Sending ETH to a contract runs that contract’s code, which could call <code>withdraw</code> again before your function
        finishes. If the balance still showed the old value, it could drain the contract. Updating state first means the second call sees
        the reduced balance and fails its check. This order is called Checks-Effects-Interactions.
      </Callout>
      <Callout type="note" title="Fabric, same idea">
        Fabric has no gas and no reentrancy in this sense, because endorsers only simulate. Its equivalent concern is the read set:
        two transactions that read the same key version cannot both commit.
      </Callout>
    </div>
  );
}

function Mistakes() {
  return (
    <>
      <Callout type="mistake" title="Mistake: thinking private means secret">
        A <code>private</code> variable only stops other contracts from reading it by name. Anyone can read contract storage from the
        public chain. Never store secrets in contract state.
      </Callout>
      <Callout type="mistake" title="Mistake: sending ETH before updating balances">
        Making the external call first is the classic reentrancy bug. Check, update your own state, then interact.
      </Callout>
      <Callout type="warning" title="msg.sender is the immediate caller">
        If contract A calls contract B, then inside B <code>msg.sender</code> is A, not the person who started the transaction. Only an
        EOA can start a transaction.
      </Callout>
      <Callout type="warning" title="Struct copies in Solidity">
        Declaring <code>Voter memory v = voters[addr]</code> edits a temporary copy. To change what is saved on-chain, use
        <code> Voter storage v = voters[addr]</code>.
      </Callout>
      <Callout type="note" title="An invalid Fabric transaction is not deleted">
        A transaction that fails the MVCC check stays in the block, flagged invalid, so the audit trail remains. It simply does not change
        the World State.
      </Callout>
    </>
  );
}

const PRACTICE: PracticeData = {
  task:
    "In the Remix IDE (remix.ethereum.org), write a contract named OwnedCounter: a public owner (set in the constructor) and a public count; increment() that anyone can call; reset() that only the owner can call (use a modifier); and an event CountChanged that fires on every change. Compile it, deploy it to the Remix VM, call increment() from two different accounts, then switch to a non-owner account and confirm that reset() reverts. Note the gas shown for increment() and for reading count, and explain the difference.",
  filename: "Solution Steps",
  language: "solidity",
  code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract OwnedCounter {
    address public owner;
    uint256 public count;

    event CountChanged(address indexed by, uint256 newCount);

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Only the owner can reset");
        _;
    }

    function increment() external {
        count += 1;
        emit CountChanged(msg.sender, count);
    }

    function reset() external onlyOwner {
        count = 0;
        emit CountChanged(msg.sender, 0);
    }
}

// Gas: increment() is a transaction that writes storage, so it costs gas.
// Reading count is a view call made off-chain, which is free.`,
};

export const ethHyperledger: LessonParts = { concept: Concept, example: Example, mistakes: Mistakes, practice: PRACTICE };
