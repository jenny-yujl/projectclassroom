
import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.OPENAI_API_KEY;
console.log('Loaded API Key:', apiKey ? apiKey.substring(0, 10) + '...' : 'None');

const baseUrls = [
  'https://api.openai.com/v1/chat/completions',
  'https://api.chatanywhere.tech/v1/chat/completions',
  'https://api.gpt.ge/v1/chat/completions'
];

async function testConnection() {
  if (!apiKey) {
    console.error('No API Key found in .env');
    return;
  }

  for (const url of baseUrls) {
    console.log(`\nTesting connection to: ${url}`);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: 'Hello' }],
          max_tokens: 5
        })
      });

      console.log(`Status: ${response.status}`);
      if (response.ok) {
        const data = await response.json();
        console.log('Success! Response:', JSON.stringify(data));
        return;
      } else {
        const text = await response.text();
        console.log('Failed. Body:', text);
      }
    } catch (e) {
      console.log('Network/Fetch Error:', e.message);
    }
  }
}

testConnection();
