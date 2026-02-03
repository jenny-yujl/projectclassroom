import dotenv from 'dotenv';
dotenv.config();

const doubaoKey = process.env.DOUBAO_API_KEY;
const doubaoModel = process.env.DOUBAO_MODEL || 'ep-20260128154930-t67df';
const doubaoUrl = process.env.DOUBAO_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3/embeddings/multimodal';

console.log('Testing Doubao API...');
console.log('Key:', doubaoKey ? doubaoKey.substring(0, 5) + '...' : 'Missing');
console.log('URL:', doubaoUrl);
console.log('Model:', doubaoModel);

async function test() {
    try {
        const response = await fetch(doubaoUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${doubaoKey}`
            },
            body: JSON.stringify({
                model: doubaoModel,
                input: [{ type: 'text', text: 'test' }],
                encoding_format: 'float'
            })
        });

        if (response.ok) {
            const data = await response.json();
            console.log('Success!');
            console.log('Response:', JSON.stringify(data).substring(0, 500));
            console.log('Embedding length:', data.data?.[0]?.embedding?.length);
        } else {
            const text = await response.text();
            console.error('Failed:', response.status, text);
        }
    } catch (e: any) {
        console.error('Error:', e.message);
    }
}

test();
