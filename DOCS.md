# Security Analysis & Invariant Documentation

## 1. Threat Model

### Assets
*   **User Funds (ETH):** Primary target for theft via double withdrawal or unauthorized access.
*   **Contract State:** Target for disruption (e.g., unauthorized pausing/finalization).

### Adversaries
*   **Malicious Users:** Attempting to withdraw more than their share.
*   **Compromised Admin:** Attempting to freeze funds or finalize prematurely.
*   **External Attackers:** Exploiting logic flaws like reentrancy.

## 2. Security Invariants (Formal Specification)

| ID | Invariant Name | Formal Definition | Implementation (Secure) |
|----|----------------|-------------------|-------------------------|
| I1 | Fund Conservation | $\sum \text{balances}[u] = \text{address(this).balance}$ | `totalDeposits` tracking + `verifyInvariant()` |
| I2 | Authorization | $\forall a \in \text{PrivilegedActions}, \text{caller} = \text{admin}$ | `onlyAdmin` modifier |
| I3 | Pause Effectiveness | $\text{state} = \text{Paused} \implies \text{Deposits} = \emptyset \land \text{Withdrawals} = \emptyset$ | `onlyActive` modifier on core functions |
| I4 | No Double Withdrawal | $\text{withdrawal}(u, n) \implies \text{balance}_{pre}(u) \geq n \land \text{balance}_{post}(u) = \text{balance}_{pre}(u) - n$ | CEI Pattern + `nonReentrant` |

## 3. Exploit Write-up (Vulnerable Version)

### Vulnerability: Reentrancy & Missing State Checks
The `EscrowVulnerable` contract fails to check the `state` in `deposit` and `withdraw`. Furthermore, the `withdraw` function sends ETH *before* updating the user's balance.

### Attack Vector
1.  Attacker deploys a contract with a `receive()` function that calls `withdraw()` again.
2.  Attacker calls `deposit()` with 1 ETH.
3.  Attacker calls `withdraw(1 ETH)`.
4.  `EscrowVulnerable` sends 1 ETH to Attacker.
5.  Attacker's `receive()` triggers, calling `withdraw(1 ETH)` again.
6.  Since the balance hasn't been decremented yet, the check `balances[msg.sender] >= amount` still passes.
7.  The cycle repeats until the contract is drained.

## 4. Mitigation (Secure Version)
1.  **CEI Pattern:** `EscrowSecure` updates `balances[msg.sender]` *before* the external call.
2.  **Reentrancy Guard:** Uses `tstore`/`tload` (transient storage) for an efficient guard.
3.  **State Modifiers:** All state-changing functions are guarded by `onlyActive` or `onlyAdmin`.

## 5. Slither Analysis (Simulated)
*   **EscrowVulnerable:**
    *   `Reentrancy in EscrowVulnerable.withdraw(uint256)` (High)
    *   `Missing state check in EscrowVulnerable.deposit()` (Medium)
*   **EscrowSecure:**
    *   `No vulnerabilities found.` (Clean)

## AI Usage Disclosure
This system was generated using Google AI Studio. Security logic was defined by human-provided PRD/TRD.
