import * as React from "react";
import { Callout } from "@/components/reader/callout";
import { CodeBlock } from "@/components/reader/code-block";
import { DataTable, Figure } from "./parts";
import { FlowFigure, H3 } from "./shared-figures";
import type { LessonParts, PracticeData } from "./types";

const EXAMPLE_CODE = `import hashlib

ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"

def base58_encode(data):
    zero = bytes(1)                               # a single 0x00 byte
    leading = len(data) - len(data.lstrip(zero))  # integers drop leading zeros, so count them
    num = int.from_bytes(data, "big")
    chars = []
    while num > 0:
        num, rem = divmod(num, 58)
        chars.append(ALPHABET[rem])
    return "1" * leading + "".join(reversed(chars))

def p2pkh_address(pubkey_hash, version=bytes(1)):
    assert len(pubkey_hash) == 20, "HASH160 is 20 bytes"
    payload = version + pubkey_hash
    checksum = hashlib.sha256(hashlib.sha256(payload).digest()).digest()[:4]
    return base58_encode(payload + checksum)

def compress_pubkey(x, y):
    prefix = bytes([2]) if y % 2 == 0 else bytes([3])   # 0x02 for even y, 0x03 for odd y
    return prefix + x.to_bytes(32, "big")

def fee_sats(inputs_btc, outputs_btc):
    return round((sum(inputs_btc) - sum(outputs_btc)) * 100_000_000)

h160 = bytes.fromhex("62e907b15cbf27d5425399ebf6f0fb50ebb88f18")
print(p2pkh_address(h160))                      # 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa
print(fee_sats([0.15, 0.25], [0.32, 0.0795]))   # 50000`;

function Concept() {
  return (
    <div className="space-y-4 text-foreground/80 leading-relaxed">
      <H3>Keys and addresses</H3>
      <p>
        Bitcoin ownership is cryptographic. A <strong>private key</strong> is a random 256-bit integer <em>k</em>. Multiplying the
        curve’s generator point <em>G</em> by it gives the <strong>public key</strong> <em>K = k × G</em> on the secp256k1 curve.
        An uncompressed key is 65 bytes (prefix <code>0x04</code> plus x and y). A compressed key is 33 bytes: just x, with the
        prefix <code>0x02</code> if y is even or <code>0x03</code> if y is odd.
      </p>
      <p>
        An <strong>address</strong> is not the public key. It is built from the public key’s hash, as in the figure below. The
        4-byte checksum catches typing mistakes, and Base58 leaves out the look-alike characters 0, O, I and l.
      </p>
      <Figure caption="Figure 2.1: Classical P2PKH address derivation, from a private key to a Base58Check string.">
        <FlowFigure
          id="bc2-addr"
          title="Five steps from a private key to a Bitcoin address"
          steps={[
            { t: "Private key", s: ["256-bit random", "integer k"] },
            { t: "Public key", s: ["K = k × G", "33 or 65 bytes"] },
            { t: "HASH160", s: ["RIPEMD160(", "SHA256(K))"] },
            { t: "Add checks", s: ["0x00 prefix +", "4-byte checksum"] },
            { t: "Address", s: ["Base58Check", "starts with 1"] },
          ]}
        />
      </Figure>

      <H3>Wallets</H3>
      <p>A wallet does not hold coins. It manages keys, tracks the unspent outputs they control, and builds and signs transactions.</p>
      <DataTable
        head={["Wallet type", "How keys are made", "Backup and recovery"]}
        rows={[
          ["Non-deterministic (random)", "Each key is generated independently", "Every new key needs a new backup. Losing a backup after creating change addresses loses funds."],
          ["Deterministic (JBOK)", "Keys derived in sequence from one seed", "One seed recovers everything, but sharing read-only access is awkward."],
          ["Hierarchical deterministic (HD)", "One seed gives a tree of keys (BIP-32, BIP-39 words, BIP-44 paths such as m/44'/0'/0'/0/i)", "One backup recovers everything. An extended public key (xpub) can make receiving addresses without any private key."],
        ]}
      />

      <H3>Transactions: the UTXO model</H3>
      <p>
        Bitcoin does not edit an account balance. A transaction <strong>consumes unspent transaction outputs (UTXOs)</strong> as
        inputs and creates new outputs. Inputs must add up to at least the outputs, and the difference goes to the miner:
        <em> fee = Σ inputs − Σ outputs</em>. There is no fee field. A transaction moves through four steps:
      </p>
      <ol className="list-decimal pl-5 space-y-1">
        <li><strong>Coin selection:</strong> the wallet picks UTXOs that cover the payment plus an estimated fee (in satoshis per virtual byte).</li>
        <li><strong>Signing:</strong> each input is signed with the matching private key (ECDSA or Schnorr).</li>
        <li><strong>Broadcast:</strong> peers check scripts, signatures and double-spends, then keep the transaction in their mempool.</li>
        <li><strong>Mining:</strong> a miner includes it in a block (1 confirmation); each later block adds one more.</li>
      </ol>
      <DataTable
        head={["Field", "Size", "Role"]}
        rows={[
          ["Version", "4 bytes", "Rule/feature version (for example 2 for BIP-68 relative locktime)"],
          ["Inputs", "variable", "Each points to a prior output (txid + vout index), supplies an unlocking script (scriptSig) and a sequence number"],
          ["Outputs", "variable", "Each has an amount in satoshis (1 BTC = 100,000,000) and a locking script (scriptPubKey)"],
          ["Locktime", "4 bytes", "Earliest block height or time at which the transaction may be mined"],
        ]}
      />
      <p>
        To spend an output, the spender’s unlocking script plus the <em>earlier</em> output’s locking script must evaluate to true on
        a stack machine. Script is deliberately <strong>not Turing-complete</strong>, so no script can loop forever.
      </p>

      <H3>Standard transaction types</H3>
      <DataTable
        head={["Type", "Prefix", "What it does"]}
        rows={[
          ["P2PKH", "1…", "Locks to a public key hash; spending needs a valid signature and the matching public key"],
          ["P2SH", "3…", "Locks to the hash of a redeem script (for example a multisig policy); the spender reveals the script when spending"],
          ["P2WPKH / P2WSH", "bc1q…", "SegWit v0 (BIP-141): signatures move to a separate witness, fixing third-party malleability and giving a fee discount"],
          ["P2TR", "bc1p…", "Taproot (BIP-341): Schnorr signatures plus MAST, so cooperative complex contracts look like simple spends"],
        ]}
      />

      <H3>The peer-to-peer network</H3>
      <p>
        Bitcoin nodes talk over TCP (default port 8333). A brand-new node (1) asks hardcoded <strong>DNS seeds</strong> for active
        node addresses, (2) opens connections and exchanges <code>version</code> / <code>verack</code> messages, and (3) swaps
        <code> getaddr</code> / <code>addr</code> messages to learn more peers across different networks and regions.
      </p>
      <p>
        Sending full blocks wastes bandwidth, because peers have usually seen most transactions already. Older relay announced a block
        with <code>inv</code> and fetched it with <code>getdata</code>. <strong>Compact Blocks (BIP-152)</strong> send a
        <code> cmpctblock</code> (header plus short transaction IDs), the receiver rebuilds the block from its mempool, and
        asks only for missing transactions with <code>getblocktxn</code>. That cuts relay time and reduces temporary forks.
      </p>
    </div>
  );
}

