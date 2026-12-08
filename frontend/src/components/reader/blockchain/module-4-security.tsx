import * as React from "react";
import { Callout } from "@/components/reader/callout";
import { CodeBlock } from "@/components/reader/code-block";
import { DataTable, Figure } from "./parts";
import { H3, RowsFigure } from "./shared-figures";
import type { LessonParts, PracticeData } from "./types";

const EXAMPLE_CODE = `from collections import defaultdict

def cluster_addresses(transactions):
    parent = {}

    def find(a):
        parent.setdefault(a, a)
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    def union(a, b):
        parent[find(a)] = find(b)

    for tx in transactions:
        first = tx["inputs"][0]
        find(first)
        for other in tx["inputs"][1:]:
            union(first, other)       # inputs spent together: assume the same owner

    groups = defaultdict(set)
    for addr in list(parent):
        groups[find(addr)].add(addr)
    return list(groups.values())

txs = [
    {"inputs": ["A1", "A2"]},         # A1 and A2 are spent together
    {"inputs": ["A2", "A3"]},         # A3 joins through A2
    {"inputs": ["B1"]},               # unrelated address
]
clusters = cluster_addresses(txs)
print(sorted(sorted(c) for c in clusters))    # [['A1', 'A2', 'A3'], ['B1']]

kyc = {"A1": "Student X (withdrew from a KYC exchange)"}
for c in clusters:
    label = next((kyc[a] for a in c if a in kyc), "unknown")
    print(sorted(c), "->", label)`;

