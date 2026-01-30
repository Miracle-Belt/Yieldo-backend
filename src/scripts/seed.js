import prisma from '../db/prisma.js';

/**
 * Seed initial data (Lagoon partner, sample vaults)
 */
async function seed() {
  try {
    console.log('Seeding database...');

    // Create Lagoon partner
    const partner = await prisma.partner.upsert({
      where: { name: 'Lagoon' },
      update: { status: 'active' },
      create: {
        name: 'Lagoon',
        type: 'platform',
        status: 'active',
      },
    });
    console.log('✅ Created/updated Lagoon partner');

    // Create sample vault (update with real Lagoon vault addresses)
    const vault = await prisma.vault.upsert({
      where: {
        chainId_vaultAddress: {
          chainId: 1,
          vaultAddress: '0x0000000000000000000000000000000000000000',
        },
      },
      update: {},
      create: {
        partnerId: partner.id,
        chainId: 1,
        vaultAddress: '0x0000000000000000000000000000000000000000', // Replace with real vault address
        name: 'Lagoon USDC Vault',
        description: 'Sample Lagoon vault for USDC deposits',
        underlyingAssetSymbol: 'USDC',
        underlyingAssetAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', // USDC on Ethereum
        underlyingAssetDecimals: 6,
        visible: true,
        tags: ['stable', 'usdc'],
      },
    });

    console.log('✅ Created/updated sample vault');
    console.log('✅ Seeding completed');
    
    await prisma.$disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

seed();
