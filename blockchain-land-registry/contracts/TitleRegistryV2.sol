// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/PausableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

/**
 * @title TitleRegistryV2
 * @notice Core registry for land parcel titles with role-based access control,
 *         pausable emergency controls, and reentrancy protection.
 *         Upgraded to use UUPS proxy pattern.
 * @dev Follows checks-effects-interactions pattern. All state-mutating functions
 *      validate inputs before modifying storage and emitting events.
 */
contract TitleRegistryV2 is Initializable, AccessControlUpgradeable, PausableUpgradeable, ReentrancyGuardUpgradeable, UUPSUpgradeable {
    bytes32 public constant ATTESTOR_ROLE = keccak256("ATTESTOR_ROLE");
    bytes32 public constant TRANSFER_ROLE = keccak256("TRANSFER_ROLE");
    bytes32 public constant ATTESTATION_ROLE = keccak256("ATTESTATION_ROLE");
    bytes32 public constant DISPUTE_ROLE = keccak256("DISPUTE_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    uint256 public constant MAX_STRING_LENGTH = 512;

    struct Parcel {
        string ownerDid;
        string cid;
        bool exists;
        bool disputed;
        uint256 historyLength;
    }

    struct AttestationRecord {
        address attestor;
        string cid;
        uint256 timestamp;
    }

    mapping(bytes32 => Parcel) private parcels;
    mapping(bytes32 => AttestationRecord[]) private parcelAttestations;

    event ParcelRegistered(bytes32 indexed parcelId, string ownerDid, string cid, address indexed attestorA, address indexed attestorB);
    event ParcelTransferred(bytes32 indexed parcelId, string fromDid, string toDid, string cid);
    event AttestationAdded(bytes32 indexed parcelId, address indexed attestor, string cid, uint256 timestamp);
    event DisputeFlagged(bytes32 indexed parcelId, address indexed authority, string reason, bool flagged);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize() public initializer {
        __AccessControl_init();
        __Pausable_init();
        __ReentrancyGuard_init();
        __UUPSUpgradeable_init();

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyRole(DEFAULT_ADMIN_ROLE) {}

    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    function registerParcel(bytes32 parcelId, string calldata ownerDid, string calldata cid, address attestorA, address attestorB) external whenNotPaused nonReentrant {
        require(parcelId != bytes32(0), "Invalid parcel ID");
        require(bytes(ownerDid).length > 0, "Empty owner DID");
        require(bytes(ownerDid).length <= MAX_STRING_LENGTH, "Owner DID too long");
        require(bytes(cid).length > 0, "Empty CID");
        require(bytes(cid).length <= MAX_STRING_LENGTH, "CID too long");
        require(!parcels[parcelId].exists, "Parcel already exists");
        require(attestorA != attestorB, "Attestors must be distinct");
        require(attestorA != address(0) && attestorB != address(0), "Zero address attestor");
        require(hasRole(ATTESTOR_ROLE, attestorA) && hasRole(ATTESTOR_ROLE, attestorB), "Missing attestor role");

        parcels[parcelId] = Parcel({ownerDid: ownerDid, cid: cid, exists: true, disputed: false, historyLength: 1});
        emit ParcelRegistered(parcelId, ownerDid, cid, attestorA, attestorB);
    }

    function transferParcel(bytes32 parcelId, string calldata fromDid, string calldata toDid, string calldata cid) external onlyRole(TRANSFER_ROLE) whenNotPaused nonReentrant {
        require(bytes(toDid).length > 0, "Empty recipient DID");
        require(bytes(toDid).length <= MAX_STRING_LENGTH, "Recipient DID too long");
        require(bytes(cid).length > 0, "Empty CID");
        require(bytes(cid).length <= MAX_STRING_LENGTH, "CID too long");
        Parcel storage p = parcels[parcelId];
        require(p.exists, "Parcel missing");
        require(!p.disputed, "Parcel disputed");
        require(keccak256(bytes(p.ownerDid)) == keccak256(bytes(fromDid)), "Owner mismatch");

        p.ownerDid = toDid;
        p.cid = cid;
        p.historyLength += 1;
        emit ParcelTransferred(parcelId, fromDid, toDid, cid);
    }

    function addAttestationRecord(bytes32 parcelId, address attestor, string calldata cid) external onlyRole(ATTESTATION_ROLE) whenNotPaused nonReentrant {
        require(attestor != address(0), "Zero address attestor");
        require(bytes(cid).length > 0, "Empty CID");
        require(bytes(cid).length <= MAX_STRING_LENGTH, "CID too long");
        Parcel storage p = parcels[parcelId];
        require(p.exists, "Parcel missing");
        uint256 ts = block.timestamp;
        parcelAttestations[parcelId].push(AttestationRecord({attestor: attestor, cid: cid, timestamp: ts}));
        p.historyLength += 1;
        emit AttestationAdded(parcelId, attestor, cid, ts);
    }

    function flagDispute(bytes32 parcelId, string calldata reason) external onlyRole(DISPUTE_ROLE) whenNotPaused nonReentrant {
        require(bytes(reason).length > 0, "Empty reason");
        require(bytes(reason).length <= MAX_STRING_LENGTH, "Reason too long");
        Parcel storage p = parcels[parcelId];
        require(p.exists, "Parcel missing");
        require(!p.disputed, "Already disputed");
        p.disputed = true;
        p.historyLength += 1;
        emit DisputeFlagged(parcelId, msg.sender, reason, true);
    }

    function unflagDispute(bytes32 parcelId, string calldata outcome) external onlyRole(DISPUTE_ROLE) whenNotPaused nonReentrant {
        require(bytes(outcome).length > 0, "Empty outcome");
        require(bytes(outcome).length <= MAX_STRING_LENGTH, "Outcome too long");
        Parcel storage p = parcels[parcelId];
        require(p.exists, "Parcel missing");
        require(p.disputed, "Not disputed");
        p.disputed = false;
        p.historyLength += 1;
        emit DisputeFlagged(parcelId, msg.sender, outcome, false);
    }

    function parcelExists(bytes32 parcelId) external view returns (bool) {
        return parcels[parcelId].exists;
    }

    function currentOwner(bytes32 parcelId) external view returns (string memory) {
        return parcels[parcelId].ownerDid;
    }

    function currentCid(bytes32 parcelId) external view returns (string memory) {
        return parcels[parcelId].cid;
    }

    function historyLength(bytes32 parcelId) external view returns (uint256) {
        return parcels[parcelId].historyLength;
    }

    function isDisputed(bytes32 parcelId) external view returns (bool) {
        return parcels[parcelId].disputed;
    }

    function getAttestations(bytes32 parcelId) external view returns (AttestationRecord[] memory) {
        return parcelAttestations[parcelId];
    }

    function getAttestationsPaginated(bytes32 parcelId, uint256 offset, uint256 limit) external view returns (AttestationRecord[] memory, uint256 total) {
        AttestationRecord[] storage all = parcelAttestations[parcelId];
        total = all.length;
        if (offset >= total || limit == 0) {
            return (new AttestationRecord[](0), total);
        }
        uint256 end = offset + limit;
        if (end > total) {
            end = total;
        }
        uint256 count = end - offset;
        AttestationRecord[] memory page = new AttestationRecord[](count);
        for (uint256 i = 0; i < count; i++) {
            page[i] = all[offset + i];
        }
        return (page, total);
    }
}
