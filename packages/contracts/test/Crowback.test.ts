import { expect } from 'chai';
import { ethers } from 'hardhat';
import { CrowbackFacilitator, CrowbackRegistry } from '../typechain-types';

describe('CrowbackFacilitator', () => {
  let facilitator: CrowbackFacilitator;
  let registry: CrowbackRegistry;
  let owner: any;
  let agent: any;
  let provider: any;

  beforeEach(async () => {
    [owner, agent, provider] = await ethers.getSigners();

    const Facilitator = await ethers.getContractFactory('CrowbackFacilitator');
    facilitator = await Facilitator.deploy();

    const Registry = await ethers.getContractFactory('CrowbackRegistry');
    registry = await Registry.deploy();
    await registry.setFacilitator(await facilitator.getAddress());
  });

  describe('pay()', () => {
    it('should settle a payment and emit event', async () => {
      const requestId = ethers.encodeBytes32String('req-001');
      const amount = ethers.parseEther('0.001');

      await expect(
        facilitator.connect(agent).pay(provider.address, requestId, { value: amount })
      )
        .to.emit(facilitator, 'PaymentSettled')
        .withArgs(
          agent.address,
          provider.address,
          amount - (amount * 100n) / 10_000n, // minus 1% fee
          requestId
        );
    });

    it('should reject payments below minimum', async () => {
      const requestId = ethers.encodeBytes32String('req-002');
      await expect(
        facilitator.connect(agent).pay(provider.address, requestId, { value: 100n })
      ).to.be.revertedWith('Insufficient payment');
    });

    it('should prevent replay attacks', async () => {
      const requestId = ethers.encodeBytes32String('req-003');
      const amount = ethers.parseEther('0.001');

      await facilitator.connect(agent).pay(provider.address, requestId, { value: amount });

      await expect(
        facilitator.connect(agent).pay(provider.address, requestId, { value: amount })
      ).to.be.revertedWith('Request already settled');
    });
  });

  describe('withdraw()', () => {
    it('should allow provider to withdraw earnings', async () => {
      const requestId = ethers.encodeBytes32String('req-004');
      const amount = ethers.parseEther('0.01');

      await facilitator.connect(agent).pay(provider.address, requestId, { value: amount });

      const earnings = await facilitator.getEarnings(provider.address);
      expect(earnings).to.be.gt(0n);

      const before = await ethers.provider.getBalance(provider.address);
      const tx = await facilitator.connect(provider).withdraw();
      const receipt = await tx.wait();
      const gasUsed = receipt!.gasUsed * receipt!.gasPrice;
      const after = await ethers.provider.getBalance(provider.address);

      expect(after + gasUsed - before).to.equal(earnings);
    });
  });
});

describe('CrowbackRegistry', () => {
  let registry: CrowbackRegistry;
  let owner: any;
  let provider: any;

  beforeEach(async () => {
    [owner, provider] = await ethers.getSigners();
    const Registry = await ethers.getContractFactory('CrowbackRegistry');
    registry = await Registry.deploy();
  });

  describe('register()', () => {
    it('should register a new provider and emit event', async () => {
      await expect(
        registry.connect(provider).register(
          'techblog.com',
          'techblog.crowback.avax',
          'tech',
          ['AI', 'blockchain'],
          ethers.parseEther('0.001')
        )
      )
        .to.emit(registry, 'ProviderRegistered')
        .withArgs(
          provider.address,
          'techblog.com',
          'techblog.crowback.avax',
          'tech',
          ethers.parseEther('0.001'),
          expect.any(Number)
        );
    });

    it('should not allow duplicate domain registration', async () => {
      await registry.connect(provider).register(
        'techblog.com',
        'techblog.crowback.avax',
        'tech',
        [],
        ethers.parseEther('0.001')
      );

      const [, anotherProvider] = await ethers.getSigners();
      await expect(
        registry.connect(anotherProvider).register(
          'techblog.com',
          'other.crowback.avax',
          'tech',
          [],
          ethers.parseEther('0.001')
        )
      ).to.be.revertedWith('Domain already registered');
    });

    it('should retrieve provider by domain', async () => {
      await registry.connect(provider).register(
        'techblog.com',
        'techblog.crowback.avax',
        'tech',
        ['AI'],
        ethers.parseEther('0.001')
      );

      const p = await registry.getProviderByDomain('techblog.com');
      expect(p.wallet).to.equal(provider.address);
      expect(p.category).to.equal('tech');
      expect(p.active).to.be.true;
    });
  });
});
