// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

interface IRegistryDispute {
    function flagDispute(bytes32 parcelId, string calldata reason) external;
    function unflagDispute(bytes32 parcelId, string calldata outcome) external;
}

/**
 * @title Dispute
 * @notice Manages dispute flagging and resolution by authorized authorities
 *         with pausable emergency controls.
 */
contract Dispute is AccessControl, Pausable {
    bytes32 public constant DISPUTE_AUTHORITY_ROLE = keccak256("DISPUTE_AUTHORITY_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    IRegistryDispute public immutable registry;

    constructor(address registryAddress, address admin) {
        require(registryAddress != address(0), "Zero address registry");
        require(admin != address(0), "Zero address admin");
        registry = IRegistryDispute(registryAddress);
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(DISPUTE_AUTHORITY_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    function flagParcel(bytes32 parcelId, string calldata reason) external onlyRole(DISPUTE_AUTHORITY_ROLE) whenNotPaused {
        require(parcelId != bytes32(0), "Invalid parcel ID");
        require(bytes(reason).length > 0, "Empty reason");
        registry.flagDispute(parcelId, reason);
    }

    function unflagParcel(bytes32 parcelId, string calldata outcome) external onlyRole(DISPUTE_AUTHORITY_ROLE) whenNotPaused {
        require(parcelId != bytes32(0), "Invalid parcel ID");
        require(bytes(outcome).length > 0, "Empty outcome");
        registry.unflagDispute(parcelId, outcome);
    }
}
