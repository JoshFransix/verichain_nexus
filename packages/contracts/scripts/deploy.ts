import { ethers, network } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Deploying on network: ${network.name}`);
  console.log(`Deployer address: ${deployer.address}`);

  const AgentRegistry = await ethers.getContractFactory("AgentRegistry");
  const registry = await AgentRegistry.deploy();

  await registry.waitForDeployment();
  const receipt = await registry.deploymentTransaction()?.wait();

  const address = await registry.getAddress();
  console.log(`AgentRegistry deployed to: ${address}`);
  console.log(`Deployed in block: ${receipt?.blockNumber}`);
  console.log(`\napps/web/.env:\nNEXT_PUBLIC_CONTRACT_ADDRESS=${address}`);
  console.log(`\napps/api/.env:\nCONTRACT_ADDRESS=${address}\nSTART_BLOCK=${receipt?.blockNumber}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
