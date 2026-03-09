// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title CrowbackFacilitator
 * @notice Handles x402 micropayments between AI agents and content providers.
 *         Agents call `pay()` to settle a payment; providers call `withdraw()` to claim earnings.
 */
contract CrowbackFacilitator is Ownable, ReentrancyGuard {
    // ─── Events ──────────────────────────────────────────────────────────────

    event PaymentSettled(
        address indexed agent,
        address indexed provider,
        uint256 amount,
        bytes32 requestId
    );

    event Withdrawn(address indexed provider, uint256 amount);

    // ─── State ────────────────────────────────────────────────────────────────

    /// @notice Accumulated earnings per provider
    mapping(address => uint256) public earnings;

    /// @notice Track spent requestIds to prevent replay attacks
    mapping(bytes32 => bool) public settledRequests;

    /// @notice Minimum payment amount (0.0001 AVAX)
    uint256 public minPayment = 0.0001 ether;

    /// @notice Platform fee basis points (100 = 1%)
    uint256 public feeBps = 100;

    /// @notice Accumulated platform fees
    uint256 public platformFees;

    // ─── Constructor ─────────────────────────────────────────────────────────

    constructor() Ownable(msg.sender) {}

    // ─── Core Functions ───────────────────────────────────────────────────────

    /**
     * @notice Pay a provider for content access. Called by the agent.
     * @param provider The provider's wallet address.
     * @param requestId A unique ID for this request (prevents replay attacks).
     */
    function pay(address provider, bytes32 requestId) external payable nonReentrant {
        require(msg.value >= minPayment, "Insufficient payment");
        require(provider != address(0), "Invalid provider");
        require(!settledRequests[requestId], "Request already settled");

        settledRequests[requestId] = true;

        // Calculate platform fee
        uint256 fee = (msg.value * feeBps) / 10_000;
        uint256 netAmount = msg.value - fee;

        platformFees += fee;
        earnings[provider] += netAmount;

        emit PaymentSettled(msg.sender, provider, netAmount, requestId);
    }

    /**
     * @notice Withdraw accumulated earnings. Called by providers.
     */
    function withdraw() external nonReentrant {
        uint256 amount = earnings[msg.sender];
        require(amount > 0, "No earnings to withdraw");

        earnings[msg.sender] = 0;

        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Withdrawal failed");

        emit Withdrawn(msg.sender, amount);
    }

    /**
     * @notice Withdraw platform fees. Called by contract owner.
     */
    function withdrawFees() external onlyOwner nonReentrant {
        uint256 amount = platformFees;
        require(amount > 0, "No fees to withdraw");

        platformFees = 0;

        (bool success, ) = payable(owner()).call{value: amount}("");
        require(success, "Fee withdrawal failed");
    }

    // ─── Admin Functions ──────────────────────────────────────────────────────

    function setMinPayment(uint256 _minPayment) external onlyOwner {
        minPayment = _minPayment;
    }

    function setFeeBps(uint256 _feeBps) external onlyOwner {
        require(_feeBps <= 1000, "Fee cannot exceed 10%");
        feeBps = _feeBps;
    }

    // ─── View Functions ───────────────────────────────────────────────────────

    function getEarnings(address provider) external view returns (uint256) {
        return earnings[provider];
    }

    function isRequestSettled(bytes32 requestId) external view returns (bool) {
        return settledRequests[requestId];
    }
}