function Concept() {
  return (
    <div className="space-y-4 text-foreground/80 leading-relaxed">
      <H3>Why blockchain security is different</H3>
      <p>
        In ordinary software an administrator can roll back a database or freeze an account. On a blockchain, finalized state is
        copied across independent nodes and practically irreversible, so security has to be designed into every layer in advance.
      </p>
      <Figure caption="Figure 4.1: Defense in depth. Independent controls at every layer, so one failure does not lose everything.">
        <RowsFigure
          id="bc4-depth"
          title="Four layers of defense for digital assets"
          rows={[
            ["Governance & policy", "m-of-n multisig, timelocks, role separation, incident playbooks"],
            ["Smart contract & logic", "Audits, invariant checks, fail-safe pauses, minimal external calls"],
            ["Key custody & signing", "Hardware secure elements, air-gapped signing, steel seed backups"],
            ["Network & consensus", "Peer diversity, encrypted transport, Sybil resistance, finality rules"],
          ]}
        />
      </Figure>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Defense in depth:</strong> layer independent controls (for example a hardware wallet, a passphrase and a 2-of-3 multisig).</li>
        <li><strong>Least privilege:</strong> give each user, service and contract role only the permissions it needs. Avoid an all-powerful admin key.</li>
        <li><strong>Separation of duties:</strong> no single person or key can propose, approve and execute a high-impact change.</li>
        <li><strong>Fail-safe defaults:</strong> deny by default, validate preconditions first, update state before external calls, revert on anything unexpected.</li>
        <li><strong>Small attack surface:</strong> every library, bridge, oracle and admin hook adds failure modes, so keep on-chain code minimal.</li>
        <li><strong>Zero trust, verify:</strong> nodes check signatures and Merkle roots themselves; users check addresses on a hardware screen.</li>
      </ul>

      <H3>Risks that come with the design</H3>
      <DataTable
        head={["Risk", "Cause", "Main mitigation"]}
        rows={[
          ["Irreversibility", "No chargeback or rollback authority", "Test transactions, address allowlists, screen checks, timelocks"],
          ["Contract bugs", "Immutable code with edge cases or reentrancy", "Checks-Effects-Interactions, audits, formal verification, bug bounties"],
          ["Oracle manipulation", "Contracts trust off-chain data feeds", "Decentralized oracles, time-weighted average prices, circuit breakers"],
          ["MEV and ordering", "Pending transactions are visible in the mempool", "Private order flow, slippage limits (front-running and sandwich attacks)"],
          ["Client monoculture", "Most validators run one software client", "Several independent client implementations"],
        ]}
      />
      <p>
        <strong>The oracle problem:</strong> a blockchain can only verify data already on it, so any contract that needs prices,
        weather or delivery status must trust an oracle. A <strong>sandwich attack</strong> places a trade just before and just after a
        victim’s swap to profit from the price slippage.
      </p>

      <H3>Privacy: pseudonymous, not anonymous</H3>
      <p>
        Addresses are not names, but every amount, time and address-to-address link is public forever. Analysts combine several clues:
      </p>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Common-input ownership:</strong> inputs spent together in one transaction are assumed to belong to one wallet (unless CoinJoin was used).</li>
        <li><strong>Change detection:</strong> a round payment amount plus an odd remainder, or matching script types, reveals which output is the change.</li>
        <li><strong>Address reuse and dusting:</strong> reused addresses link payments; tiny “dust” payments link addresses if the victim later spends them with other coins.</li>
        <li><strong>Network metadata:</strong> a node that sees a transaction first can record the sender’s IP address (Tor and Dandelion++ reduce this).</li>
        <li><strong>Off-chain links:</strong> one touch of a KYC exchange, shop checkout or public handle can identify a whole cluster.</li>
      </ul>
      <p>Defenses include a fresh address per invoice, coin control, Tor, CoinJoin/PayJoin, and zero-knowledge proofs, ring signatures or stealth addresses.</p>

      <H3>Attacks: on the chain and around it</H3>
      <DataTable
        head={["Attack", "What it does", "Defense"]}
        rows={[
          ["51% attack", "Majority hash power or stake rewrites recent blocks to double-spend or censor. It still cannot forge signatures or create coins outside the rules.", "Wait for more confirmations; PoS finality checkpoints"],
          ["Sybil", "Many fake identities gain influence", "Tie weight to scarce resources (work or stake)"],
          ["Eclipse", "Isolates one node by taking all its peer connections", "Diverse peers, anchor connections"],
          ["Replay", "A signed transaction is rebroadcast on a forked sibling chain", "A chain ID inside the signed data (EIP-155)"],
          ["Phishing and malicious signatures", "Fake sites steal seed phrases or get unlimited token approvals", "Verify URLs; read what you sign"],
          ["Address poisoning, clipboard malware", "Look-alike addresses or swapped copied addresses", "Verify the full address on a hardware screen"],
          ["SIM swap", "Hijacks the phone number to intercept SMS codes", "FIDO2 keys or authenticator apps, not SMS"],
          ["Supply chain", "Malicious update in a library or wallet", "Verify checksums and signatures; pin versions"],
        ]}
      />

      <H3>What a blockchain cannot do</H3>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Bulk data:</strong> every full node stores on-chain data forever, so large files go off-chain with only a hash on-chain.</li>
        <li><strong>Garbage in, garbage out:</strong> signatures prove who recorded a statement and when, not that it is true. A counterfeit batch logged on a ledger stays counterfeit.</li>
        <li><strong>Speed and confidentiality:</strong> global consensus is slower than a database, and replicated execution gives no native privacy or easy erasure.</li>
        <li><strong>Disputes:</strong> legal rulings and catastrophic bugs need off-chain governance.</li>
      </ul>

      <H3>Custody and multisignature</H3>
      <p>
        <strong>Backups.</strong> Paper survives remote malware but not fire or water. Stamped steel or titanium plates survive fires over
        1,000 °C and flooding. Tamper-evident bags help detect snooping. <strong>Hardware wallets</strong> keep keys inside a secure chip: the
        computer builds an unsigned transaction (a PSBT), you check the address and amount on the device screen, and it returns only the
        signature. An optional BIP-39 <strong>passphrase</strong> (the “25th word”) derives a completely different wallet, so a stolen seed
        backup alone is useless.
      </p>
      <p>
        <strong>Balance theft against loss.</strong> Hiding a seed very well lowers theft risk but raises the risk of permanent loss if you forget
        or become unavailable. Spread holdings across tiers: a small hot wallet for daily use, a hardware wallet with PIN and passphrase for
        medium amounts, and a geographically spread multisig with metal backups for the bulk.
      </p>
      <p>
        A <strong>multisignature (m-of-n)</strong> policy needs m valid signatures from n keys. Unlike splitting a seed into pieces, which rebuilds
        one secret at recovery time, each multisig key stays on its own device.
      </p>
      <DataTable
        head={["Policy", "Compromised keys that cannot spend", "Lost keys that still allow spending"]}
        rows={[
          ["1-of-1", "0", "0"],
          ["2-of-3", "1", "1"],
          ["3-of-5", "2", "2"],
          ["3-of-3", "2", "0"],
        ]}
      />
      <p>
        Every signer must back up their own seed <em>and</em> the shared wallet descriptor (all n extended public keys). Good governance adds
        timelocks, spending limits and key-rotation drills for when a signer leaves.
      </p>
    </div>
  );
}

