import * as React from "react";
import { Callout } from "@/components/reader/callout";
import { CodeBlock } from "@/components/reader/code-block";
import { DataTable, Figure, HashChainFigure, LayerStackFigure, MerkleFigure } from "./parts";
import type { LessonParts, PracticeData } from "./types";

const H3 = ({ children }: { children: React.ReactNode }) => (
  <h3 className="font-display text-lg font-semibold text-foreground pt-3">{children}</h3>
);

const CHAIN_CODE = `import hashlib

def sha256(text):
    return hashlib.sha256(text.encode()).hexdigest()

def merkle_root(tx_list):
    level = [sha256(tx) for tx in tx_list]
    while len(level) > 1:
        if len(level) % 2 == 1:
            level.append(level[-1])  # duplicate the last hash when the count is odd
        level = [sha256(level[i] + level[i + 1]) for i in range(0, len(level), 2)]
    return level[0]

def block_hash(prev_hash, root, nonce):
    return sha256(f"{prev_hash}|{root}|{nonce}")

def mine(prev_hash, txs, difficulty=4):
    root = merkle_root(txs)
    nonce = 0
    while True:
        h = block_hash(prev_hash, root, nonce)
        if h.startswith("0" * difficulty):   # "hash <= target", simplified
            return {"prev": prev_hash, "txs": txs, "root": root, "nonce": nonce, "hash": h}
        nonce += 1

def chain_is_valid(chain):
    for i, block in enumerate(chain):
        if merkle_root(block["txs"]) != block["root"]:
            return False, f"block {i}: Merkle root does not match its transactions"
        if block_hash(block["prev"], block["root"], block["nonce"]) != block["hash"]:
            return False, f"block {i}: header hash is wrong"
        if i > 0 and block["prev"] != chain[i - 1]["hash"]:
            return False, f"block {i}: previous-hash link is broken"
    return True, "chain is valid"

genesis = mine("0" * 64, ["coinbase -> alice 50"])
block1 = mine(genesis["hash"], ["coinbase -> bob 50", "alice -> carol 5"])
chain = [genesis, block1]
print(chain_is_valid(chain))

# Attack: rewrite a transaction inside block 0
chain[0]["txs"][0] = "coinbase -> mallory 50"
print(chain_is_valid(chain))

# The attacker repairs block 0 by recomputing its Merkle root and re-mining it
chain[0] = mine(genesis["prev"], chain[0]["txs"])
print(chain_is_valid(chain))`;

