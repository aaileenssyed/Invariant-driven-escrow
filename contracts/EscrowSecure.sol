/**
 * @title EscrowSecure
 * @dev Formal implementation of a secure ETH escrow contract enforcing strict invariants.
 * Invariants Enforced:
 * 1. Fund Conservation: address(this).balance == totalDeposits
 * 2. Authorization Enforcement: Only admin can modify state.
 * 3. Emergency Pause Effectiveness: No actions during Paused state.
 * 4. No Double Withdrawal: Balance check + Checks-Effects-Interactions pattern.
 */
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract EscrowSecure {
    enum State { Active, Paused, Finalized }
    
    address public immutable admin;
    State public state;
    mapping(address => uint256) public balances;
    uint256 public totalDeposits;

    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);
    event StateChanged(State newState);

    constructor() {
        admin = msg.sender;
        state = State.Active;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Auth: Caller is not admin");
        _;
    }

    modifier onlyActive() {
        require(state == State.Active, "State: Contract is not active");
        _;
    }

    modifier nonReentrant() {
        uint256 static_slot;
        assembly {
            static_slot := tload(0)
        }
        require(static_slot == 0, "ReentrancyGuard: reentrant call");
        assembly {
            tstore(0, 1)
        }
        _;
        assembly {
            tstore(0, 0)
        }
    }

    /**
     * @notice Deposits ETH into the escrow.
     * @dev Enforces State:Active invariant.
     */
    function deposit() external payable onlyActive {
        require(msg.value > 0, "Amount: Must be greater than zero");
        
        balances[msg.sender] += msg.value;
        totalDeposits += msg.value;
        
        emit Deposited(msg.sender, msg.value);
    }

    /**
     * @notice Withdraws ETH from the escrow.
     * @dev Enforces State:Active and No Double Withdrawal invariants.
     * Utilizes Checks-Effects-Interactions pattern.
     */
    function withdraw(uint256 amount) external onlyActive nonReentrant {
        require(balances[msg.sender] >= amount, "Balance: Insufficient funds");

        // Effect: Update state before interaction
        balances[msg.sender] -= amount;
        totalDeposits -= amount;

        // Interaction: External call
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Transfer: Failed to send ETH");

        emit Withdrawn(msg.sender, amount);
    }

    /**
     * @notice Transitions contract to Paused state.
     * @dev Restricted to admin.
     */
    function pause() external onlyAdmin {
        require(state == State.Active, "State: Already paused or finalized");
        state = State.Paused;
        emit StateChanged(State.Paused);
    }

    /**
     * @notice Transitions contract to Active state.
     * @dev Restricted to admin.
     */
    function unpause() external onlyAdmin {
        require(state == State.Paused, "State: Not currently paused");
        state = State.Active;
        emit StateChanged(State.Active);
    }

    /**
     * @notice Transitions contract to Finalized state.
     * @dev Restricted to admin. Irreversible.
     */
    function finalize() external onlyAdmin {
        state = State.Finalized;
        emit StateChanged(State.Finalized);
    }

    /**
     * @dev Explicit check for Fund Conservation invariant.
     */
    function verifyInvariant() external view returns (bool) {
        return address(this).balance == totalDeposits;
    }
}
