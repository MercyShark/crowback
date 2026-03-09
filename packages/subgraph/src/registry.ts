import { BigInt, Bytes } from '@graphprotocol/graph-ts';
import {
  ProviderRegistered,
  ProviderUpdated,
  ProviderDeactivated,
  PaymentRecorded,
} from '../generated/CrowbackRegistry/CrowbackRegistry';
import { Provider, Payment, AgentStats, DailyStats } from '../generated/schema';

export function handleProviderRegistered(event: ProviderRegistered): void {
  const id = event.params.wallet.toHexString();
  let provider = new Provider(id);

  provider.domain = event.params.domain;
  provider.avvySubname = event.params.avvySubname;
  provider.wallet = event.params.wallet;
  provider.category = event.params.category;
  provider.tags = [];
  provider.pricePerRequest = event.params.pricePerRequest;
  provider.registeredAt = event.params.registeredAt;
  provider.totalEarned = BigInt.fromI32(0);
  provider.requestCount = BigInt.fromI32(0);
  provider.active = true;

  provider.save();
}

export function handleProviderUpdated(event: ProviderUpdated): void {
  const id = event.params.wallet.toHexString();
  let provider = Provider.load(id);
  if (provider == null) return;

  provider.category = event.params.category;
  provider.pricePerRequest = event.params.pricePerRequest;
  provider.save();
}

export function handleProviderDeactivated(event: ProviderDeactivated): void {
  const id = event.params.wallet.toHexString();
  let provider = Provider.load(id);
  if (provider == null) return;

  provider.active = false;
  provider.save();
}

export function handlePaymentRecorded(event: PaymentRecorded): void {
  const providerId = event.params.provider.toHexString();
  let provider = Provider.load(providerId);
  if (provider == null) return;

  provider.totalEarned = provider.totalEarned.plus(event.params.amount);
  provider.requestCount = provider.requestCount.plus(BigInt.fromI32(1));
  provider.save();

  // Update agent stats
  const agentId = event.params.agent.toHexString();
  let agent = AgentStats.load(agentId);
  if (agent == null) {
    agent = new AgentStats(agentId);
    agent.totalSpent = BigInt.fromI32(0);
    agent.requestCount = BigInt.fromI32(0);
    agent.firstSeen = event.params.timestamp;
    agent.lastSeen = event.params.timestamp;
  }
  agent.totalSpent = agent.totalSpent.plus(event.params.amount);
  agent.requestCount = agent.requestCount.plus(BigInt.fromI32(1));
  agent.lastSeen = event.params.timestamp;
  agent.save();

  // Daily stats
  const dayId = event.params.timestamp.div(BigInt.fromI32(86400)).toString();
  let daily = DailyStats.load(dayId);
  if (daily == null) {
    daily = new DailyStats(dayId);
    daily.date = event.params.timestamp.div(BigInt.fromI32(86400)).times(BigInt.fromI32(86400));
    daily.totalPayments = BigInt.fromI32(0);
    daily.totalVolume = BigInt.fromI32(0);
    daily.uniqueAgents = BigInt.fromI32(0);
    daily.uniqueProviders = BigInt.fromI32(0);
  }
  daily.totalPayments = daily.totalPayments.plus(BigInt.fromI32(1));
  daily.totalVolume = daily.totalVolume.plus(event.params.amount);
  daily.save();
}
