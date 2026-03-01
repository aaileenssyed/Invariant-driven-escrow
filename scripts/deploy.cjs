const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  const EscrowVulnerable = await ethers.getContractFactory("EscrowVulnerable");
  const vulnerable = await EscrowVulnerable.deploy();
  await vulnerable.waitForDeployment();
  console.log("EscrowVulnerable deployed to:", await vulnerable.getAddress());

  const EscrowSecure = await ethers.getContractFactory("EscrowSecure");
  const secure = await EscrowSecure.deploy();
  await secure.waitForDeployment();
  console.log("EscrowSecure deployed to:", await secure.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
