import * as readline from 'readline';
import * as dotenv from 'dotenv';
import { CrowbackAgent } from './agent';
import { ethers } from 'ethers';

dotenv.config({ path: '../../.env' });

const agent = new CrowbackAgent();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function formatEther(wei: string): string {
  try {
    return ethers.formatEther(BigInt(wei)) + ' AVAX';
  } catch {
    return wei + ' wei';
  }
}

async function main() {
  console.log('\n╔═══════════════════════════════════════════════════════╗');
  console.log('║          CROWBACK AI AGENT — x402 POWERED             ║');
  console.log('║   Paying for verified content on Avalanche C-Chain    ║');
  console.log('╚═══════════════════════════════════════════════════════╝\n');
  console.log('Type your question, or "quit" to exit.\n');

  const prompt = () => {
    rl.question('You: ', async (input) => {
      const query = input.trim();

      if (!query) {
        prompt();
        return;
      }

      if (query.toLowerCase() === 'quit' || query.toLowerCase() === 'exit') {
        console.log('\nGoodbye!');
        rl.close();
        return;
      }

      try {
        const result = await agent.query(query);

        console.log('\n─── Agent Answer ────────────────────────────────────────');
        console.log(result.answer);

        if (result.sources.length > 0) {
          console.log('\n─── Sources Accessed ────────────────────────────────────');
          result.sources.forEach((s, i) => {
            console.log(`${i + 1}. ${s.avvySubname} (${s.domain})`);
            console.log(`   Payment: ${formatEther(s.paymentAmount)}`);
            if (s.txHash) console.log(`   TX: ${s.txHash}`);
          });
          console.log(`\n💰 Total spent: ${formatEther(result.totalSpent)}`);
        }

        console.log('─────────────────────────────────────────────────────────\n');
      } catch (err: any) {
        console.error('\n[Error]', err.message, '\n');
      }

      prompt();
    });
  };

  prompt();
}

main().catch(console.error);
