const { ethers, upgrades } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer, attestorOne, attestorTwo] = await ethers.getSigners();

  console.log("Deploying TitleRegistryV2 (Proxy)...");
  const Registry = await ethers.getContractFactory("TitleRegistryV2");
  const registry = await upgrades.deployProxy(Registry, [], { initializer: 'initialize', kind: 'uups' });
  await registry.waitForDeployment();
  const registryAddress = await registry.getAddress();
  console.log("Registry Proxy deployed to:", registryAddress);

  const Transfer = await ethers.getContractFactory("Transfer");
  const transfer = await Transfer.deploy(registryAddress);
  await transfer.waitForDeployment();

  const Attestation = await ethers.getContractFactory("Attestation");
  const attestation = await Attestation.deploy(registryAddress, deployer.address);
  await attestation.waitForDeployment();

  const Dispute = await ethers.getContractFactory("Dispute");
  const dispute = await Dispute.deploy(registryAddress, deployer.address);
  await dispute.waitForDeployment();

  // Grant contract-level roles
  console.log("Granting roles...");
  // Note: TitleRegistryV2 constants are public, but we can access them via the instance or helper
  const TRANSFER_ROLE = await registry.TRANSFER_ROLE();
  const ATTESTATION_ROLE = await registry.ATTESTATION_ROLE();
  const DISPUTE_ROLE = await registry.DISPUTE_ROLE();
  const ATTESTOR_ROLE = await registry.ATTESTOR_ROLE();

  await (await registry.grantRole(TRANSFER_ROLE, await transfer.getAddress())).wait();
  await (await registry.grantRole(ATTESTATION_ROLE, await attestation.getAddress())).wait();
  await (await registry.grantRole(DISPUTE_ROLE, await dispute.getAddress())).wait();

  // Grant attestor roles to test accounts (if on localhost)
  if (attestorOne && attestorTwo) {
    await (await registry.grantRole(ATTESTOR_ROLE, attestorOne.address)).wait();
    await (await registry.grantRole(ATTESTOR_ROLE, attestorTwo.address)).wait();
  }

  const deployments = {
    network: hre.network.name,
    registry: registryAddress,
    transfer: await transfer.getAddress(),
    attestation: await attestation.getAddress(),
    dispute: await dispute.getAddress(),
    deployer: deployer.address,
    deployedAt: new Date().toISOString()
  };
  fs.writeFileSync(path.join(__dirname, "..", "deployments.json"), JSON.stringify(deployments, null, 2));
  console.log("Deployment complete. Config written to deployments.json");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
