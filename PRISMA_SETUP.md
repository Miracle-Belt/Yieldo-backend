# Prisma-Only Database Setup

## ✅ **Cleanup Complete**

The following files have been **removed** to avoid conflicts:

- ❌ `src/db/schema.sql` - **DELETED** (replaced by Prisma schema)
- ❌ `src/db/migrate.js` - **DELETED** (use Prisma migrations instead)

## 📁 **New Structure**

### Prisma Schema (Source of Truth)
- `prisma/schema.prisma` - **All table definitions here**

### Database Triggers (Post-Prisma)
- `prisma/migrations/apply_triggers.sql` - Triggers for auto-updating `updated_at`
- `src/db/applyTriggers.js` - Script to apply triggers

### Database Connection
- `src/db/connection.js` - PostgreSQL pool (for raw SQL if needed)
- `src/db/prisma.js` - Prisma Client singleton (**USE THIS**)

## 🚀 **Setup Workflow**

### First Time Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure .env (set DATABASE_URL)

# 3. Full database setup (recommended)
npm run db:setup

# This runs:
# - prisma:generate (generate client)
# - prisma:push (create tables)
# - db:triggers (apply triggers)

# 4. Seed data
npm run seed
```

### Daily Development

```bash
# Start backend (includes indexer jobs)
npm run dev
```

## 📝 **Using Prisma**

### In Your Code

```javascript
// ✅ CORRECT - Use Prisma
import prisma from '../db/prisma.js';

const kol = await prisma.kolProfile.findUnique({
  where: { id: kolId },
  include: { socials: true },
});
```

```javascript
// ❌ AVOID - Raw SQL (only if absolutely necessary)
import pool from '../db/connection.js';
const result = await pool.query('SELECT * FROM kol_profiles WHERE id = $1', [id]);
```

## 🔄 **Schema Changes**

When you modify `prisma/schema.prisma`:

```bash
# Development (quick)
npm run prisma:push

# Production (with migration history)
npm run prisma:migrate
# Enter migration name when prompted

# After either command, apply triggers
npm run db:triggers
```

## ⚠️ **Important Notes**

1. **Prisma is the source of truth** - Edit `prisma/schema.prisma`, not SQL
2. **Triggers are separate** - Run `npm run db:triggers` after schema changes
3. **No conflicts** - SQL schema file removed, only Prisma manages tables
4. **Use Prisma Client** - Import from `src/db/prisma.js` singleton

## 🛠️ **Available Commands**

| Command | Purpose |
|---------|---------|
| `npm run db:setup` | Full setup (generate + push + triggers) |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:push` | Push schema to DB (dev) |
| `npm run prisma:migrate` | Create migration (prod) |
| `npm run db:triggers` | Apply triggers/functions |
| `npm run prisma:studio` | Open database GUI |
| `npm run seed` | Seed initial data |

## ✅ **Benefits**

- ✅ No conflicts between SQL and Prisma
- ✅ Type-safe database queries
- ✅ Automatic migrations
- ✅ Better developer experience
- ✅ Single source of truth
