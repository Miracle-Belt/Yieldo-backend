# Troubleshooting Guide

## Common Errors and Solutions

### 1. RPC Authentication Errors (401 Unauthorized)

**Error:**
```
Error: server response 401 Unauthorized
requestUrl: "https://eth-mainnet.g.alchemy.com/v2/YOUR_API_KEY"
```

**Solution:**
1. Get a real RPC URL:
   - **Alchemy**: https://dashboard.alchemy.com → Create App → Copy HTTP URL
   - **Infura**: https://infura.io → Create Project → Copy Project ID
   - **Public RPC**: Use `https://eth.llamarpc.com` (free, rate-limited)

2. Update `.env`:
   ```env
   RPC_URL=https://eth-mainnet.g.alchemy.com/v2/YOUR_ACTUAL_API_KEY
   ```

3. Restart backend:
   ```bash
   npm run dev
   ```

### 2. Lagoon Subgraph Endpoint Removed

**Error:**
```
This endpoint has been removed. If you have any questions, reach out to support@thegraph.zendesk.com
```

**Solution:**
- The Graph deprecated their hosted service
- **Option A**: Use Lagoon's API (if available)
- **Option B**: Add vaults manually via seed script or admin
- **Option C**: Wait for Lagoon to provide new subgraph URL

**Workaround:**
Vaults can be added manually:
```bash
npm run seed  # Adds sample vault
# Or add via Prisma Studio
npm run prisma:studio
```

### 3. Infinite RPC Retry Loop

**Symptom:**
```
JsonRpcProvider failed to detect network and cannot start up; retry in 1s
```

**Solution:**
- Fixed in latest code - indexer now validates config before starting
- If you still see this, check your `.env` has valid `RPC_URL`
- The indexer will skip gracefully if config is invalid

### 4. Database Connection Errors

**Error:**
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solution:**
1. Check PostgreSQL is running:
   ```bash
   # Windows
   services.msc  # Look for "postgresql" service
   
   # Linux/Mac
   sudo systemctl status postgresql
   ```

2. Verify connection string in `.env`:
   ```env
   DATABASE_URL=postgresql://postgres:password@localhost:5432/yieldo
   ```

3. Test connection:
   ```bash
   psql -h localhost -U postgres -d yieldo
   ```

### 5. Prisma Client Not Generated

**Error:**
```
Cannot find module '@prisma/client'
```

**Solution:**
```bash
npm run prisma:generate
```

### 6. Seed Script Fails (updated_at null)

**Error:**
```
null value in column "updated_at" violates not-null constraint
```

**Solution:**
- Fixed in latest code - seed script now uses Prisma which handles timestamps
- Run: `npm run seed`

### 7. Indexer Not Running

**Symptom:**
No indexing logs, but server is running

**Check:**
1. Verify config validation passed (check startup logs)
2. Check `.env` has:
   - `RPC_URL` (not placeholder)
   - `ROUTER_ADDRESS` (deployed contract)
   - `INTENT_SIGNER_PRIVATE_KEY` (backend signer)

**Note:** Indexer will skip silently if config is invalid (to prevent spam)

### 8. Port Already in Use

**Error:**
```
Error: listen EADDRINUSE: address already in use :::3001
```

**Solution:**
1. Find process using port:
   ```bash
   # Windows
   netstat -ano | findstr :3001
   
   # Linux/Mac
   lsof -i :3001
   ```

2. Kill process or change port in `.env`:
   ```env
   PORT=3002
   ```

## Configuration Checklist

Before starting the backend, ensure:

- [ ] PostgreSQL is running
- [ ] Database exists: `createdb yieldo` (or via pgAdmin)
- [ ] `.env` file exists and has:
  - [ ] `DATABASE_URL` (valid PostgreSQL connection string)
  - [ ] `RPC_URL` (real Alchemy/Infura URL, not placeholder)
  - [ ] `ROUTER_ADDRESS` (deployed contract address)
  - [ ] `INTENT_SIGNER_PRIVATE_KEY` (backend wallet private key)
  - [ ] `JWT_SECRET` (strong random string)
- [ ] Prisma schema is synced: `npm run db:setup`
- [ ] Database is seeded: `npm run seed`

## Development Mode

If you don't have real RPC/subgraph yet:

1. **Start with local Hardhat node:**
   ```env
   RPC_URL=http://localhost:8545
   CHAIN_ID=31337
   ```

2. **Deploy contracts locally:**
   ```bash
   cd contracts
   npx hardhat node
   # In another terminal
   npx hardhat run scripts/deploy.js --network localhost
   ```

3. **Update `.env` with deployed addresses**

4. **Start backend:**
   ```bash
   cd backend
   npm run dev
   ```

## Getting Help

1. Check logs for specific error messages
2. Verify `.env` configuration
3. Test database connection separately
4. Test RPC connection separately:
   ```bash
   node -e "const { ethers } = require('ethers'); const p = new ethers.JsonRpcProvider(process.env.RPC_URL); p.getBlockNumber().then(console.log).catch(console.error);"
   ```