function Concept() {
  return (
    <div className="space-y-4 text-foreground/80 leading-relaxed">
      <H3>The trust problem</H3>
      <p>
        When people exchange value digitally (money, a property title, a shipment record), someone has to keep the books. In
        most systems that someone is a trusted middleman such as a bank or a registry. It holds the one authoritative ledger
        and stops anyone from spending the same digital asset twice, which is called the <strong>double-spending problem</strong>.
        A central ledger is fast, but it is also a single point of failure and a single point of control. It can go offline,
        censor a user, charge fees, or quietly edit history.
      </p>
      <p>
        A <strong>blockchain</strong> removes the middleman. Every participant (a <em>node</em>) keeps an identical,
        append-only copy of the ledger, and everyone follows the same rules for adding to it. Five properties follow from that
        design:
      </p>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Decentralization:</strong> data and control are spread across many nodes, not held by one organization.</li>
        <li><strong>Tamper-evidence (immutability):</strong> once a block is buried under later blocks, changing it means redoing the cryptographic work for every block after it.</li>
        <li><strong>Transparency:</strong> anyone with access can inspect the full history of state changes from the first block.</li>
        <li><strong>Cryptographic security:</strong> digital signatures prove who sent a transaction, and hashes chain the blocks together.</li>
        <li><strong>Programmability:</strong> modern chains run deterministic code (smart contracts) on the shared ledger.</li>
      </ul>

      <H3>Five layers</H3>
      <p>
        Like the TCP/IP stack, a blockchain is built in layers, so engineers can change one concern (for example the consensus
        rules) without redesigning the rest.
      </p>
      <Figure caption="Figure 1.1: The five logical layers of a blockchain system, from raw data structures at the bottom to user-facing applications at the top.">
        <LayerStackFigure />
      </Figure>
      <p>
        Industry usage adds a second, looser numbering: <strong>Layer 0</strong> is the underlying internet and cross-chain
        plumbing, <strong>Layer 1</strong> is the base chain itself (Bitcoin, Ethereum), and <strong>Layer 2</strong> is an
        off-chain scaling network, such as a rollup or payment channel, that settles back onto Layer 1. Do not mix the two
        numbering schemes.
      </p>

      <H3>Public, private and consortium chains</H3>
      <DataTable
        head={["", "Public (permissionless)", "Private (permissioned)", "Consortium (federated)"]}
        rows={[
          ["Who can join", "Anyone with internet access", "Members of one organization", "A pre-selected group of organizations"],
          ["Governance", "Community, developers and node operators", "The single owning enterprise", "A shared board across the members"],
          ["Consensus speed", "Slower: seconds to minutes", "Very fast: known validators", "Fast: deterministic voting"],
          ["Trust model", "Zero trust; incentives and cryptography", "High institutional trust", "Semi-trusted; members audit each other"],
          ["Typical uses", "Cryptocurrencies, open DeFi", "Internal audit trails, private registries", "Interbank clearing, supply chains, healthcare networks"],
        ]}
      />

      <H3>Inside a block</H3>
      <p>
        A block has two parts. The <strong>header</strong> is small (80 bytes in Bitcoin) and holds metadata: the protocol
        version, the hash of the previous block, the Merkle root of the transactions, a timestamp, the difficulty target and a
        nonce. The <strong>body</strong> holds a transaction counter and the list of validated transactions, starting with a
        reward transaction for the block producer.
      </p>
      <p>A block can be identified in two ways, and they are not interchangeable:</p>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          <strong>Block hash:</strong> the hash of the header (Bitcoin uses SHA-256 applied twice). It is computed from the
          header, not stored inside the block. Because the header contains the Merkle root, changing any transaction changes the
          block hash.
        </li>
        <li>
          <strong>Block height:</strong> the block’s position in the chain, counting from 0 for the Genesis block. Heights are
          not always unique: during a temporary fork, two competing blocks can share a height.
        </li>
      </ul>

      <H3>Hash pointers and Merkle trees</H3>
      <p>Tamper-evidence comes from two nested structures. Hash pointers link the blocks, and Merkle trees summarize the transactions inside each block.</p>
      <Figure caption="Figure 1.2: Each header stores the hash of its parent, so the blocks form a backward-linked chain.">
        <HashChainFigure />
      </Figure>
      <p>
        A good hash function (SHA-256, for example) maps any input to a fixed-length output and has three properties that
        matter here: it is <strong>one-way</strong> (you cannot work back from the hash to the input), <strong>collision
        resistant</strong> (finding two inputs with the same hash is infeasible), and it shows the{" "}
        <strong>avalanche effect</strong> (flipping one input bit scrambles about half of the output bits).
      </p>
      <p>
        A <strong>Merkle tree</strong> hashes each transaction to make the leaves, then hashes pairs of nodes upward until one
        32-byte <strong>Merkle root</strong> remains, which goes in the header. That gives two benefits. Any change to a
        transaction travels up the tree and changes the root, and with it the block hash. And a light (SPV) client can confirm a
        transaction is in a block using a <strong>Merkle proof</strong> of only about log₂(N) hashes, instead of downloading all N
        transactions.
      </p>
      <Figure caption="Figure 1.3: To check Tx B, a light client hashes it, combines it with H(A) to get H(AB), combines that with H(CD), and compares the result with the Merkle root in the block header.">
        <MerkleFigure />
      </Figure>
      <p>
        Two more building blocks complete the toolkit. <strong>Digital signatures</strong> use a private/public key pair: you
        sign with the private key, and any node verifies with the public key, so ownership is proven without revealing the secret.
        And chains track balances in one of two ways: the <strong>UTXO model</strong> (Bitcoin: transactions consume whole coins and
        create new ones) or the <strong>account model</strong> (Ethereum: balances are updated directly). A <em>full node</em>{" "}
        validates every block; a <em>light (SPV) node</em> keeps only headers and asks for proofs.
      </p>

      <H3>Consensus: agreeing without a referee</H3>
      <p>
        With no central clock or coordinator, nodes still have to agree on one version of the ledger, even when messages are
        delayed or some nodes lie. This is the <strong>Byzantine Generals Problem</strong>, and a protocol that keeps working
        despite arbitrary faults is <em>Byzantine fault tolerant</em> (BFT). A consensus mechanism pairs a{" "}
        <strong>Sybil-resistance rule</strong> (so an attacker cannot win by creating millions of fake identities) with a way to
        pick or vote for the next block.
      </p>
      <ul className="list-disc pl-5 space-y-2">
        <li>
          <strong>Proof of Work (PoW).</strong> Miners search for a nonce so that the header hash is at or below the difficulty
          target. Guessing is expensive, but verifying takes a single hash. The network retunes difficulty on a fixed schedule
          (every 2,016 blocks in Bitcoin) to hold the block time steady.
        </li>
        <li>
          <strong>Proof of Stake (PoS).</strong> Validators lock up cryptocurrency as collateral. The protocol picks proposers
          pseudo-randomly, weighted by stake, and a committee attests to each block. A validator who signs two conflicting blocks
          at the same height (<em>equivocation</em>) is <strong>slashed</strong>: part of the stake is destroyed.
        </li>
        <li>
          <strong>Delegated Proof of Stake (DPoS).</strong> Token holders vote for a small, fixed set of block producers (often
          21 to 101) who take turns in round-robin order. It is fast, and voters can replace a misbehaving delegate quickly.
        </li>
        <li>
          <strong>Practical Byzantine Fault Tolerance (PBFT).</strong> Built for permissioned networks with a known, modest set of
          validators. It tolerates up to <em>f</em> faulty nodes as long as N ≥ 3f + 1. A round has three phases: Pre-Prepare
          (the primary proposes), Prepare (replicas validate and broadcast agreement) and Commit (after 2f + 1 matching
          messages, replicas commit). Finality is immediate, but messages grow as O(N²), so PBFT suits consortia and not
          thousands of nodes.
        </li>
      </ul>
      <DataTable
        head={["", "Sybil resistance", "Finality", "Speed and energy", "Fault tolerance"]}
        rows={[
          ["PoW", "Computing power", "Probabilistic: improves with depth", "Low throughput, high energy", "Under 50% of hash rate"],
          ["PoS", "Locked capital", "Economic / cryptographic", "Moderate to high, very low energy", "Under 33% of staked value"],
          ["DPoS", "Staked voting", "Deterministic after a supermajority round", "High, very low energy", "Under 33% of active delegates"],
          ["PBFT", "Permissioned identity list", "Immediate, deterministic", "High for small N, low energy", "f = (N − 1) / 3 faulty nodes"],
        ]}
      />

      <H3>From transaction to chain</H3>
      <p>Every transaction passes through four stages before it becomes a lasting part of the ledger.</p>
      <ol className="space-y-2.5">
        {[
          ["Aggregation", "Nodes check a new transaction’s syntax and signature, then hold it in the mempool. A block producer picks pending transactions (usually the best fee per byte first), adds the reward transaction and computes the Merkle root."],
          ["Mining or proposing", "The producer fills in the header. In PoW the miner varies the nonce until the hash meets the target. In PoS the scheduled validator signs the header."],
          ["Validation", "Every receiving full node independently checks the header format and timestamp, the consensus proof, that the previous-hash link points to a known block, that the recomputed Merkle root matches the header, and that every transaction has valid signatures and no double-spend."],
          ["Chain selection", "If two valid blocks appear at nearly the same moment, the network has a temporary fork. Nodes follow the fork-choice rule. In PoW that is the heaviest chain: the branch with the most cumulative work. The abandoned block’s unique transactions return to the mempool."],
        ].map(([title, body], i) => (
          <li key={title} className="flex gap-3 rounded-xl border border-border bg-slate-50 dark:bg-ink-950/40 p-3.5">
            <span className="shrink-0 w-6 h-6 rounded-full bg-teal-500/15 text-teal-800 dark:text-mint text-xs font-bold font-mono flex items-center justify-center">
              {i + 1}
            </span>
            <p className="text-sm">
              <strong className="text-foreground">{title}.</strong> {body}
            </p>
          </li>
        ))}
      </ol>
      <p>
        Proof-of-Stake networks usually combine <strong>LMD-GHOST</strong> (follow the branch with the most recent validator
        support) with <strong>Casper FFG</strong> finality checkpoints, which cannot be reverted without slashing at least
        one-third of all staked validators.
      </p>

      <H3>Trade-offs and governance</H3>
      <p>
        The <strong>Blockchain Trilemma</strong> says a chain can strongly optimize at most two of decentralization, security and
        scalability without paying for it elsewhere. Bigger or faster blocks raise throughput but demand more bandwidth and
        hardware, which pushes smaller operators out and weakens decentralization.
      </p>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Off-chain vs on-chain governance:</strong> off-chain relies on proposals (BIPs, EIPs) and on operators choosing which software to run; on-chain puts voting in smart contracts, which risks control by large token holders.</li>
        <li><strong>Soft vs hard forks:</strong> a soft fork tightens the rules in a backward-compatible way, so old nodes still accept new blocks. A hard fork loosens or changes them incompatibly, and if the community disagrees the chain splits in two.</li>
        <li><strong>Storage and privacy:</strong> every full node keeps the history, so state grows without limit, and public data sits awkwardly with privacy laws such as the GDPR right to erasure.</li>
      </ul>
    </div>
  );
}

