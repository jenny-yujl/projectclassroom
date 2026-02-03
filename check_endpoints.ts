
async function checkEndpoints() {
  const baseUrl = 'http://localhost:3000';
  const projectId = 1; 
  const contentId = 1;

  try {
    // Check POST
    const resPost = await fetch(`${baseUrl}/api/projects/${projectId}/contents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    console.log(`POST /contents status: ${resPost.status}`); // Should be 401 or 403 or 404 (if project missing) or 500. If 404 and "Cannot POST" then it's missing.

    // Check DELETE
    const resDel = await fetch(`${baseUrl}/api/projects/${projectId}/contents/${contentId}`, {
      method: 'DELETE'
    });
    console.log(`DELETE /contents status: ${resDel.status}`);

  } catch (e) {
    console.error('Fetch error:', e);
  }
}

checkEndpoints();
