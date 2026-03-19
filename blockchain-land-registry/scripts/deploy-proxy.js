const { ethers, upgrades } = require("hardhat");

async function main() {
    const TitleRegistryV2 = await ethers.getContractFactory("TitleRegistryV2");
    console.log("Deploying TitleRegistryV2...");
    const registry = await upgrades.deployProxy(TitleRegistryV2, [], { initializer: 'initialize', kind: 'uups' });
    await registry.waitForDeployment();
    console.log("TitleRegistryV2 deployed to:", await registry.getAddress());
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
