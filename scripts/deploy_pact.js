const hre = require("hardhat");
const { ethers } = hre; // Import ethers

async function main() {
  // --- CONFIGURATION ---
  // Replace this with the address you want to be the BENEFICIARY
  const beneficiaryAddress = "0xf00728af04ace66203aadeb9899519ba63169b3b"; // <<<--- PUT YOUR ACCOUNT 2 ADDRESS HERE
  const depositAmount = ethers.parseEther("0.01"); // Deposit 0.01 Sepolia ETH (adjust if needed)
  // --- END CONFIGURATION ---

  if (beneficiaryAddress === "0x...") {
      console.error("❌ Please replace '0x...' with a valid beneficiary address in scripts/deploy_pact.js");
      process.exit(1);
  }

  console.log(`Deploying LegacyPact contract...`);
  console.log(`Beneficiary: ${beneficiaryAddress}`);
  console.log(`Deposit: ${ethers.formatEther(depositAmount)} ETH`);

  // Get the deployer address (owner)
  const [deployer] = await ethers.getSigners();
  console.log(`Owner (Deployer): ${deployer.address}`);

  if (deployer.address.toLowerCase() === beneficiaryAddress.toLowerCase()) {
      console.error("❌ Beneficiary cannot be the same as the deployer/owner.");
      process.exit(1);
  }

  // Deploy the contract factory
  const LegacyPact = await ethers.getContractFactory("LegacyPact");
  // Deploy the contract *without* sending ETH yet, as initialize handles it
  const pact = await LegacyPact.deploy();
  await pact.waitForDeployment();
  console.log(`⏳ Waiting for contract deployment... Transaction hash: ${pact.deploymentTransaction().hash}`);
  console.log(`✅ LegacyPact contract deployed (but not initialized) at: ${pact.target}`);


  // Initialize the contract after deployment, sending the deposit with the call
  console.log(`⏳ Initializing pact for beneficiary ${beneficiaryAddress}...`);
  const tx = await pact.initialize(beneficiaryAddress, { value: depositAmount });
  console.log(`   Initialization transaction sent: ${tx.hash}`);
  await tx.wait(); // Wait for initialization transaction
  console.log(`✅ Pact initialized successfully.`);


  console.log(`\n--- Deployed Pact Details ---`);
  console.log(`   Pact Address: ${pact.target}`); // Use pact.target
  console.log(`   Owner: ${await pact.owner()}`);
  console.log(`   Beneficiary: ${await pact.beneficiary()}`);
  console.log(`   Deposit: ${ethers.formatEther(await pact.depositAmount())} ETH`);
  console.log(`   Grace Period: ${await pact.GRACE_PERIOD()} seconds`);
  console.log(`-----------------------------`);

}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});