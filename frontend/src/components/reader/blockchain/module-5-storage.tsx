import * as React from "react";
import { Callout } from "@/components/reader/callout";
import { CodeBlock } from "@/components/reader/code-block";
import { DataTable, Figure } from "./parts";
import { FlowFigure, H3, RowsFigure } from "./shared-figures";
import type { LessonParts, PracticeData } from "./types";

const EXAMPLE_CODE = `import hashlib

def cid(data):
    return "cid-" + hashlib.sha256(data).hexdigest()[:16]   # content address (simplified)

offchain = {}   # stands in for IPFS or an object store: CID -> file bytes
onchain = {}    # stands in for contract state: credential id -> small record

def publish(credential_id, file_bytes):
    c = cid(file_bytes)
    offchain[c] = file_bytes                          # the heavy file stays off-chain
    record = onchain.setdefault(credential_id, {"current": None, "history": []})
    if record["current"]:
        record["history"].append(record["current"])   # keep the audit trail
    record["current"] = c                             # only the small commitment goes on-chain
    return c

def fetch_and_verify(credential_id):
    c = onchain[credential_id]["current"]
    data = offchain[c]
    return cid(data) == c                             # re-hash: does the file match its address?

first = publish("student-42", b"Diploma for Jon A. Smith")
print(fetch_and_verify("student-42"))                 # True

second = publish("student-42", b"Diploma for John A. Smith")   # typo fixed
print(first != second)                                # True: any edit gives a new CID
print(onchain["student-42"]["history"] == [first])    # True: old CID kept for audit

offchain[second] = b"silently replaced file"          # someone swaps the stored file
print(fetch_and_verify("student-42"))                 # False: tampering is detected`;

