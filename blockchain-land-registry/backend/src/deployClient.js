const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

const registryAbi = [
  "function registerParcel(bytes32 parcelId,string ownerDid,string cid,address attestorA,address attestorB)",
  "function currentOwner(bytes32 parcelId) view returns (string)",
  "function currentCid(bytes32 parcelId) view returns (string)",
  "function historyLength(bytes32 parcelId) view returns (uint256)",
  "function parcelExists(bytes32 parcelId) view returns (bool)",
  "function isDisputed(bytes32 parcelId) view returns (bool)",
  "function getAttestations(bytes32 parcelId) view returns ((address attestor,string cid,uint256 timestamp)[])",
  "function getAttestationsPaginated(bytes32 parcelId,uint256 offset,uint256 limit) view returns ((address attestor,string cid,uint256 timestamp)[],uint256 total)",
  "event ParcelRegistered(bytes32 indexed parcelId,string ownerDid,string cid,address indexed attestorA,address indexed attestorB)",
  "event ParcelTransferred(bytes32 indexed parcelId,string fromDid,string toDid,string cid)",
  "event AttestationAdded(bytes32 indexed parcelId,address indexed attestor,string cid,uint256 timestamp)",
  "event DisputeFlagged(bytes32 indexed parcelId,address indexed authority,string reason,bool flagged)"
];

const transferAbi = [
  "function initiateTransfer(bytes32 parcelId,string buyerDid,string cid)",
  "function approveTransfer(bytes32 parcelId,string did)",
  "function finalizeTransfer(bytes32 parcelId)",
  "function cancelTransfer(bytes32 parcelId,string did)"
];

const attestationAbi = ["function addAttestation(bytes32 parcelId,string cid)"];
const disputeAbi = ["function flagParcel(bytes32 parcelId,string reason)", "function unflagParcel(bytes32 parcelId,string outcome)"];

function loadDeployments() {
  const deploymentPath = path.join(__dirname, "..", "..", "deployments.json");
  return JSON.parse(fs.readFileSync(deploymentPath, "utf-8"));
}

function getClients() {
  const deployments = loadDeployments();
  const provider = new ethers.JsonRpcProvider(process.env.PROVIDER_URL || "http://127.0.0.1:8545");
  const privateKey = process.env.PRIVATE_KEY || "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
  const wallet = new ethers.Wallet(privateKey, provider);
  const registry = new ethers.Contract(deployments.registry, registryAbi, wallet);
  const transfer = new ethers.Contract(deployments.transfer, transferAbi, wallet);
  const attestation = new ethers.Contract(deployments.attestation, attestationAbi, wallet);
  const dispute = new ethers.Contract(deployments.dispute, disputeAbi, wallet);
  return { deployments, provider, wallet, registry, transfer, attestation, dispute };
}

module.exports = { getClients };
