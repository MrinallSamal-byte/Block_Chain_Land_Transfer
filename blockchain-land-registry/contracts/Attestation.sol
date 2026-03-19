// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

interface IRegistryAttestation {
    function addAttestationRecord(bytes32 parcelId, address attestor, string calldata cid) external;
}

/**
 * @title Attestation
 * @notice Manages attestation submissions by authorized attestors with
 *         pausable emergency controls.
 */
contract Attestation is AccessControl, Pausable {
    bytes32 public constant AUTHORIZED_ATTESTOR_ROLE = keccak256("AUTHORIZED_ATTESTOR_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    IRegistryAttestation public immutable registry;

    constructor(address registryAddress, address admin) {
        require(registryAddress != address(0), "Zero address registry");
        require(admin != address(0), "Zero address admin");
        registry = IRegistryAttestation(registryAddress);
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(AUTHORIZED_ATTESTOR_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    function addAttestation(bytes32 parcelId, string calldata cid) external onlyRole(AUTHORIZED_ATTESTOR_ROLE) whenNotPaused {
        require(parcelId != bytes32(0), "Invalid parcel ID");
        require(bytes(cid).length > 0, "Empty CID");
        registry.addAttestationRecord(parcelId, msg.sender, cid);
    }
}