function Concept() {
  return (
    <div className="space-y-4 text-foreground/80 leading-relaxed">
      <H3>Should this even be a blockchain?</H3>
      <p>
        A blockchain copies state to many nodes and orders updates through consensus, which adds delay, duplicate storage and complexity.
        Good design starts by asking whether that cost buys anything. Four stages narrow the choices before anyone writes a contract:
      </p>
      <Figure caption="Figure 5.1: Four-stage workflow for deciding whether a blockchain fits and how to design it.">
        <FlowFigure
          id="bc5-method"
          title="Four-stage design methodology for blockchain applications"
          steps={[
            { t: "Problem", s: ["Who writes?", "Who trusts whom?"] },
            { t: "Topology", s: ["Public or", "consortium; identity"] },
            { t: "Data split", s: ["On-chain proofs,", "off-chain payloads"] },
            { t: "Oracles", s: ["Inputs, keys,", "audits, upgrades"] },
          ]}
        />
      </Figure>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          <strong>Stage 1, problem fit:</strong> do several independent parties need to read and write shared state, without one trusted
          administrator, and do their transactions depend on shared rules (atomic swaps, escrow)? If one organization controls all writers and
          readers, a normal database with audit logs is faster, cheaper and simpler.
        </li>
        <li>
          <strong>Stage 2, topology and identity:</strong> choose public permissionless chains for open participation and censorship resistance,
          or a consortium chain for known legal entities that need accountability, identity (PKI/MSP) and predictable fast finality.
        </li>
        <li>
          <strong>Stage 3, data partitioning:</strong> sort every attribute into consensus-critical state (balances, status, permissions),
          integrity commitments (hashes or Merkle roots), and bulk or sensitive payloads (files, media, sensor streams, personal data). Only the
          first two belong on-chain.
        </li>
        <li>
          <strong>Stage 4, interfaces and governance:</strong> how outside data enters (authenticated gateways, signed APIs, oracle networks),
          how keys are held and rotated, how off-chain files stay available for years, and how contracts are upgraded when rules change.
        </li>
      </ul>

      <H3>On-chain or off-chain?</H3>
      <DataTable
        head={["Factor", "On-chain", "Off-chain"]}
        rows={[
          ["Cost", "Very high: thousands of nodes store it forever", "Cheap commodity storage for gigabytes"],
          ["Speed", "Limited by block size, gas and consensus delay", "Millisecond reads and writes at scale"],
          ["Privacy", "Visible to all participants; encrypted data can still be exposed later", "Role-based access, encryption at rest, private sharing"],
          ["Erasure (GDPR)", "Append-only: conflicts with the right to be forgotten", "Personal data can be deleted or crypto-shredded"],
          ["Queries", "Key-value lookups and event filters", "SQL joins, indexes, geospatial and full-text search"],
          ["Integrity", "Highest tamper-evidence and availability while the network runs", "Link rot or silent edits unless paired with content addressing"],
        ]}
      />
      <p><strong>Rule of thumb:</strong> state transitions, ownership rules and cryptographic digests go on-chain; large files, personal data and high-frequency raw events stay off-chain.</p>

      <H3>IPFS, BigchainDB and hybrid models</H3>
      <p>
        <strong>IPFS</strong> is a peer-to-peer protocol that uses <em>content addressing</em>. A web URL names a server location, so a moved or
        edited file breaks or lies. IPFS splits a file into chunks (typically 256 KB), hashes them, and arranges them as a <strong>Merkle DAG</strong>.
        The root hash becomes the file’s <strong>Content Identifier (CID)</strong>. Consequences:
      </p>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Self-verifying:</strong> after downloading from any untrusted peer, you recompute the hash; a single changed bit gives a different CID.</li>
        <li><strong>Deduplication:</strong> identical files get identical CIDs, so they are stored once.</li>
        <li><strong>Pinning:</strong> nodes cache and later garbage-collect content. For long-term availability someone must <em>pin</em> the CID (a node, a pinning service, or an incentive layer such as Filecoin).</li>
      </ul>
      <p>
        <strong>BigchainDB</strong> goes the other way: it adds blockchain features to a distributed database. It combines a document database
        (such as MongoDB, for high write throughput, low latency and rich JSON queries) with Byzantine fault-tolerant consensus (Tendermint) and
        signed asset creation and transfer (Ed25519, with condition-based rules).
      </p>
      <p>Production systems often mix three tiers:</p>
      <Figure caption="Figure 5.2: Three-tier hybrid storage separates consensus state, content-addressed files and fast query indexes.">
        <RowsFigure
          id="bc5-tiers"
          title="Three tiers of hybrid blockchain storage"
          rows={[
            ["Tier 1 · On-chain ledger", "Asset ID and owner, CID or hash, access rules. Gives consensus finality and an audit trail."],
            ["Tier 2 · IPFS or object store", "Certificates, media, binaries, encrypted blobs. Content-addressed, so it must match the on-chain hash."],
            ["Tier 3 · Off-chain index database", "Event mirrors, mutable profiles and personal data, sensor streams. Fast SQL/JSON search and GDPR erasure."],
          ]}
        />
      </Figure>

      <H3>Eight application domains</H3>
      <DataTable
        head={["Domain", "On-chain", "Off-chain", "Main limit"]}
        rows={[
          ["Finance and payments", "Token balances, atomic delivery-versus-payment escrow, settlement finality", "Fiat rails, KYC/AML records", "Liquidity fragmentation, regulation"],
          ["Supply chain and logistics", "Custody handoffs, lot IDs, document hashes", "Raw IoT streams, customs PDFs, ERP data", "The ledger cannot tell if a scanned barcode is on a fake box"],
          ["Music royalties", "Split percentages, automatic payout contracts", "Audio files, play logs", "Legacy licensing systems and metering trust"],
          ["Advertising", "Settlement escrow, batched impression proofs", "Real-time bidding, click telemetry", "Auctions run in milliseconds, far faster than blocks; user profiles must stay private"],
          ["Land records", "Parcel owner, liens, transfer history", "Survey maps, notarized deeds, owner IDs", "Court overrides and lost-key recovery need legal workflows"],
          ["Digital publishing", "Edition tokens, secondary royalty rules", "Encrypted books or video on IPFS/CDN", "Provenance cannot stop analog screen capture"],
          ["Digital supply chain (software)", "Signed build hashes, SBOM digests, release attestations", "Binaries, container images, build logs", "Theft of the maintainers’ signing keys"],
          ["Medical records", "Consent grants, access audit logs, record hashes", "Encrypted health records and scans", "HIPAA/GDPR privacy and erasure rules"],
        ]}
      />
      <p>
        In the medical flow, the patient signs a time-limited consent grant on-chain, the hospital vault checks the on-chain rule and releases the
        encrypted record, and the specialist confirms the file matches the on-chain hash. No protected health data is ever on-chain.
      </p>
    </div>
  );
}