function Example() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-foreground/80 leading-relaxed">
        This short Python program builds a two-block chain with real SHA-256 hashing, a Merkle root and a toy proof-of-work
        search, then tampers with it. You need only Python 3 and no extra libraries. The target here is “the hash starts with four
        zeros”, a simplified stand-in for “hash ≤ target”.
      </p>
      <CodeBlock language="python" filename="mini_chain.py" code={CHAIN_CODE} />
      <p className="text-sm text-foreground/80 leading-relaxed">Run it and read the three results:</p>
      <ol className="list-decimal pl-5 space-y-1.5 text-sm text-foreground/80 leading-relaxed">
        <li>
          <code>(True, &apos;chain is valid&apos;)</code>: every Merkle root, header hash and previous-hash link checks out.
        </li>
        <li>
          After changing one transaction in block 0, validation fails at once because the Merkle root no longer matches the
          transactions.
        </li>
        <li>
          The attacker repairs block 0 by recomputing its root and re-mining it. Block 0 is now internally consistent, but its
          hash is different, so the failure moves to <strong>block 1’s previous-hash link</strong>. To hide the edit, the attacker
          would have to re-mine every later block faster than the honest network adds new ones. That cost is what makes history
          tamper-evident.
        </li>
      </ol>
      <Callout type="tip" title="PBFT quorum math">
        A consortium wants to tolerate f = 4 faulty or offline validators. PBFT needs N ≥ 3f + 1, so N ≥ 3 × 4 + 1 = 13
        validators. Check it the other way round: with N = 13, f = (13 − 1) / 3 = 4.
      </Callout>
      <Callout type="note" title="Which branch wins?">
        Branch A adds two blocks of difficulty 80 each, and branch B adds one block of difficulty 200, starting from the same
        tie. Cumulative work is 160 for A and 200 for B, so honest nodes follow <strong>branch B</strong> even though A has more
        blocks.
      </Callout>
    </div>
  );
}

