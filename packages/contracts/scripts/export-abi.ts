import { artifacts } from "hardhat";
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";

async function main() {
  const { abi } = await artifacts.readArtifact("AgentRegistry");
  const outDir = join(__dirname, "..", "src");
  mkdirSync(outDir, { recursive: true });

  const source = `export const agentRegistryAbi = ${JSON.stringify(abi, null, 2)} as const;\n`;
  writeFileSync(join(outDir, "agent-registry-abi.ts"), source);
  console.log("Wrote src/agent-registry-abi.ts");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