function Example() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-foreground/80 leading-relaxed">
        A small simulation of the hybrid pattern: files live in an “off-chain” store addressed by their hash, and a “contract” keeps only the
        current address and its history. It uses a diploma with a spelling mistake, so you can see what an edit does to a content address.
      </p>
      <CodeBlock language="python" filename="hybrid_storage.py" code={EXAMPLE_CODE} />
      <Callout type="tip" title="What the four prints show">
        Verification passes while the stored file matches its address. Fixing the typo creates a different CID, because any change to the bytes
        changes the hash. The contract records the new CID and keeps the old one in its history. If someone replaces the stored file, the
        re-hash no longer matches and the check fails.
      </Callout>
    </div>
  );
}

function Mistakes() {
  return (
    <>
      <Callout type="mistake" title="Mistake: putting encrypted medical records on a public chain">
        Encryption is only as durable as its keys. Data on-chain is copied everywhere forever, so a future key leak exposes it permanently, and it can never be erased.
        Keep protected data off-chain and put only hashes and consent records on-chain.
      </Callout>
      <Callout type="mistake" title="Mistake: expecting a CID to update when the file changes">
        A CID is derived from the content, so an edited file always gets a new CID. Contracts must record the new CID through an authorized state update and keep the old one in an event history.
      </Callout>
      <Callout type="warning" title="Anchoring does not prove the physical world">
        A hash on-chain proves what was recorded and when. It does not prove the pallet matches the paperwork. Tamper-evident seals and physical audits remain necessary.
      </Callout>
      <Callout type="warning" title="Unpinned means unavailable">
        IPFS content can be removed during garbage collection if no node pins it. Plan pinning (and who pays for it) before relying on a CID for years.
      </Callout>
      <Callout type="note" title="One trusted operator">
        Twelve library branches run by one city agency do not need a blockchain. A shared database serves them, and replication would only add cost and delay.
      </Callout>
    </>
  );
}

const PRACTICE: PracticeData = {
  task:
    "Choose Land Records. Write a Python dictionary PLACEMENT that puts each data item in tier 1 (on-chain), tier 2 (IPFS or object store) or tier 3 (private database), and a function check_plan(plan) that returns a list of mistakes: any file kept in tier 1, and any personal data kept in tier 1 or 2. Run it on your plan (it should return an empty list) and on a deliberately bad plan. Then say what stays on-chain and why.",
  filename: "Solution Steps",
  language: "python",
  code: `FILES = {"deed_pdf", "survey_map"}
PERSONAL = {"owner_contact_details", "owner_id_scan"}

PLACEMENT = {
    "parcel_owner": 1,          # consensus-critical ownership
    "lien_status": 1,
    "transfer_history": 1,
    "deed_pdf_hash": 1,         # small integrity commitment
    "deed_pdf": 2,              # heavy, immutable, content-addressed
    "survey_map": 2,
    "owner_contact_details": 3, # personal data: deletable, private
    "owner_id_scan": 3,
    "search_index": 3,          # fast queries by street or owner
}

def check_plan(plan):
    problems = []
    for item, tier in plan.items():
        if item in FILES and tier == 1:
            problems.append(f"{item}: files must not go on-chain")
        if item in PERSONAL and tier != 3:
            problems.append(f"{item}: personal data belongs in the private database")
    return problems

print(check_plan(PLACEMENT))                                              # []
print(check_plan({**PLACEMENT, "deed_pdf": 1, "owner_id_scan": 2}))       # two mistakes

# On-chain: owner, liens, transfer history and the deed hash, because they define who owns what
# and need a tamper-evident audit trail. Everything heavy or personal stays off-chain.`,
};

export const storage: LessonParts = { concept: Concept, example: Example, mistakes: Mistakes, practice: PRACTICE };
