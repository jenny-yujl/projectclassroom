
import { initDB, getDB } from './server/db';

async function checkDB() {
  await initDB();
  const db = getDB();
  
  try {
    const [levels] = await db.query('SELECT * FROM level_configs');
    console.log('Level Configs count:', (levels as any[]).length);
    if ((levels as any[]).length > 0) {
      console.log('First level config:', (levels as any[])[0]);
    }

    const [users] = await db.query('SELECT * FROM users');
    console.log('Users count:', (users as any[]).length);
    if ((users as any[]).length > 0) {
        const userId = (users as any[])[0].id;
        console.log('Checking level for user:', userId);
        
        const [abilities] = await db.query('SELECT * FROM user_abilities WHERE user_id = ?', [userId]);
        console.log('User abilities:', (abilities as any[])[0]);
    }

  } catch (e) {
    console.error('Error:', e);
  }
  process.exit();
}

checkDB();
