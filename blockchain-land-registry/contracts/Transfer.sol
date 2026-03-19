// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

interface IRegistryTransfer {
    function currentOwner(bytes32 parcelId) external view returns (string memory);
    function isDisputed(bytes32 parcelId) external view returns (bool);
    function transferParcel(bytes32 parcelId, string calldata fromDid, string calldata toDid, string calldata cid) external;
}

/**
 * @title Transfer
 * @notice Manages the initiate/approve/finalize transfer lifecycle with
 *         reentrancy protection, pausable emergency controls, and access control.
 */
contract Transfer is ReentrancyGuard, Pausable, AccessControl {
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    struct TransferRequest {
        string sellerDid;
        string buyerDid;
        string cid;
        bool sellerApproved;
        bool buyerApproved;
        bool exists;
    }

    IRegistryTransfer public immutable registry;
    mapping(bytes32 => TransferRequest) public requests;

    event TransferInitiated(bytes32 indexed parcelId, string sellerDid, string buyerDid, string cid);
    event TransferApproved(bytes32 indexed parcelId, string did);
    event TransferFinalized(bytes32 indexed parcelId, string sellerDid, string buyerDid, string cid);
    event TransferCancelled(bytes32 indexed parcelId, address indexed cancelledBy);

    constructor(address registryAddress) {
        require(registryAddress != address(0), "Zero address registry");
        registry = IRegistryTransfer(registryAddress);
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);
    }

    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    function initiateTransfer(bytes32 parcelId, string calldata buyerDid, string calldata cid) external whenNotPaused nonReentrant {
        require(parcelId != bytes32(0), "Invalid parcel ID");
        require(bytes(buyerDid).length > 0, "Empty buyer DID");
        require(bytes(cid).length > 0, "Empty CID");
        require(!requests[parcelId].exists, "Transfer already pending");
        require(!registry.isDisputed(parcelId), "Parcel disputed");
        string memory sellerDid = registry.currentOwner(parcelId);
        require(bytes(sellerDid).length > 0, "Parcel missing");
        require(keccak256(bytes(sellerDid)) != keccak256(bytes(buyerDid)), "Self-transfer not allowed");
        requests[parcelId] = TransferRequest({
            sellerDid: sellerDid,
            buyerDid: buyerDid,
            cid: cid,
            sellerApproved: false,
            buyerApproved: false,
            exists: true
        });
        emit TransferInitiated(parcelId, sellerDid, buyerDid, cid);
    }

    function approveTransfer(bytes32 parcelId, string calldata did) external whenNotPaused {
        TransferRequest storage r = requests[parcelId];
        require(r.exists, "Transfer missing");
        bytes32 didHash = keccak256(bytes(did));
        if (didHash == keccak256(bytes(r.sellerDid))) {
            r.sellerApproved = true;
        } else if (didHash == keccak256(bytes(r.buyerDid))) {
            r.buyerApproved = true;
        } else {
            revert("Unexpected DID");
        }
        emit TransferApproved(parcelId, did);
    }

    function finalizeTransfer(bytes32 parcelId) external whenNotPaused nonReentrant {
        TransferRequest memory r = requests[parcelId];
        require(r.exists, "Transfer missing");
        require(r.sellerApproved && r.buyerApproved, "Approvals missing");
        delete requests[parcelId];
        registry.transferParcel(parcelId, r.sellerDid, r.buyerDid, r.cid);
        emit TransferFinalized(parcelId, r.sellerDid, r.buyerDid, r.cid);
    }

    function cancelTransfer(bytes32 parcelId, string calldata did) external whenNotPaused {
        TransferRequest storage r = requests[parcelId];
        require(r.exists, "Transfer missing");
        bytes32 didHash = keccak256(bytes(did));
        require(
            didHash == keccak256(bytes(r.sellerDid)) || didHash == keccak256(bytes(r.buyerDid)) || hasRole(DEFAULT_ADMIN_ROLE, msg.sender),
            "Not authorized to cancel"
        );
        delete requests[parcelId];
        emit TransferCancelled(parcelId, msg.sender);
    }
}
