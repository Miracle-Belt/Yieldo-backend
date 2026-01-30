# How to Work with Yieldo Backend

Complete guide for setting up and working with the Yieldo backend using Prisma ORM.

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Initial Setup](#initial-setup)
3. [Database Setup with Prisma](#database-setup-with-prisma)
4. [Running the Backend](#running-the-backend)
5. [Prisma Workflows](#prisma-workflows)
6. [API Development](#api-development)
7. [Indexer Jobs](#indexer-jobs)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

- **Node.js** >= 18.0.0
- **npm** >= 9.0.0
- **PostgreSQL** >= 14.0
- **Git**

---

## Initial Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
# If .env.example exists
cp .env.example .env

# Or manually create .env with these required variables:
```

**Required Environment Variables:**
- `DATABASE_URL` - PostgreSQL connection string
- `RPC_URL` - Ethereum RPC endpoint
- `ROUTER_ADDRESS` - Deployed YieldoDepositRouter address
- `INTENT_SIGNER_PRIVATE_KEY` - Backend signer private key
- `JWT_SECRET` - JWT signing secret

---

## Database Setup with Prisma

### Step 1: Generate Prisma Client

First, generate the Prisma Client from your schema:

```bash
npm run prisma:generate
```

This reads `prisma/schema.prisma` and generates the Prisma Client in `node_modules/.prisma/client`.

### Step 2: Push Schema to Database

Push your Prisma schema to the database (creates tables if they don't exist):

```bash
npm run prisma:push
```

**OR** use migrations (recommended for production):

```bash
npm run prisma:migrate
```

This will:
1. Create a new migration file
2. Apply it to your database
3. Regenerate Prisma Client

### Step 3: Apply Database Triggers

After Prisma creates tables, apply triggers for auto-updating `updated_at`:

```bash
npm run db:triggers
```

**OR** use the all-in-one setup command:

```bash
npm run db:setup
```

This runs: `prisma:generate` → `prisma:push` → `applyTriggers`

### Step 4: Seed Database (Optional)

Seed initial data (Lagoon partner, sample vaults):

```bash
npm run seed
```

### Step 5: Verify Database

Open Prisma Studio to view your database:

```bash
npm run prisma:studio
```

This opens a web interface at `http://localhost:5555` where you can:
- View all tables
- Edit records
- Add test data
- Inspect relationships

---

## Running the Backend

### Development Mode (with auto-reload)

```bash
npm run dev
```

This starts:
- ✅ Express API server on port 3001
- ✅ Deposit/withdrawal indexer (every 30s)
- ✅ Position updater (every 30s)
- ✅ Daily snapshot job (00:00 UTC)
- ✅ Lagoon vault sync (every 6 hours)
- ✅ Monthly report generator (1st of month)

### Production Mode

```bash
npm start
```

---

## Prisma Workflows

### Using Prisma Client in Your Code

Instead of raw SQL queries, use Prisma Client:

```javascript
// ❌ OLD WAY (raw SQL)
import pool from '../db/connection.js';
const result = await pool.query('SELECT * FROM kol_profiles WHERE id = $1', [id]);

// ✅ NEW WAY (Prisma)
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const kol = await prisma.kolProfile.findUnique({ where: { id } });
```

### Example: Creating a KOL Profile

```javascript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Create KOL profile
const kol = await prisma.kolProfile.create({
  data: {
    walletAddress: '0x123...',
    handle: 'crypto_kol',
    displayName: 'Crypto KOL',
    bio: 'DeFi enthusiast',
    socials: {
      create: [
        {
          platform: 'twitter',
          handle: '@cryptokol',
          url: 'https://twitter.com/cryptokol',
        },
      ],
    },
  },
  include: {
    socials: true,
  },
});
```

### Example: Querying with Relations

```javascript
// Get KOL with vaults
const kol = await prisma.kolProfile.findUnique({
  where: { id: kolId },
  include: {
    pages: {
      include: {
        vaults: {
          include: {
            vault: true,
          },
        },
      },
    },
    deposits: {
      where: {
        status: 'CONFIRMED',
      },
      orderBy: {
        timestamp: 'desc',
      },
      take: 10,
    },
  },
});
```

### Example: Complex Queries

```javascript
// Get deposits with filters
const deposits = await prisma.deposit.findMany({
  where: {
    kolId: kolId,
    status: 'CONFIRMED',
    timestamp: {
      gte: new Date('2024-01-01'),
    },
  },
  include: {
    vault: true,
    kol: {
      select: {
        handle: true,
        displayName: true,
      },
    },
  },
  orderBy: {
    timestamp: 'desc',
  },
  take: 100,
});
```

### Example: Aggregations

```javascript
// Get dashboard stats
const stats = await prisma.deposit.aggregate({
  where: {
    kolId: kolId,
    status: 'CONFIRMED',
  },
  _count: {
    id: true,
  },
  _sum: {
    grossAssets: true,
  },
});

// Get AUM-time from snapshots
const aumTime = await prisma.dailySnapshot.aggregate({
  where: {
    kolId: kolId,
    snapshotDate: {
      gte: new Date('2024-01-01'),
      lte: new Date('2024-01-31'),
    },
  },
  _sum: {
    aumUsd: true,
  },
});
```

### Example: Transactions

```javascript
// Create deposit intent and deposit in a transaction
const result = await prisma.$transaction(async (tx) => {
  // Create intent
  const intent = await tx.depositIntent.create({
    data: {
      intentId: intentHash,
      kolId: kolId,
      vaultId: vaultId,
      userAddress: userAddress,
      grossAssets: grossAssets.toString(),
      assetAddress: assetAddress,
      status: 'CREATED',
    },
  });

  // Create deposit
  const deposit = await tx.deposit.create({
    data: {
      intentId: intentHash,
      txHash: txHash,
      blockNumber: blockNumber,
      timestamp: new Date(),
      vaultId: vaultId,
      userAddress: userAddress,
      kolId: kolId,
      grossAssets: grossAssets.toString(),
      netAssets: netAssets.toString(),
      feeAssets: feeAssets.toString(),
      depositType: 'SYNC',
      status: 'CONFIRMED',
    },
  });

  return { intent, deposit };
});
```

---

## API Development

### Project Structure

```
backend/
├── src/
│   ├── config/          # Configuration
│   ├── db/              # Database (connection.js, prisma.js, applyTriggers.js)
│   ├── middleware/      # Auth, validation, error handling
│   ├── routes/          # API routes
│   ├── services/        # Business logic (indexer, snapshot, etc.)
│   └── scripts/         # Seed scripts
├── prisma/
│   ├── schema.prisma    # Prisma schema (SOURCE OF TRUTH for tables)
│   └── migrations/
│       └── apply_triggers.sql  # Triggers/functions (run after Prisma)
└── package.json
```

### Adding a New Route

1. Create route file in `src/routes/`:

```javascript
// src/routes/example.js
import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const prisma = new PrismaClient();

router.get('/example', authenticateToken, async (req, res) => {
  try {
    const data = await prisma.example.findMany();
    res.json({ data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
```

2. Register in `src/index.js`:

```javascript
import exampleRoutes from './routes/example.js';
app.use('/v1', exampleRoutes);
```

### Using Prisma in Services

```javascript
// src/services/exampleService.js
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function getKolStats(kolId) {
  const [deposits, aumTime] = await Promise.all([
    prisma.deposit.aggregate({
      where: { kolId, status: 'CONFIRMED' },
      _count: { id: true },
      _sum: { grossAssets: true },
    }),
    prisma.dailySnapshot.aggregate({
      where: { kolId },
      _sum: { aumUsd: true },
    }),
  ]);

  return {
    depositCount: deposits._count.id,
    totalDeposits: deposits._sum.grossAssets,
    totalAumTime: aumTime._sum.aumUsd,
  };
}
```

---

## Indexer Jobs

The backend runs several background jobs concurrently:

### 1. Deposit/Withdrawal Indexing

Runs every 30 seconds:
- Indexes `DepositRouted` events from router
- Indexes withdrawal events from Lagoon vaults
- Updates deposit intents status

### 2. Position Updates

Runs every 30 seconds:
- Queries vault contracts for user share balances
- Updates `user_vault_positions` table

### 3. Daily Snapshots

Runs at 00:00 UTC:
- Computes AUM-time for each user-vault pair
- Stores in `daily_snapshots` table

### 4. Lagoon Vault Sync

Runs every 6 hours:
- Syncs vault metadata from Lagoon subgraph/API
- Updates `vaults` table

### 5. Monthly Reports

Runs on 1st of month at 01:00 UTC:
- Generates monthly reports from daily snapshots
- Stores in `monthly_reports` table

---

## Prisma Commands Reference

### Generate Prisma Client

```bash
npm run prisma:generate
# or
npx prisma generate
```

### Create Migration

```bash
npm run prisma:migrate
# or
npx prisma migrate dev --name migration_name
```

### Apply Migrations

```bash
npx prisma migrate deploy
```

### Push Schema (Development)

```bash
npm run prisma:push
# or
npx prisma db push
```

### Open Prisma Studio

```bash
npm run prisma:studio
# or
npx prisma studio
```

### Reset Database (⚠️ DANGER: Deletes all data)

```bash
npx prisma migrate reset
```

### Format Schema

```bash
npx prisma format
```

### Validate Schema

```bash
npx prisma validate
```

---

## Common Tasks

### Adding a New Model

1. Edit `prisma/schema.prisma`:

```prisma
model NewModel {
  id        Int      @id @default(autoincrement())
  name      String
  createdAt DateTime @default(now())
  
  @@map("new_models")
}
```

2. Generate and push:

```bash
npm run prisma:generate
npm run prisma:push
```

### Modifying Existing Model

1. Edit `prisma/schema.prisma`
2. Create migration:

```bash
npm run prisma:migrate
# Enter migration name when prompted
```

### Querying Database

**Option 1: Prisma Studio (GUI)**
```bash
npm run prisma:studio
```

**Option 2: Prisma Client (Code) - RECOMMENDED**
```javascript
import prisma from '../db/prisma.js';
const data = await prisma.model.findMany();
```

**Option 3: Raw SQL (only if absolutely needed)**
```javascript
import pool from '../db/connection.js';
const result = await pool.query('SELECT * FROM table');
```

---

## Troubleshooting

### Prisma Client Not Generated

```bash
npm run prisma:generate
```

### Database Connection Error

1. Check `.env` file has correct `DATABASE_URL`
2. Verify PostgreSQL is running:
   ```bash
   # Windows
   services.msc
   
   # Linux/Mac
   sudo systemctl status postgresql
   ```
3. Test connection:
   ```bash
   psql -h localhost -U postgres -d yieldo
   ```

### Migration Conflicts

If migrations conflict:

```bash
# Reset and reapply (⚠️ deletes data)
npx prisma migrate reset

# Or manually resolve conflicts in prisma/migrations/
```

### Schema Out of Sync

```bash
# Pull current database schema
npx prisma db pull

# Or push your schema
npm run prisma:push
```

### Port Already in Use

Change port in `.env`:
```env
PORT=3002
```

### Indexer Not Working

**Symptoms:**
- No indexing logs
- 401 Unauthorized errors
- Infinite retry loops

**Solutions:**

1. **Check RPC_URL is valid:**
   ```bash
   # Should NOT contain "YOUR_API_KEY"
   # Should be a real Alchemy/Infura URL
   ```

2. **Verify ROUTER_ADDRESS is set:**
   ```bash
   # Should be deployed contract address, not 0x0000...
   ```

3. **Check startup logs:**
   - If you see "⚠️ Indexer configuration incomplete", fix `.env`
   - Indexer will skip gracefully if config is invalid (prevents spam)

4. **Test RPC connection:**
   ```bash
   # Update .env with real RPC_URL first
   npm run dev
   # Should see "Indexing deposits..." logs if working
   ```

5. **For development without real RPC:**
   - Use local Hardhat node: `RPC_URL=http://localhost:8545`
   - Or disable indexer temporarily (API will still work)

---

## Best Practices

### 1. Always Use Transactions for Related Operations

```javascript
await prisma.$transaction([
  prisma.model1.create({ data: {...} }),
  prisma.model2.create({ data: {...} }),
]);
```

### 2. Use Select to Limit Fields

```javascript
// ✅ Good - only fetch needed fields
const kol = await prisma.kolProfile.findUnique({
  where: { id },
  select: { handle: true, displayName: true },
});

// ❌ Bad - fetches all fields
const kol = await prisma.kolProfile.findUnique({ where: { id } });
```

### 3. Handle Errors Properly

```javascript
try {
  const result = await prisma.model.create({ data });
} catch (error) {
  if (error.code === 'P2002') {
    // Unique constraint violation
  }
  throw error;
}
```

### 4. Use Prisma Client Singleton

Create a single Prisma instance:

```javascript
// src/db/prisma.js
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

export default prisma;
```

Then import it:

```javascript
import prisma from '../db/prisma.js';
```

### 5. Close Prisma on Shutdown

```javascript
// In your main file
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});
```

---

## Quick Reference

| Task | Command |
|------|---------|
| Install dependencies | `npm install` |
| **Full DB setup** | `npm run db:setup` |
| Generate Prisma Client | `npm run prisma:generate` |
| Push schema to DB | `npm run prisma:push` |
| Apply triggers | `npm run db:triggers` |
| Create migration | `npm run prisma:migrate` |
| Open Prisma Studio | `npm run prisma:studio` |
| Seed database | `npm run seed` |
| Start dev server | `npm run dev` |
| Start production | `npm start` |

---

## Next Steps

1. ✅ Set up your `.env` file
2. ✅ Run `npm install`
3. ✅ **Full database setup**: `npm run db:setup` (generates client, pushes schema, applies triggers)
4. ✅ Seed database: `npm run seed`
5. ✅ Start backend: `npm run dev`
6. ✅ Open Prisma Studio: `npm run prisma:studio`
7. ✅ Test API endpoints

**Note:** The old `schema.sql` and `migrate.js` files have been removed. Use Prisma exclusively for schema management.

---

## Support

For issues:
1. Check logs in console
2. Verify environment variables
3. Check database connection
4. Review Prisma documentation: https://www.prisma.io/docs
