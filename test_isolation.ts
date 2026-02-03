
import axios from 'axios';
import { initDB, getDB } from './server/db';
import dotenv from 'dotenv';

dotenv.config();

const API_URL = 'http://localhost:3000/api';

async function testIsolation() {
  // We need to access DB directly to create dummy projects/messages quickly or use API
  // Let's use API to be integration test-like.
  // But we need a running server. The user has a running server.
  // We can just run this script using tsx.

  console.log('Testing Chat Isolation...');

  try {
    // 1. Create Project A
    console.log('Creating Project A...');
    const resA = await fetch(`${API_URL}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': '999' }, // Mock user 999
      body: JSON.stringify({ title: 'Project A - Isolation Test' })
    });
    const projectA = await resA.json();
    console.log('Project A ID:', projectA.id);

    // 2. Create Project B
    console.log('Creating Project B...');
    const resB = await fetch(`${API_URL}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': '999' },
      body: JSON.stringify({ title: 'Project B - Isolation Test' })
    });
    const projectB = await resB.json();
    console.log('Project B ID:', projectB.id);

    // 3. Send Message to Project A
    console.log('Sending message to Project A...');
    await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        message: 'Message for Project A', 
        projectId: projectA.id,
        stageId: null
      })
    });

    // 4. Send Message to Project B
    console.log('Sending message to Project B...');
    await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        message: 'Message for Project B', 
        projectId: projectB.id,
        stageId: null
      })
    });

    // 5. Fetch Messages for Project A
    console.log('Fetching messages for Project A...');
    const msgsARes = await fetch(`${API_URL}/projects/${projectA.id}/messages`, {
       headers: { 'x-user-id': '999' }
    });
    const msgsA = await msgsARes.json();
    
    // 6. Fetch Messages for Project B
    console.log('Fetching messages for Project B...');
    const msgsBRes = await fetch(`${API_URL}/projects/${projectB.id}/messages`, {
       headers: { 'x-user-id': '999' }
    });
    const msgsB = await msgsBRes.json();

    // Verify
    const aHasOnlyA = msgsA.every((m: any) => m.content.includes('Project A') || m.sender === 'ai'); // AI replies might differ but user msg is clear
    const bHasOnlyB = msgsB.every((m: any) => m.content.includes('Project B') || m.sender === 'ai');
    
    // Check if Project A messages appear in Project B
    const aInB = msgsB.some((m: any) => m.content.includes('Project A'));
    const bInA = msgsA.some((m: any) => m.content.includes('Project B'));

    console.log('\n--- Results ---');
    console.log(`Project A Messages Count: ${msgsA.length}`);
    console.log(`Project B Messages Count: ${msgsB.length}`);
    console.log(`Project A contains ONLY A messages (user side): ${!bInA}`);
    console.log(`Project B contains ONLY B messages (user side): ${!aInB}`);

    if (!bInA && !aInB) {
      console.log('✅ SUCCESS: Chat records are isolated by project.');
    } else {
      console.error('❌ FAILURE: Cross-project contamination detected.');
    }

  } catch (e) {
    console.error('Test failed:', e);
  }
}

testIsolation();
