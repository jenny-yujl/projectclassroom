
import { initDB, getDB } from './server/db';
import dotenv from 'dotenv';

dotenv.config();

async function checkData() {
  try {
    await initDB();
    const db = getDB();
    
    // Check users
    const [users] = await db.query('SELECT * FROM users');
    console.log('Users:', users);
    
    // Check virtual orders
    const [orders] = await db.query('SELECT * FROM virtual_orders');
    console.log('Virtual Orders:', orders);
    
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkData();
