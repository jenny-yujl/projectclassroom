
async function test() {
  try {
    console.log('Testing GET /api/virtual-orders...');
    const res = await fetch('http://localhost:3000/api/virtual-orders', {
      headers: { 'x-user-id': '1' }
    });
    console.log('Status:', res.status);
    if (res.ok) {
      const data = await res.json();
      console.log('Data received. Count:', Array.isArray(data) ? data.length : 'Not array');
      if (Array.isArray(data) && data.length > 0) {
          console.log('First item:', data[0].title);
      }
    } else {
        const text = await res.text();
        console.log('Response not OK:', text.substring(0, 200));
    }
  } catch (e) {
    console.error('Fetch failed (Server might not be running or accessible):', e);
  }
}
test();