function Example() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-foreground/80 leading-relaxed">
        This program turns a 20-byte public key hash into a real Bitcoin address, shows how a compressed key prefix is chosen, and
        computes a fee. It starts from a known HASH160 so it needs only the Python standard library.
      </p>
      <CodeBlock language="python" filename="bitcoin_basics.py" code={EXAMPLE_CODE} />
      <p className="text-sm text-foreground/80 leading-relaxed">
        The first line prints the well-known first Bitcoin address, <code>1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa</code>. The second
        prints 50000: inputs of 0.40 BTC minus outputs of 0.3995 BTC leave 0.0005 BTC, which is 50,000 satoshis.
      </p>
      <Callout type="tip" title="Why count leading zero bytes?">
        Converting bytes to an integer drops leading zeros, but in a P2PKH address the first byte is the version <code>0x00</code>.
        Each leading zero byte must become a literal “1” in the output, which is why every legacy address starts with 1.
      </Callout>
    </div>
  );
}

function Mistakes() {
  return (
    <>
      <Callout type="mistake" title="Mistake: forgetting the change output">
        Because the fee is whatever is left over, spending a 1.0 BTC UTXO to pay 0.35 BTC without a change output gives about 0.65
        BTC to the miner. Always check that outputs plus a sensible fee equal the inputs.
      </Callout>
      <Callout type="mistake" title="Mistake: “the wallet stores my coins”">
        Coins are UTXOs on the network. A wallet holds the keys that can spend them, so losing the keys loses the coins, and a
        backed-up seed phrase restores them on any device.
      </Callout>
      <Callout type="warning" title="Random wallets and new change addresses">
        With a non-deterministic wallet, every new change address is a new key that old backups do not contain. Use an HD wallet
        so one seed covers all future keys.
      </Callout>
      <Callout type="note" title="Where does the locking script live?">
        The scriptPubKey belongs to the <em>previous</em> output being spent. The spender only supplies the unlocking script
        (signature and public key) in the new transaction’s input.
      </Callout>
    </>
  );
}

const PRACTICE: PracticeData = {
  task:
    "Extend bitcoin_basics.py with base58_decode(text) and is_valid_address(text). Decode the Base58 string back to 25 bytes (version, 20-byte hash, 4-byte checksum), recompute the double-SHA-256 checksum, and return True only when it matches. Test with the first Bitcoin address and with a copy that has one character changed. Then explain why a mistyped address is almost always rejected.",
  filename: "Solution Steps",
  language: "python",
  code: `# Add to bitcoin_basics.py (uses ALPHABET and hashlib from the worked example)

def base58_decode(text):
    num = 0
    for ch in text:
        num = num * 58 + ALPHABET.index(ch)       # raises ValueError on invalid characters
    body = num.to_bytes((num.bit_length() + 7) // 8, "big")
    leading = len(text) - len(text.lstrip("1"))   # each leading "1" is a 0x00 byte
    return bytes(leading) + body

def is_valid_address(text):
    try:
        raw = base58_decode(text)
    except ValueError:
        return False
    if len(raw) != 25:
        return False
    payload, checksum = raw[:-4], raw[-4:]
    return hashlib.sha256(hashlib.sha256(payload).digest()).digest()[:4] == checksum

print(is_valid_address("1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa"))   # True
print(is_valid_address("1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNb"))   # False (one character changed)

# Why: the checksum is the first 4 bytes of a hash of the payload, so changing any character
# changes the payload, and the new hash matches the old checksum only about 1 time in 4 billion.`,
};

export const bitcoin: LessonParts = { concept: Concept, example: Example, mistakes: Mistakes, practice: PRACTICE };
