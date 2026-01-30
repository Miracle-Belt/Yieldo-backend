import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from './connection.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Apply database triggers and functions
 * Run this AFTER prisma:push or prisma:migrate
 */
async function applyTriggers() {
  try {
    console.log('Applying database triggers...');
    
    const triggersPath = path.join(__dirname, '../../prisma/migrations/apply_triggers.sql');
    const triggers = fs.readFileSync(triggersPath, 'utf8');
    
    await pool.query(triggers);
    
    console.log('✅ Database triggers applied successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to apply triggers:', error);
    process.exit(1);
  }
}

applyTriggers();
