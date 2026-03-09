import { ethers } from 'ethers';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ── Load .env ────────────────────────────────────────────────────────────────
const envPath = path.resolve(__dirname, '../../../.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const [key, ...rest] = line.split('=');
    if (key && rest.length > 0 && !key.startsWith('#')) {
      process.env[key.trim()] = rest.join('=').trim();
    }
  }
}

// ── Load artifacts ───────────────────────────────────────────────────────────
function loadArtifact(name: string) {
  const artifactPath = path.resolve(
    __dirname,
    `../artifacts/contracts/${name}.sol/${name}.json`
  );
  const raw = fs.readFileSync(artifactPath, 'utf8');
  return JSON.parse(raw);
}

async function main() {
  const rpcUrl = process.env.AVALANCHE_RPC ?? 'https://api.avax-test.network/ext/bc/C/rpc';
  const privateKey = process.env.PRIVATE_KEY;

  if (!privateKey || privateKey === '0x0000000000000000000000000000000000000000000000000000000000000001') {
    console.error('❌ Set a real PRIVATE_KEY in .env before deploying!');
    process.exit(1);
  }

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const wallet = new ethers.Wallet(privateKey, provider);
  const balance = await provider.getBalance(wallet.address);
  const network = await provider.getNetwork();

  console.log('═══════════════════════════════════════════════════════');
  console.log('  CROWBACK — Contract Deployment');
  console.log('═══════════════════════════════════════════════════════');
  console.log(`  Network:  ${network.name} (chainId: ${network.chainId})`);
  console.log(`  Deployer: ${wallet.address}`);
  console.log(`  Balance:  ${ethers.formatEther(balance)} AVAX`);
  console.log('═══════════════════════════════════════════════════════\n');

  if (balance === 0n) {
    console.error('❌ Deployer has 0 AVAX. Get testnet AVAX from https://faucet.avax.network/');
    process.exit(1);
  }

  // ── Deploy CrowbackFacilitator ─────────────────────────────────────────────
  console.log('1. Deploying CrowbackFacilitator...');
  const facilitatorArtifact = loadArtifact('CrowbackFacilitator');
  const FacilitatorFactory = new ethers.ContractFactory(
    facilitatorArtifact.abi,
    facilitatorArtifact.bytecode,
    wallet
  );
  const facilitator = await FacilitatorFactory.deploy();
  await facilitator.waitForDeployment();
  const facilitatorAddress = await facilitator.getAddress();
  console.log(`   ✅ CrowbackFacilitator: ${facilitatorAddress}`);

  // ── Deploy CrowbackRegistry ───────────────────────────────────────────────
  console.log('\n2. Deploying CrowbackRegistry...');
  const registryArtifact = loadArtifact('CrowbackRegistry');
  const RegistryFactory = new ethers.ContractFactory(
    registryArtifact.abi,
    registryArtifact.bytecode,
    wallet
  );
  const registry = await RegistryFactory.deploy();
  await registry.waitForDeployment();
  const registryAddress = await registry.getAddress();
  console.log(`   ✅ CrowbackRegistry: ${registryAddress}`);

  // ── Wire up contracts ─────────────────────────────────────────────────────
  console.log('\n3. Setting facilitator in registry...');
  const registryContract = new ethers.Contract(registryAddress, registryArtifact.abi, wallet);
  const tx = await registryContract.setFacilitator(facilitatorAddress);
  await tx.wait();
  console.log('   ✅ Facilitator linked to Registry');

  // ── Save deployment ───────────────────────────────────────────────────────
  const deployment = {
    network: network.name,
    chainId: Number(network.chainId),
    deployer: wallet.address,
    deployedAt: new Date().toISOString(),
    contracts: {
      CrowbackFacilitator: facilitatorAddress,
      CrowbackRegistry: registryAddress,
    },
  };

  const outDir = path.resolve(__dirname, '../deployments');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `${deployment.chainId}.json`);
  fs.writeFileSync(outFile, JSON.stringify(deployment, null, 2));
  console.log(`\n📁 Deployment saved to ${outFile}`);

  // ── Print env vars ────────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════════════════');
  console.log('  Add these to your .env:');
  console.log('═══════════════════════════════════════════════════════');
  console.log(`FACILITATOR_CONTRACT=${facilitatorAddress}`);
  console.log(`REGISTRY_CONTRACT=${registryAddress}`);
  console.log(`NEXT_PUBLIC_FACILITATOR_CONTRACT=${facilitatorAddress}`);
  console.log(`NEXT_PUBLIC_REGISTRY_CONTRACT=${registryAddress}`);
  console.log('═══════════════════════════════════════════════════════');

  // ── Verify on Snowtrace ───────────────────────────────────────────────────
  console.log('\nView on explorer:');
  const explorer = network.chainId === 43113n
    ? 'https://testnet.snowtrace.io'
    : 'https://snowtrace.io';
  console.log(`  Facilitator: ${explorer}/address/${facilitatorAddress}`);
  console.log(`  Registry:    ${explorer}/address/${registryAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Deploy failed:', error);
    process.exit(1);
  });
