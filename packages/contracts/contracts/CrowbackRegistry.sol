// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title CrowbackRegistry
 * @notice On-chain registry of verified Crowback providers.
 *         Events are indexed by The Graph for agent discovery.
 */
contract CrowbackRegistry is Ownable {
    // ─── Events ──────────────────────────────────────────────────────────────

    event ProviderRegistered(
        address indexed wallet,
        string domain,
        string avvySubname,
        string category,
        uint256 pricePerRequest,
        uint256 registeredAt
    );

    event ProviderUpdated(
        address indexed wallet,
        string domain,
        string category,
        uint256 pricePerRequest
    );

    event ProviderDeactivated(address indexed wallet, string domain);

    event PaymentRecorded(
        address indexed agent,
        address indexed provider,
        uint256 amount,
        uint256 timestamp
    );

    // ─── Structs ──────────────────────────────────────────────────────────────

    struct Provider {
        string domain;
        string avvySubname;
        address wallet;
        string category;
        string[] tags;
        uint256 pricePerRequest;
        uint256 registeredAt;
        uint256 totalEarned;
        bool active;
    }

    // ─── State ────────────────────────────────────────────────────────────────

    mapping(address => Provider) public providers;
    address[] public providerList;
    mapping(string => address) public domainToWallet;

    /// @notice Address of the authorized facilitator contract that records payments
    address public facilitator;

    // ─── Constructor ─────────────────────────────────────────────────────────

    constructor() Ownable(msg.sender) {}

    // ─── Provider Functions ───────────────────────────────────────────────────

    /**
     * @notice Register as a Crowback provider.
     * @param domain The provider's domain (e.g., "techblog.com")
     * @param avvySubname The assigned Avvy subname (e.g., "techblog.crowback.avax")
     * @param category Content category (e.g., "news", "finance", "tech")
     * @param tags Array of content tags
     * @param pricePerRequest Minimum payment per request in wei
     */
    function register(
        string calldata domain,
        string calldata avvySubname,
        string calldata category,
        string[] calldata tags,
        uint256 pricePerRequest
    ) external {
        require(bytes(domain).length > 0, "Empty domain");
        require(domainToWallet[domain] == address(0), "Domain already registered");
        require(providers[msg.sender].registeredAt == 0, "Already registered");

        providers[msg.sender] = Provider({
            domain: domain,
            avvySubname: avvySubname,
            wallet: msg.sender,
            category: category,
            tags: tags,
            pricePerRequest: pricePerRequest,
            registeredAt: block.timestamp,
            totalEarned: 0,
            active: true
        });

        providerList.push(msg.sender);
        domainToWallet[domain] = msg.sender;

        emit ProviderRegistered(
            msg.sender,
            domain,
            avvySubname,
            category,
            pricePerRequest,
            block.timestamp
        );
    }

    /**
     * @notice Update provider metadata.
     */
    function update(
        string calldata category,
        string[] calldata tags,
        uint256 pricePerRequest
    ) external {
        require(providers[msg.sender].registeredAt > 0, "Not registered");

        providers[msg.sender].category = category;
        providers[msg.sender].tags = tags;
        providers[msg.sender].pricePerRequest = pricePerRequest;

        emit ProviderUpdated(
            msg.sender,
            providers[msg.sender].domain,
            category,
            pricePerRequest
        );
    }

    /**
     * @notice Deactivate a provider listing.
     */
    function deactivate() external {
        require(providers[msg.sender].registeredAt > 0, "Not registered");
        providers[msg.sender].active = false;
        emit ProviderDeactivated(msg.sender, providers[msg.sender].domain);
    }

    // ─── Facilitator Integration ──────────────────────────────────────────────

    /**
     * @notice Called by the facilitator to record settled payments.
     */
    function recordPayment(address agent, address provider, uint256 amount) external {
        require(msg.sender == facilitator, "Only facilitator");
        if (providers[provider].registeredAt > 0) {
            providers[provider].totalEarned += amount;
        }
        emit PaymentRecorded(agent, provider, amount, block.timestamp);
    }

    // ─── Admin ────────────────────────────────────────────────────────────────

    function setFacilitator(address _facilitator) external onlyOwner {
        facilitator = _facilitator;
    }

    // ─── View Functions ───────────────────────────────────────────────────────

    function getProvider(address wallet) external view returns (Provider memory) {
        return providers[wallet];
    }

    function getProviderByDomain(string calldata domain) external view returns (Provider memory) {
        address wallet = domainToWallet[domain];
        return providers[wallet];
    }

    function getProviderCount() external view returns (uint256) {
        return providerList.length;
    }

    function isRegistered(address wallet) external view returns (bool) {
        return providers[wallet].registeredAt > 0 && providers[wallet].active;
    }
}
