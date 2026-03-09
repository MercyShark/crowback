import { BigInt, crypto, ByteArray, Bytes } from '@graphprotocol/graph-ts';
import { PaymentSettled } from '../generated/CrowbackFacilitator/CrowbackFacilitator';
import { Payment, AgentStats } from '../generated/schema';

export function handlePaymentSettled(event: PaymentSettled): void {
  // Create unique payment ID
  const id =
    event.transaction.hash.toHexString() + '-' + event.logIndex.toString();

  let payment = new Payment(id);
  payment.agent = event.params.agent;
  payment.provider = event.params.provider.toHexString();
  payment.amount = event.params.amount;
  payment.requestId = event.params.requestId;
  payment.timestamp = event.block.timestamp;
  payment.blockNumber = event.block.number;
  payment.txHash = event.transaction.hash;
  payment.save();

  // Update agent stats
  const agentId = event.params.agent.toHexString();
  let agent = AgentStats.load(agentId);
  if (agent == null) {
    agent = new AgentStats(agentId);
    agent.totalSpent = BigInt.fromI32(0);
    agent.requestCount = BigInt.fromI32(0);
    agent.firstSeen = event.block.timestamp;
    agent.lastSeen = event.block.timestamp;
  }
  agent.totalSpent = agent.totalSpent.plus(event.params.amount);
  agent.requestCount = agent.requestCount.plus(BigInt.fromI32(1));
  agent.lastSeen = event.block.timestamp;
  agent.save();
}
