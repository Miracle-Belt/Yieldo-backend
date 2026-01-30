# Yieldo Backend API

**📖 For complete setup and usage guide, see [HOW_TO_WORK.md](./HOW_TO_WORK.md)**

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your values (or edit existing `.env`):

```bash
# Required: Update these values
DATABASE_URL=postgresql://postgres:password@localhost:5432/yieldo
RPC_URL=https://eth-mainnet.g.alchemy.com/v2/YOUR_API_KEY
ROUTER_ADDRESS=0x...
INTENT_SIGNER_PRIVATE_KEY=0x...
JWT_SECRET=your-secret-key
```

### 3. Set Up Database with Prisma

**Option A: All-in-one setup (recommended)**
```bash
npm run db:setup
```
This runs: generate client → push schema → apply triggers

**Option B: Step by step**
```bash
# Generate Prisma Client
npm run prisma:generate

# Push schema to database (creates tables)
npm run prisma:push

# Apply database triggers
npm run db:triggers

# Seed initial data (optional)
npm run seed
```

### 4. Start Backend

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The backend will start on `http://localhost:3001` with:
- ✅ API server
- ✅ Indexer jobs (deposits, withdrawals, positions)
- ✅ Scheduled jobs (snapshots, vault sync, reports)

### 5. Open Prisma Studio (Optional)

View and edit your database in a GUI:

```bash
npm run prisma:studio
```

Opens at `http://localhost:5555`

## Troubleshooting

If you see errors on startup:

1. **RPC 401 errors**: Update `RPC_URL` in `.env` with a real API key
2. **Subgraph errors**: Lagoon subgraph may be deprecated - vaults can be added manually
3. **Indexer not running**: Check startup logs for config validation warnings

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for detailed solutions.

## API Endpoints

### Auth
- `POST /v1/auth/siwe/start` - Start SIWE flow
- `POST /v1/auth/siwe/verify` - Verify SIWE signature

### Vaults
- `GET /v1/vaults` - List all vaults
- `GET /v1/vaults/:id` - Get vault details

### KOL
- `GET /v1/kol/me` - Get current KOL profile
- `PUT /v1/kol/me` - Update KOL profile
- `PUT /v1/kol/me/socials` - Update social links
- `GET /v1/kol/page/:handle` - Get public KOL page
- `POST /v1/kol/page` - Create/update KOL page

### Deposits
- `POST /v1/deposit-intents` - Create deposit intent
- `POST /v1/deposit-intents/:intentHash/tx` - Attach tx hash
- `GET /v1/deposits` - List deposits

### Dashboard
- `GET /v1/kol/dashboard` - KOL dashboard metrics
- `GET /v1/partner/lagoon/dashboard` - Partner dashboard
- `GET /v1/partner/lagoon/payouts.csv` - Export payout CSV

## Database

PostgreSQL database managed with **Prisma ORM** (schema source of truth: `prisma/schema.prisma`).

### Prisma Commands

```bash
# Full database setup (recommended)
npm run db:setup

# Individual commands
npm run prisma:generate    # Generate Prisma Client
npm run prisma:push        # Push schema to database
npm run db:triggers        # Apply database triggers
npm run prisma:migrate     # Create migration (production)
npm run prisma:studio      # Open Prisma Studio (GUI)
npm run prisma:pull        # Pull schema from database
npm run prisma:format      # Format schema file
npm run prisma:validate    # Validate schema
```

### Using Prisma in Code

```javascript
import prisma from './db/prisma.js';

// Query example
const kol = await prisma.kolProfile.findUnique({
  where: { id: kolId },
  include: { socials: true },
});
```

**Important:** 
- ✅ Use `prisma/schema.prisma` as the **source of truth** for tables
- ✅ Use `prisma/migrations/apply_triggers.sql` for triggers/functions
- ❌ **Do NOT** use `schema.sql` (removed to avoid conflicts)

See [HOW_TO_WORK.md](./HOW_TO_WORK.md) for complete Prisma usage guide.

---

## Documentation

- **[HOW_TO_WORK.md](./HOW_TO_WORK.md)** - Complete setup and usage guide
- **[BACKEND_SUMMARY.md](./BACKEND_SUMMARY.md)** - Feature overview and API endpoints
