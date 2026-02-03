
import { initDB, getDB } from './server/db';
import dotenv from 'dotenv';

dotenv.config();

async function checkData() {
  try {
    await initDB();
    const db = getDB();
    const [rows] = await db.query('SELECT COUNT(*) as count FROM virtual_orders');
    console.log('Virtual Orders Count:', (rows as any[])[0].count);
    
    const [allOrders] = await db.query('SELECT * FROM virtual_orders');
    console.log('All Orders:', allOrders);
    
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

checkData();
