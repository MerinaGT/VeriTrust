const hre = require("hardhat");

async function main() {
  console.log("Deploying VeriTrustRegistry contract...");

  const registry = await hre.ethers.deployContract("VeriTrustRegistry");
  await registry.waitForDeployment();

  // .target is the new way to get the address in ethers.js v6+
  console.log(`✅ VeriTrustRegistry deployed to: ${registry.target}`);

  // We will deploy LegacyPact from our website later, 
  // so we only need to deploy this one contract for now.
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});