function Mistakes() {
  return (
    <>
      <Callout type="mistake" title="Mistake: “the longest chain” means “the most blocks”">
        The fork-choice rule in Proof of Work is the chain with the most <em>cumulative work</em>. One block of difficulty 200
        outweighs two blocks of difficulty 80. Counting blocks only gives the same answer when every block has equal difficulty.
      </Callout>
      <Callout type="mistake" title="Mistake: treating block height as a unique ID">
        Two miners can find valid blocks at the same height at nearly the same time. Until the fork resolves, height does not
        identify a single block. Use the block hash.
      </Callout>
      <Callout type="warning" title="The block hash is not a field inside the block">
        The hash is computed by hashing the header. If you design a data structure that stores the hash and then includes it in
        the thing being hashed, you have a circular definition.
      </Callout>
      <Callout type="warning" title="Immutable does not mean impossible to change">
        Blockchains are <em>tamper-evident</em>: changes are detectable and expensive, not physically impossible. A well-funded
        majority can still rewrite recent blocks, which is why exchanges wait for more confirmations on large deposits.
      </Callout>
    </>
  );
}

const PRACTICE: PracticeData = {
  task:
    "Open mini_chain.py from the worked example and add two functions: merkle_proof(tx_list, index), which returns the sibling hashes needed to prove one transaction is in a block, and verify_proof(tx, proof, root), which rebuilds the Merkle root from that proof. Test them on four transactions: the proof for the second transaction should hold exactly two hashes and verify against the root, and an edited transaction should fail. Then explain in one sentence why a light client needs only about log2(N) hashes.",
  filename: "Solution Steps",
  language: "python",
  code: `# Add to mini_chain.py (uses sha256() and merkle_root() from the worked example)

def merkle_proof(tx_list, index):
    level = [sha256(tx) for tx in tx_list]
    proof = []
    while len(level) > 1:
        if len(level) % 2 == 1:
            level.append(level[-1])
        sibling = index ^ 1                       # the other node in this pair
        proof.append((level[sibling], index % 2)) # 1 means our node is the right child
        level = [sha256(level[i] + level[i + 1]) for i in range(0, len(level), 2)]
        index //= 2
    return proof

def verify_proof(tx, proof, root):
    h = sha256(tx)
    for sibling, is_right in proof:
        h = sha256(sibling + h) if is_right else sha256(h + sibling)
    return h == root

txs = ["tx A", "tx B", "tx C", "tx D"]
root = merkle_root(txs)
proof = merkle_proof(txs, 1)                      # proof for "tx B": H(A) then H(CD)
print(len(proof), verify_proof("tx B", proof, root))        # 2 True
print(verify_proof("tx B (edited)", proof, root))           # False

# Why log2(N): each tree level adds one sibling hash, and N leaves make log2(N) levels.`,
};

export const fundamentals: LessonParts = {
  concept: Concept,
  example: Example,
  mistakes: Mistakes,
  practice: PRACTICE,
};