function Example() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-foreground/80 leading-relaxed">
        Here is the common-input-ownership heuristic as code. It groups addresses that were spent together (a small union-find), then
        attaches a real-world label from one KYC event to the whole group. No encryption is broken.
      </p>
      <CodeBlock language="python" filename="cluster_demo.py" code={EXAMPLE_CODE} />
      <p className="text-sm text-foreground/80 leading-relaxed">
        The first print shows two clusters. A3 never appeared with A1 directly, yet it is linked through A2. The loop then labels the whole
        A-cluster with the identity learned from A1, which is how one exchange withdrawal can expose a long payment history.
      </p>
      <Callout type="tip" title="Tracing the exercise">
        A student withdraws from a KYC exchange to Addr_1, pays a bookstore 0.0200 BTC from Addr_1 and receives 0.0798 BTC change at Addr_2,
        then tips a creator from Addr_2. The analyst links Addr_1 to the withdrawal, spots Addr_2 as the odd, non-round change output, and
        follows the tip from Addr_2 back to the student.
      </Callout>
    </div>
  );
}

function Mistakes() {
  return (
    <>
      <Callout type="mistake" title="Mistake: “public blockchains are anonymous”">
        They are pseudonymous. Clustering, change detection and one KYC touchpoint can identify users. Treat every address as linkable.
      </Callout>
      <Callout type="mistake" title="Mistake: a 3-of-3 multisig for “maximum safety”">
        With m = n, losing one key locks the funds forever, and the policy has zero loss tolerance. 2-of-3 across independent devices usually balances theft and loss.
      </Callout>
      <Callout type="warning" title="Never photograph or cloud-store a seed phrase">
        A photo in a gallery or cloud notes turns an offline secret into an online one. Real support teams never ask for your recovery words.
      </Callout>
      <Callout type="warning" title="Unlimited token approvals">
        Many apps request an unlimited spending allowance for convenience. Approve only what is needed and revoke old approvals regularly.
      </Callout>
      <Callout type="note" title="Another fragile setup">
        A single paper seed in a drawer plus a passphrase only in your head is exposed to fire or flood and to loss through incapacity or forgetting, even though it resists remote theft.
      </Callout>
    </>
  );
}

const PRACTICE: PracticeData = {
  task:
    "A company treasury wants a multisig policy where (1) one compromised or rogue key cannot move funds and (2) one signer being unavailable does not stop payments. Write tolerance(m, n) returning how many keys can be compromised safely (m - 1) and how many can be lost (n - m). Then write pick_policy(options, need_leak, need_loss) and use it on 1-of-1, 2-of-3, 3-of-3 and 3-of-5. Name the simplest policy that qualifies and say what extra control (such as a timelock) you would add.",
  filename: "Solution Steps",
  language: "python",
  code: `def tolerance(m, n):
    return {"compromised_ok": m - 1, "lost_ok": n - m}

for m, n in [(1, 1), (2, 3), (3, 3), (3, 5)]:
    print(f"{m}-of-{n}:", tolerance(m, n))
# 1-of-1 -> 0 / 0, 2-of-3 -> 1 / 1, 3-of-3 -> 2 / 0, 3-of-5 -> 2 / 2

def pick_policy(options, need_leak, need_loss):
    return [(m, n) for m, n in options if m - 1 >= need_leak and n - m >= need_loss]

print(pick_policy([(1, 1), (2, 3), (3, 3), (3, 5)], need_leak=1, need_loss=1))
# [(2, 3), (3, 5)]  -> 2-of-3 is the simplest. Spread its keys across different hardware vendors
# and locations, and add a timelock so other signers can notice an unauthorized proposal.`,
};

export const security: LessonParts = { concept: Concept, example: Example, mistakes: Mistakes, practice: PRACTICE };
