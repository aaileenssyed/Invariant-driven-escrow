const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Escrow System Invariant Testing", function () {
  let vulnerable;
  let secure;
  let admin;
  let user;
  let attacker;

  beforeEach(async function () {
    [admin, user, attacker] = await ethers.getSigners();

    const EscrowVulnerable = await ethers.getContractFactory("EscrowVulnerable");
    vulnerable = await EscrowVulnerable.deploy();

    const EscrowSecure = await ethers.getContractFactory("EscrowSecure");
    secure = await EscrowSecure.deploy();
  });

  describe("Vulnerable Contract - Invariant Violations", function () {
    it("Should allow withdrawal while paused (Emergency Pause Violation)", async function () {
      await vulnerable.connect(user).deposit({ value: ethers.parseEther("1") });
      await vulnerable.connect(admin).pause();
      
      // In a secure contract, this should fail
      await expect(vulnerable.connect(user).withdraw(ethers.parseEther("1")))
        .to.not.be.reverted;
    });
  });

  describe("Secure Contract - Invariant Enforcement", function () {
    it("Should enforce Fund Conservation invariant", async function () {
      await secure.connect(user).deposit({ value: ethers.parseEther("1") });
      expect(await secure.verifyInvariant()).to.be.true;
    });

    it("Should enforce Emergency Pause Effectiveness", async function () {
      await secure.connect(user).deposit({ value: ethers.parseEther("1") });
      await secure.connect(admin).pause();
      
      await expect(secure.connect(user).withdraw(ethers.parseEther("1")))
        .to.be.revertedWith("State: Contract is not active");
    });

    it("Should enforce Authorization Enforcement", async function () {
      await expect(secure.connect(user).pause())
        .to.be.revertedWith("Auth: Caller is not admin");
    });
  });
});
