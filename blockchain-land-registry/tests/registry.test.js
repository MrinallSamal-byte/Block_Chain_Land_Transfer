const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TerraChain MVP", function () {
  let admin, attestorA, attestorB, seller, buyer, unauthorized;
  let registry, transfer, attestation, dispute;
  let parcelId, sellerDid, buyerDid;

  beforeEach(async function () {
    [admin, attestorA, attestorB, seller, buyer, unauthorized] = await ethers.getSigners();

    const Registry = await ethers.getContractFactory("TitleRegistry");
    registry = await Registry.deploy();
    await registry.waitForDeployment();

    const Transfer = await ethers.getContractFactory("Transfer");
    transfer = await Transfer.deploy(await registry.getAddress());
    await transfer.waitForDeployment();

    const Attestation = await ethers.getContractFactory("Attestation");
    attestation = await Attestation.deploy(await registry.getAddress(), admin.address);
    await attestation.waitForDeployment();

    const Dispute = await ethers.getContractFactory("Dispute");
    dispute = await Dispute.deploy(await registry.getAddress(), admin.address);
    await dispute.waitForDeployment();

    await (await registry.grantRole(await registry.TRANSFER_ROLE(), await transfer.getAddress())).wait();
    await (await registry.grantRole(await registry.ATTESTATION_ROLE(), await attestation.getAddress())).wait();
    await (await registry.grantRole(await registry.DISPUTE_ROLE(), await dispute.getAddress())).wait();
    await (await registry.grantRole(await registry.ATTESTOR_ROLE(), attestorA.address)).wait();
    await (await registry.grantRole(await registry.ATTESTOR_ROLE(), attestorB.address)).wait();
    await (await attestation.grantRole(await attestation.AUTHORIZED_ATTESTOR_ROLE(), attestorA.address)).wait();

    parcelId = ethers.encodeBytes32String("PARCEL-001");
    sellerDid = "did:terra:seller";
    buyerDid = "did:terra:buyer";
  });

  describe("Core flows", function () {
    it("runs registration, transfer, attestation, and dispute flows", async function () {
      await expect(registry.connect(seller).registerParcel(parcelId, sellerDid, "cid-reg", attestorA.address, attestorB.address)).to.emit(registry, "ParcelRegistered");
      expect(await registry.currentOwner(parcelId)).to.equal(sellerDid);

      await (await transfer.connect(seller).initiateTransfer(parcelId, buyerDid, "cid-transfer")).wait();
      await (await transfer.connect(seller).approveTransfer(parcelId, sellerDid)).wait();
      await (await transfer.connect(buyer).approveTransfer(parcelId, buyerDid)).wait();
      await expect(transfer.finalizeTransfer(parcelId)).to.emit(registry, "ParcelTransferred");
      expect(await registry.currentOwner(parcelId)).to.equal(buyerDid);

      await expect(attestation.connect(attestorA).addAttestation(parcelId, "cid-attest")).to.emit(registry, "AttestationAdded");
      const logs = await registry.getAttestations(parcelId);
      expect(logs.length).to.equal(1);

      await expect(dispute.flagParcel(parcelId, "review")).to.emit(registry, "DisputeFlagged");
      expect(await registry.isDisputed(parcelId)).to.equal(true);
      await (await dispute.unflagParcel(parcelId, "cleared")).wait();
      expect(await registry.isDisputed(parcelId)).to.equal(false);
    });
  });

  describe("Input validation", function () {
    it("rejects registration with empty owner DID", async function () {
      await expect(
        registry.registerParcel(parcelId, "", "cid", attestorA.address, attestorB.address)
      ).to.be.revertedWith("Empty owner DID");
    });

    it("rejects registration with empty CID", async function () {
      await expect(
        registry.registerParcel(parcelId, sellerDid, "", attestorA.address, attestorB.address)
      ).to.be.revertedWith("Empty CID");
    });

    it("rejects registration with zero parcel ID", async function () {
      await expect(
        registry.registerParcel(ethers.ZeroHash, sellerDid, "cid", attestorA.address, attestorB.address)
      ).to.be.revertedWith("Invalid parcel ID");
    });

    it("rejects registration with zero address attestor", async function () {
      await expect(
        registry.registerParcel(parcelId, sellerDid, "cid", ethers.ZeroAddress, attestorB.address)
      ).to.be.revertedWith("Zero address attestor");
    });

    it("rejects duplicate parcel registration", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid-reg", attestorA.address, attestorB.address);
      await expect(
        registry.registerParcel(parcelId, sellerDid, "cid-reg2", attestorA.address, attestorB.address)
      ).to.be.revertedWith("Parcel already exists");
    });

    it("rejects transfer initiation with empty buyer DID", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid-reg", attestorA.address, attestorB.address);
      await expect(
        transfer.initiateTransfer(parcelId, "", "cid")
      ).to.be.revertedWith("Empty buyer DID");
    });

    it("rejects self-transfer", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid-reg", attestorA.address, attestorB.address);
      await expect(
        transfer.initiateTransfer(parcelId, sellerDid, "cid")
      ).to.be.revertedWith("Self-transfer not allowed");
    });
  });

  describe("Pausable emergency controls", function () {
    it("admin can pause and unpause registry", async function () {
      await registry.pause();
      await expect(
        registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address)
      ).to.be.reverted;
      await registry.unpause();
      await expect(
        registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address)
      ).to.emit(registry, "ParcelRegistered");
    });

    it("non-pauser cannot pause registry", async function () {
      await expect(
        registry.connect(unauthorized).pause()
      ).to.be.reverted;
    });

    it("admin can pause transfer contract", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await transfer.pause();
      await expect(
        transfer.initiateTransfer(parcelId, buyerDid, "cid-t")
      ).to.be.reverted;
      await transfer.unpause();
    });
  });

  describe("Dispute state guards", function () {
    it("prevents double dispute flagging", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await dispute.flagParcel(parcelId, "review");
      await expect(
        dispute.flagParcel(parcelId, "another review")
      ).to.be.revertedWith("Already disputed");
    });

    it("prevents unflagging a non-disputed parcel", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await expect(
        dispute.unflagParcel(parcelId, "cleared")
      ).to.be.revertedWith("Not disputed");
    });

    it("prevents transfer of disputed parcel", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await dispute.flagParcel(parcelId, "review");
      await expect(
        transfer.initiateTransfer(parcelId, buyerDid, "cid-t")
      ).to.be.revertedWith("Parcel disputed");
    });
  });

  describe("Access control", function () {
    it("rejects transfer finalization by non-transfer-role", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await expect(
        registry.connect(unauthorized).transferParcel(parcelId, sellerDid, buyerDid, "cid-t")
      ).to.be.reverted;
    });

    it("rejects attestation by unauthorized attestor", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await expect(
        attestation.connect(unauthorized).addAttestation(parcelId, "cid-a")
      ).to.be.reverted;
    });

    it("rejects dispute by unauthorized authority", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await expect(
        dispute.connect(unauthorized).flagParcel(parcelId, "hack")
      ).to.be.reverted;
    });
  });

  describe("Transfer cancellation", function () {
    it("allows seller to cancel an in-progress transfer", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await transfer.initiateTransfer(parcelId, buyerDid, "cid-t");
      await expect(transfer.cancelTransfer(parcelId, sellerDid)).to.emit(transfer, "TransferCancelled");
      await expect(transfer.finalizeTransfer(parcelId)).to.be.revertedWith("Transfer missing");
    });

    it("allows buyer to cancel an in-progress transfer", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await transfer.initiateTransfer(parcelId, buyerDid, "cid-t");
      await expect(transfer.cancelTransfer(parcelId, buyerDid)).to.emit(transfer, "TransferCancelled");
    });

    it("rejects cancel by unauthorized DID", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await transfer.initiateTransfer(parcelId, buyerDid, "cid-t");
      await expect(
        transfer.connect(unauthorized).cancelTransfer(parcelId, "did:terra:hacker")
      ).to.be.revertedWith("Not authorized to cancel");
    });
  });

  describe("Transfer already pending guard", function () {
    it("rejects initiating a transfer when one is already pending", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await transfer.initiateTransfer(parcelId, buyerDid, "cid-t");
      await expect(
        transfer.initiateTransfer(parcelId, buyerDid, "cid-t2")
      ).to.be.revertedWith("Transfer already pending");
    });
  });

  describe("String length limits", function () {
    it("rejects registration with excessively long owner DID", async function () {
      const longDid = "x".repeat(513);
      await expect(
        registry.registerParcel(parcelId, longDid, "cid", attestorA.address, attestorB.address)
      ).to.be.revertedWith("Owner DID too long");
    });

    it("rejects registration with excessively long CID", async function () {
      const longCid = "c".repeat(513);
      await expect(
        registry.registerParcel(parcelId, sellerDid, longCid, attestorA.address, attestorB.address)
      ).to.be.revertedWith("CID too long");
    });

    it("rejects dispute with excessively long reason", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      const longReason = "r".repeat(513);
      await expect(
        dispute.flagParcel(parcelId, longReason)
      ).to.be.revertedWith("Reason too long");
    });
  });

  describe("Paginated attestations", function () {
    it("returns paginated attestation records", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await attestation.connect(attestorA).addAttestation(parcelId, "cid-a1");
      await attestation.connect(attestorA).addAttestation(parcelId, "cid-a2");
      await attestation.connect(attestorA).addAttestation(parcelId, "cid-a3");

      const [page1, total1] = await registry.getAttestationsPaginated(parcelId, 0, 2);
      expect(total1).to.equal(3);
      expect(page1.length).to.equal(2);

      const [page2, total2] = await registry.getAttestationsPaginated(parcelId, 2, 2);
      expect(total2).to.equal(3);
      expect(page2.length).to.equal(1);
    });

    it("returns empty for out-of-range offset", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      await attestation.connect(attestorA).addAttestation(parcelId, "cid-a1");

      const [page, total] = await registry.getAttestationsPaginated(parcelId, 10, 5);
      expect(total).to.equal(1);
      expect(page.length).to.equal(0);
    });
  });

  describe("Parcel existence check", function () {
    it("returns false for non-existent parcel", async function () {
      expect(await registry.parcelExists(parcelId)).to.equal(false);
    });

    it("returns true after registration", async function () {
      await registry.registerParcel(parcelId, sellerDid, "cid", attestorA.address, attestorB.address);
      expect(await registry.parcelExists(parcelId)).to.equal(true);
    });
  });
});
