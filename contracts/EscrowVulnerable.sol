/**
 * @title EscrowVulnerable
 * @dev Intentional implementation of a vulnerable ETH escrow contract.
 * Violates Invariants: Emergency Pause Effectiveness and No Double Withdrawal (via Reentrancy).
 */
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract EscrowVulnerable {
    enum State { Active, Paused, Finalized }
    
    address public admin;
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
        require(msg.sender == admin, "Not authorized");
        _;
    }

    /**
     * @dev Deposit ETH into the escrow.
     * VULNERABILITY: Does not check if the contract is paused.
     */
    function deposit() external payable {
        // Missing state check: require(state == State.Active, "Not active");
        balances[msg.sender] += msg.value;
        totalDeposits += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    /**
     * @dev Withdraw ETH from the escrow.
     * VULNERABILITY: Reentrancy vulnerability. Sends ETH before updating balance.
     * VULNERABILITY: Does not check if the contract is paused.
     */
    function withdraw(uint256 amount) external {
        require(balances[msg.sender] >= amount, "Insufficient balance");
        
        // Missing state check: require(state == State.Active, "Not active");

        // Interaction before Effect (Reentrancy)
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");

        // Effect after Interaction
        balances[msg.sender] -= amount;
        totalDeposits -= amount;
        
        emit Withdrawn(msg.sender, amount);
    }

    function pause() external onlyAdmin {
        state = State.Paused;
        emit StateChanged(State.Paused);
    }

    function unpause() external onlyAdmin {
        state = State.Active;
        emit StateChanged(State.Active);
    }

    function finalize() external onlyAdmin {
        state = State.Finalized;
        emit StateChanged(State.Finalized);
    }
}
