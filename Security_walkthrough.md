# Security Walkthrough: Invariant-Driven Escrow

This project is an academic demonstration of **Smart Contract Invariants** and how subtle coding errors lead to catastrophic vulnerabilities like Reentrancy and State Machine bypasses.

## 1. The Core Concept: Invariants
An **Invariant** is a rule that must never be broken. In this Escrow system, we have four critical invariants:

| ID | Invariant Name | Description |
|:---|:---|:---|
| **I1** | **Solvency** | The sum of all user balances must always be less than or equal to the total ETH held by the contract. |
| **I2** | **Access Control** | Only the designated `Admin` address can trigger the `Emergency Pause`. |
| **I3** | **State Integrity** | Withdrawals must **ONLY** be possible when the contract is in the `Active` state. |
| **I4** | **Atomicity** | A user's internal balance must be deducted **BEFORE** the ETH is sent to their wallet. |

---

## 2. The "Vulnerable" Contract (The Proof of Failure)
The `EscrowVulnerable.sol` contract "looks" correct at first glance—it has a pause function and a withdraw function. However, it violates **I3** and **I4**:

### The Flaw in I3 (State Bypass)
The `withdraw` function in the vulnerable contract **does not check** if the contract is paused. 
*   **The Result:** An admin can click "Emergency Pause" to stop a hack, but the hacker can still call `withdraw` and drain the funds. The pause button is "Security Theater."

### The Flaw in I4 (Reentrancy)
It uses the following logic:
1. Send ETH to user.
2. Update balance to 0.
*   **The Result:** A malicious contract can "re-enter" the function while the ETH is being sent, but *before* the balance is set to 0. This allows them to withdraw their balance 100 times in a single transaction.

---

## 3. The "Secure" Contract (The Proof of Defense)
The `EscrowSecure.sol` contract enforces the invariants strictly using two industry-standard patterns:

### Enforcement of I3 (State Check)
Every sensitive function is wrapped in a `require(state == State.Active)` check. 
*   **The Result:** If the admin pauses the contract, the EVM (Ethereum Virtual Machine) will physically reject any withdrawal attempt.

### Enforcement of I4 (CEI Pattern)
It follows the **Checks-Effects-Interactions** pattern:
1. **Check:** Does the user have enough balance?
2. **Effect:** Deduct the balance internally first.
3. **Interaction:** Send the ETH.
*   **The Result:** Even if a hacker tries to re-enter, their balance is already 0 when the second call arrives. The attack fails.

---

## 4. How to Use the App to "Prove" This
Follow this walkthrough in the UI to see the difference:

1.  **Connect to Vulnerable**: Paste the Vulnerable address and Deposit 1 ETH.
2.  **Trigger the "Security Theater"**: As the Admin, click **Emergency Pause**. The state changes to "Paused".
3.  **The Exploit**: Try to **Withdraw** 1 ETH. 
    *   *Observation:* The transaction succeeds. You just proved that the "Emergency Pause" invariant is broken.
4.  **Connect to Secure**: Paste the Secure address and Deposit 1 ETH.
5.  **Trigger Real Security**: Click **Emergency Pause**.
6.  **The Defense**: Try to **Withdraw** 1 ETH.
    *   *Observation:* MetaMask will show an error: "State: Contract is not active". The transaction fails. You just proved that the invariant is strictly enforced.

---

## Summary
This project proves that **Security is not a feature you add; it is a property of how you structure your logic.** By defining invariants first and writing code to protect them, we create "Secure by Design" systems.
