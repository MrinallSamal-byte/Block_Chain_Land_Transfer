const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("TitleRegistryV2 Upgrade", function () {
    it("should deploy as proxy and upgrade to V3Mock", async function () {
        const TitleRegistryV2 = await ethers.getContractFactory("TitleRegistryV2");
        const TitleRegistryV3Mock = await ethers.getContractFactory("TitleRegistryV3Mock");

        // Deploy V2
        const registry = await upgrades.deployProxy(TitleRegistryV2, [], { initializer: 'initialize', kind: 'uups' });
        await registry.waitForDeployment();

        const address = await registry.getAddress();
        console.log("Deployed V2 at:", address);

        // Verify V2 state
        const [owner] = await ethers.getSigners();
        const DEFAULT_ADMIN_ROLE = await registry.DEFAULT_ADMIN_ROLE();
        expect(await registry.hasRole(DEFAULT_ADMIN_ROLE, owner.address)).to.be.true;

        // Upgrade to V3
        const registryV3 = await upgrades.upgradeProxy(address, TitleRegistryV3Mock);
        // waitForDeployment() might not be on the contract instance returned by upgradeProxy in all versions, 
        // but typically it waits for the tx.
        // In recent openzeppelin upgrades, upgradeProxy returns the contract instance attached to the proxy address.

        console.log("Upgraded to V3");

        // Verify V3 functionality
        expect(await registryV3.version()).to.equal("v3");

        // Verify state preserved (admin role)
        expect(await registryV3.hasRole(DEFAULT_ADMIN_ROLE, owner.address)).to.be.true;
        // Verify address unchanged
        expect(await registryV3.getAddress()).to.equal(address);
    });
});
