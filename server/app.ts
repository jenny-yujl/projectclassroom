import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { initDB, getDB, initVectorDB, getVectorDB } from './db';
import { initLevelRoutes } from './levelAPI';
import tagsAPI from './api/tagsAPI';
import learningMapAPI from './api/learningMapAPI';
import templateMapAPI from './api/templateMapAPI';
import activitiesAPI from './api/activitiesAPI';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Initialize Database
initDB().then(async () => {
  initLevelRoutes(app); // Initialize level routes
  app.use('/api', tagsAPI); // Initialize tags API
  app.use('/api', learningMapAPI); // Initialize learning map API
  app.use('/api', templateMapAPI); // Initialize template map API
  app.use('/api', activitiesAPI); // Initialize activities API
  await initVectorDB();
  startServer();
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});

// Helper for embeddings
let localExtractor: any = null;

async function getEmbedding(text: string): Promise<number[]> {
  // Check for Doubao API Config
  const doubaoKey = process.env.DOUBAO_API_KEY;
  const doubaoModel = process.env.DOUBAO_MODEL || 'doubao-embedding-vision-251215';
  const doubaoUrl = process.env.DOUBAO_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3/embeddings/multimodal';

  let doubaoErrorMsg = '';

  if (doubaoKey) {
    try {
      console.log('Using Doubao Embedding API...');
      console.log(`Target URL: ${doubaoUrl}`);
      console.log(`Model: ${doubaoModel}`);
      
      const response = await fetch(doubaoUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${doubaoKey}`
        },
        body: JSON.stringify({
          model: doubaoModel,
          input: [{ type: 'text', text: text }],
          encoding_format: 'float'
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        // Case 1: Standard OpenAI format (data is array of objects)
        if (data.data && Array.isArray(data.data) && data.data.length > 0 && data.data[0].embedding) {
             return data.data[0].embedding;
        }
        
        // Case 2: Direct object format (data is object with embedding field) - Seen in Doubao Multimodal
        if (data.data && data.data.embedding && Array.isArray(data.data.embedding)) {
             return data.data.embedding;
        }

        console.warn('Doubao API returned unexpected format:', JSON.stringify(data).substring(0, 500));
        throw new Error(`Doubao API returned unexpected format: ${JSON.stringify(data).substring(0, 200)}`);
      } else {
        const errText = await response.text();
        console.warn(`Doubao Embedding failed (${response.status}): ${errText}`);
        throw new Error(`Doubao API error: ${response.status} ${errText}`);
      }
    } catch (error: any) {
       console.warn('Doubao Embedding error:', error.message);
       doubaoErrorMsg = error.message;
       // Throw to trigger catch block in caller if we want to stop, 
       // but here we want to fall back to local (or next provider).
       // However, if local is broken, we want to know why Doubao failed.
       console.error('Doubao failed, attempting fallback...');
    }
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const baseUrl = process.env.OPENAI_BASE_URL || '';
  
  // Force local if DeepSeek or explicitly requested
  // DeepSeek API does not support embeddings compatible with OpenAI client usually
  const forceLocal = baseUrl.includes('deepseek') || process.env.USE_LOCAL_EMBEDDING === 'true';
  
  if (apiKey && !forceLocal) {
    try {
      let apiUrl = 'https://api.openai.com/v1/embeddings';
      const customBaseUrl = process.env.OPENAI_BASE_URL;
      
      if (customBaseUrl) {
         let base = customBaseUrl.replace(/\/+$/, '');
         if (base.endsWith('/v1')) {
            apiUrl = `${base}/embeddings`;
         } else {
            apiUrl = `${base}/v1/embeddings`;
         }
      }

      // Use model from env or default
      const model = process.env.EMBEDDING_MODEL || 'text-embedding-3-small';

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          input: text,
          model: model
        })
      });

      if (response.ok) {
        const data = await response.json();
        return data.data[0].embedding;
      } else {
        const errText = await response.text();
        console.warn(`Remote embedding failed (${response.status}), falling back to local: ${errText}`);
      }
    } catch (error: any) {
      console.warn('Remote embedding error, falling back to local:', error.message);
    }
  }

  // Local Fallback
  console.log('Using local embedding (Xenova/all-MiniLM-L6-v2)...');
  try {
    if (!localExtractor) {
        // Try importing, but wrap in try-catch to prevent crashing if onnxruntime-node is problematic
        const { pipeline, env } = await import('@xenova/transformers');
        
        // Disable local model caching to avoid permission issues? No, usually fine.
        // Force WASM backend if possible?
        // env.backends.onnx.backend = 'wasm'; // This might not work in Node without onnxruntime-web polyfills
        
        // Force single thread to avoid issues
        env.backends.onnx.wasm.numThreads = 1; 
        
        localExtractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    }
    const output = await localExtractor(text, { pooling: 'mean', normalize: true });
    return Array.from(output.data);
  } catch (localError: any) {
    console.error('Local embedding failed:', localError.message);
    // Include the original Doubao error if available to help debugging
    let errorMessage = 'Embedding failed.';
    if (doubaoKey && doubaoErrorMsg) {
        errorMessage += ' Doubao API failed: ' + doubaoErrorMsg;
    }
    errorMessage += '. Local fallback also failed: ' + localError.message;
    throw new Error(errorMessage);
  }
}

// API routes
app.get('/api/hello', (req, res) => {
  res.json({ message: '来自 Express 后端的问候！' });
});

app.get('/api/db-status', async (req, res) => {
  try {
    const db = getDB();
    const [rows] = await db.query('SELECT * FROM system_info WHERE `key` = ?', ['init_time']);
    const [countRows] = await db.query('SELECT COUNT(*) as count FROM write_tests');
    
    const result = (rows as any[])[0];
    const countResult = (countRows as any[])[0];

    // Check Postgres
    let pgStatus = 'disconnected';
    const pg = getVectorDB();
    if (pg) {
      try {
        await pg.query('SELECT 1');
        pgStatus = 'connected';
      } catch (e) {
        pgStatus = 'error';
      }
    }

    res.json({ 
      status: 'connected', 
      database: 'mysql', 
      vectorDB: pgStatus,
      initTime: result ? result.value : 'unknown',
      recordCount: countResult ? countResult.count : 0
    });
  } catch (error: any) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

app.post('/api/test-write', express.json(), async (req, res) => {
  console.log('Received write request');
  try {
    const db = getDB();
    const content = `测试记录创建于 ${new Date().toISOString()}`;
    console.log('Executing insert...');
    await db.execute('INSERT INTO write_tests (content) VALUES (?)', [content]);
    
    console.log('Fetching records...');
    // Return latest 5 records
    const [records] = await db.query('SELECT * FROM write_tests ORDER BY id DESC LIMIT 5');
    
    console.log('Write success');
    res.json({ 
      success: true, 
      message: '记录插入成功',
      records
    });
  } catch (error: any) {
    console.error('Write failed:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/test-records', async (req, res) => {
  try {
    const db = getDB();
    const [records] = await db.query('SELECT * FROM write_tests ORDER BY id DESC LIMIT 5');
    res.json({ success: true, records });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// --- Auth APIs ---

app.post('/api/auth/login', async (req, res) => {
  console.log('Login request received:', req.body);
  try {
    const db = getDB();
    const { username } = req.body;
    
    if (!username) {
      console.log('Login failed: Username missing');
      return res.status(400).json({ error: 'Username is required' });
    }

    // Find or create user
    console.log('Querying user:', username);
    const [users] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
    let user = (users as any[])[0];

    if (!user) {
      console.log('User not found, creating new user:', username);
      const [result] = await db.execute(
        'INSERT INTO users (username, avatar) VALUES (?, ?)',
        [username, 'https://api.dicebear.com/7.x/miniavs/svg?seed=' + username]
      );
      const [newUsers] = await db.query('SELECT * FROM users WHERE id = ?', [(result as any).insertId]);
      user = (newUsers as any[])[0];
    }

    console.log('Login successful:', user);
    res.json(user);
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message });
  }
});

function getCurrentUserId(req: any) {
  const userId = req.headers['x-user-id'];
  return userId ? parseInt(userId as string) : null;
}

// --- Project Management APIs ---

// Get all projects (filtered by user)
app.get('/api/projects', async (req, res) => {
  try {
    const db = getDB();
    const userId = getCurrentUserId(req);

    let query = 'SELECT * FROM projects';
    const params: any[] = [];

    // 如果提供了userId，只返回该用户的项目
    // 如果没有提供userId，返回所有已发布的项目（用于管理员或公开浏览）
    if (userId) {
      query += ' WHERE user_id = ?';
      params.push(userId);
    } else {
      // 没有userId时，返回所有已发布的项目（或所有项目，取决于需求）
      // 对于管理员面板，我们需要看到所有项目
      // query += ' WHERE status = "published"'; // 如果只想显示已发布的
      // 不添加WHERE条件，返回所有项目
    }

    query += ' ORDER BY created_at DESC';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create project
app.post('/api/projects', async (req, res) => {
  try {
    const db = getDB();
    const userId = getCurrentUserId(req);
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { title, description, level, cover_image, teaching_mode } = req.body;
    const [result] = await db.execute(
      'INSERT INTO projects (title, description, level, cover_image, teaching_mode, user_id) VALUES (?, ?, ?, ?, ?, ?)',
      [title, description || '', level || 'L1', cover_image || '', teaching_mode || 'linear', userId]
    );
    const insertId = (result as any).insertId;
    
    // Also init default plugins for the new project
    const [plugins] = await db.query('SELECT id FROM plugins');
    for (const plugin of (plugins as any[])) {
      await db.execute(
        'INSERT INTO project_plugins (project_id, plugin_id, is_enabled) VALUES (?, ?, ?)',
        [insertId, plugin.id, true]
      );
    }

    // Init default stages
    const defaultStages = ['提出问题', '感知', '认知', '行动', '目标'];
    for (let i = 0; i < defaultStages.length; i++) {
      await db.execute(
        'INSERT INTO project_stages (project_id, title, sort_order) VALUES (?, ?, ?)',
        [insertId, defaultStages[i], i + 1]
      );
    }

    const [newProject] = await db.query('SELECT * FROM projects WHERE id = ?', [insertId]);
    res.json((newProject as any[])[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get project details (info, contents, plugins, stages)
app.get('/api/projects/:id', async (req, res) => {
  try {
    const db = getDB();
    const projectId = req.params.id;
    const userId = getCurrentUserId(req);

    // Get info
    const [projectRows] = await db.query('SELECT * FROM projects WHERE id = ?', [projectId]);
    const project = (projectRows as any[])[0];
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check ownership
    if (project.user_id && project.user_id !== userId) {
       return res.status(403).json({ error: 'Forbidden: You do not own this project' });
    }

    // Get stages
    const [stageRows] = await db.query('SELECT * FROM project_stages WHERE project_id = ? ORDER BY sort_order ASC', [projectId]);

    // Get contents (grouped by stage if possible, or just all)
    const [contentRows] = await db.query('SELECT * FROM project_contents WHERE project_id = ? ORDER BY sort_order ASC', [projectId]);
    
    // Get plugins
    const [pluginRows] = await db.query(`
      SELECT p.*, pp.is_enabled 
      FROM plugins p 
      LEFT JOIN project_plugins pp ON p.id = pp.plugin_id AND pp.project_id = ?
    `, [projectId]);

    // Get AI config
    const [aiConfigRows] = await db.query('SELECT * FROM project_ai_configs WHERE project_id = ?', [projectId]);

    res.json({
      ...project,
      stages: stageRows,
      contents: contentRows,
      plugins: pluginRows,
      aiConfig: (aiConfigRows as any[])[0] || null
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update project info
app.put('/api/projects/:id', async (req, res) => {
  try {
    const db = getDB();
    const projectId = req.params.id;
    const userId = getCurrentUserId(req);
    const { title, description, level, cover_image, status, teaching_mode } = req.body;
    
    // Check ownership
    const [projectRows] = await db.query('SELECT user_id FROM projects WHERE id = ?', [projectId]);
    const project = (projectRows as any[])[0];
    if (!project) return res.status(404).json({ error: 'Project not found' });
    if (project.user_id && project.user_id !== userId) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    // Dynamically build update query
    const updates = [];
    const values = [];
    
    if (title !== undefined) { updates.push('title = ?'); values.push(title); }
    if (description !== undefined) { updates.push('description = ?'); values.push(description); }
    if (level !== undefined) { updates.push('level = ?'); values.push(level); }
    if (cover_image !== undefined) { updates.push('cover_image = ?'); values.push(cover_image); }
    if (status !== undefined) { updates.push('status = ?'); values.push(status); }
    if (teaching_mode !== undefined) { updates.push('teaching_mode = ?'); values.push(teaching_mode); }
    
    if (updates.length === 0) return res.json({ success: true });
    
    values.push(projectId);
    
    await db.execute(
      `UPDATE projects SET ${updates.join(', ')} WHERE id = ?`,
      values
    );
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete project
app.delete('/api/projects/:id', async (req, res) => {
  try {
    const db = getDB();
    const projectId = req.params.id;
    const userId = getCurrentUserId(req);
    
    // Check ownership
    const [projectRows] = await db.query('SELECT user_id FROM projects WHERE id = ?', [projectId]);
    const project = (projectRows as any[])[0];
    if (!project) return res.status(404).json({ error: 'Project not found' });
    if (project.user_id && project.user_id !== userId) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    // Delete related data (Optional: depends on foreign key constraints. Assuming Cascade or manual cleanup needed)
    // For now, let's just delete the project and rely on FK constraints or cleanup later if needed.
    // Ideally we should delete from project_contents, project_stages, project_plugins, etc.
    
    // 1. Delete contents
    await db.execute('DELETE FROM project_contents WHERE project_id = ?', [projectId]);
    // 2. Delete stages
    await db.execute('DELETE FROM project_stages WHERE project_id = ?', [projectId]);
    // 3. Delete plugins association
    await db.execute('DELETE FROM project_plugins WHERE project_id = ?', [projectId]);
    // 4. Delete AI config
    await db.execute('DELETE FROM project_ai_configs WHERE project_id = ?', [projectId]);
    // 5. Delete chat messages
    await db.execute('DELETE FROM chat_messages WHERE project_id = ?', [projectId]);
    
    // Finally delete project
    await db.execute('DELETE FROM projects WHERE id = ?', [projectId]);

    res.json({ success: true });
  } catch (error: any) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: error.message });
  }
});

// --- AI Config APIs ---

// Get AI config
app.get('/api/projects/:id/ai-config', async (req, res) => {
  try {
    const db = getDB();
    const [rows] = await db.query('SELECT * FROM project_ai_configs WHERE project_id = ?', [req.params.id]);
    res.json((rows as any[])[0] || {});
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update AI config
app.post('/api/projects/:id/ai-config', async (req, res) => {
  try {
    const db = getDB();
    const projectId = req.params.id;
    const { ai_name, ai_avatar, base_prompt, welcome_message, skills_config } = req.body;
    
    // Check if exists
    const [exists] = await db.query('SELECT * FROM project_ai_configs WHERE project_id = ?', [projectId]);
    
    const skillsJson = skills_config ? JSON.stringify(skills_config) : null;

    if ((exists as any[]).length > 0) {
      await db.execute(
        'UPDATE project_ai_configs SET ai_name = ?, ai_avatar = ?, base_prompt = ?, welcome_message = ?, skills_config = ? WHERE project_id = ?',
        [ai_name, ai_avatar, base_prompt, welcome_message, skillsJson, projectId]
      );
    } else {
      await db.execute(
        'INSERT INTO project_ai_configs (project_id, ai_name, ai_avatar, base_prompt, welcome_message, skills_config) VALUES (?, ?, ?, ?, ?, ?)',
        [projectId, ai_name, ai_avatar, base_prompt, welcome_message, skillsJson]
      );
    }
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update stage AI config
app.put('/api/projects/:id/stages/:stageId/ai', async (req, res) => {
  try {
    const db = getDB();
    const { id: projectId, stageId } = req.params;
    const { ai_guidance, allowed_skills } = req.body;
    
    const [result] = await db.execute(
      'UPDATE project_stages SET ai_guidance = ?, allowed_skills = ? WHERE id = ? AND project_id = ?',
      [ai_guidance, allowed_skills ? JSON.stringify(allowed_skills) : null, stageId, projectId]
    );

    if ((result as any).affectedRows === 0) {
        return res.status(404).json({ error: 'Stage not found or does not belong to this project' });
    }
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- Chat API ---
app.get('/api/projects/:id/messages', async (req, res) => {
  try {
    const db = getDB();
    const projectId = req.params.id;
    
    const [rows] = await db.query(
      'SELECT * FROM chat_messages WHERE project_id = ? ORDER BY created_at ASC', 
      [projectId]
    );
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { message, history, projectId, stageId } = req.body;
    const apiKey = process.env.OPENAI_API_KEY;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const db = getDB();
    const pg = getVectorDB(); // Use Postgres for Vectors

    // Mock response if API key is missing
    if (!apiKey) {
      console.warn('OpenAI API key missing. Using mock response.');
      // Simulate delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockReply = `(演示模式：API Key 未配置)\n收到你的消息："${message}"。\n\n由于当前环境未配置 OpenAI API Key，我无法进行真正的智能回复。请在 .env 文件中配置 OPENAI_API_KEY 后重启服务。`;
      
      // Save AI message
      if (projectId) {
        await db.execute(
          'INSERT INTO chat_messages (project_id, stage_id, sender, content) VALUES (?, ?, ?, ?)',
          [projectId, stageId || null, 'ai', mockReply]
        );
      }
      
      return res.json({ reply: mockReply });
    }

    // Construct messages for OpenAI
    // Load skills
    const skillsDir = path.join(__dirname, '../skills');
    let skillsPrompt = '';
    try {
      const skillFiles = fs.readdirSync(skillsDir).filter(f => f.endsWith('.md'));
      for (const file of skillFiles) {
        const content = fs.readFileSync(path.join(skillsDir, file), 'utf-8');
        skillsPrompt += `\n\n--- SKILL: ${file.replace('.md', '')} ---\n${content}`;
      }
    } catch (err) {
      console.error('Failed to load skills:', err);
    }

    // Fetch project contents for activity recommendation (Legacy text-based)
    let projectActivities = '';
    if (projectId) {
      const [contents] = await db.query(
        'SELECT id, title, type, content, sort_order FROM project_contents WHERE project_id = ? ORDER BY sort_order ASC LIMIT 5',
        [projectId]
      );
      if ((contents as any[]).length > 0) {
        projectActivities = (contents as any[]).map((c: any) => 
          `- ID: p-${c.id}, Type: ${c.type}, Title: ${c.title}, Content: ${c.content.substring(0, 200)}...`
        ).join('\n');
      }
    }

    // Fetch project details for context
    let projectContext = '';
    if (projectId) {
      const [pRows] = await db.query('SELECT title, description FROM projects WHERE id = ?', [projectId]);
      const proj = (pRows as any[])[0];
      if (proj) {
        projectContext = `Project Title: ${proj.title}\nProject Description: ${proj.description}\n`;
      }
    }

    // Semantic Search for Virtual Orders (Library Activities) & Project Contents (Local Activities)
    let libraryActivities = '';
    let relevantProjectActivities = '';
    
    try {
      // Use helper to get embedding (Local or Remote)
      const userVector = await getEmbedding(message);
      
      if (userVector && userVector.length > 0 && pg) {
          // 1. Search in Project Contents (Local) - Using Postgres
          if (projectId) {
             // Fetch all content IDs for this project first
             const [pContents] = await db.query('SELECT id FROM project_contents WHERE project_id = ?', [projectId]);
             const contentIds = (pContents as any[]).map(c => c.id);
             
             if (contentIds.length > 0) {
                 // Postgres ANY() is better than IN (...) for dynamic arrays
                 const placeholders = contentIds.map((_, i) => `$${i+1}`).join(',');
                 const { rows: pVectors } = await pg.query(
                    `SELECT content_id, vector FROM project_content_vectors WHERE content_id IN (${placeholders})`,
                    contentIds
                 );
                 
                 if (pVectors.length > 0) {
                    const pScored = pVectors.map((v: any) => {
                        let vec = v.vector; 
                        if (typeof vec === 'string') vec = JSON.parse(vec);
                        return { id: v.content_id, score: cosineSimilarity(userVector, vec) };
                    });
                    
                    pScored.sort((a: any, b: any) => b.score - a.score);
                    const topP = pScored.slice(0, 3).filter((s: any) => s.score > 0.20); // Lower threshold for better recall
                    
                    if (topP.length > 0) {
                        const topIds = topP.map((s: any) => s.id);
                        const idStr = topIds.map(() => '?').join(',');
                        // Fetch details from MySQL
                        const [details] = await db.query(
                            `SELECT * FROM project_contents WHERE id IN (${idStr})`, 
                            topIds
                        );
                        
                        relevantProjectActivities = (details as any[]).map(o => 
                            `- ID: p-${o.id}, Title: ${o.title}, Content Preview: ${o.content ? o.content.substring(0, 200) : ''}...`
                        ).join('\n');
                    }
                 }
             }
          }

          // 2. Search in Library (Global) - Using Postgres
          const { rows: vectors } = await pg.query('SELECT virtual_order_id, vector FROM activity_vectors');
          
          if (vectors.length > 0) {
            const scored = vectors.map((v: any) => {
                let vec = v.vector;
                if (typeof vec === 'string') vec = JSON.parse(vec);
                return { id: v.virtual_order_id, score: cosineSimilarity(userVector, vec) };
            });
            
            scored.sort((a: any, b: any) => b.score - a.score);
            const top3 = scored.slice(0, 3).filter((s: any) => s.score > 0.25);
            
            if (top3.length > 0) {
                const ids = top3.map((s: any) => s.id);
                const placeholders = ids.map(() => '?').join(',');
                const [orders] = await db.query(`SELECT * FROM virtual_orders WHERE id IN (${placeholders})`, ids);
                
                libraryActivities = (orders as any[]).map(o => 
                    `- ID: l-${o.id}, Title: ${o.title}, Industry: ${o.industry}, Requirement: ${o.requirement} (Relevance: High)`
                ).join('\n');
            }
          }
      } else if (userVector && userVector.length > 0 && !pg) {
           console.warn('Postgres Vector DB not available, skipping semantic search');
      }
    } catch (err) {
        console.error('Semantic search failed:', err);
    }

    const systemPrompt = `You are an advanced AI Tutor System for Project Classroom. 
You act primarily as the **Project Guide**, but you have access to several specialized skills defined below.

### YOUR SKILLS DEFINITIONS
${skillsPrompt}

### CURRENT PROJECT CONTEXT
Project ID: ${projectId || 'Unknown'}
Current Stage ID: ${stageId || 'Unknown'}
${projectContext}
User Context: ${req.body.context || ''}

### AVAILABLE PROJECT ACTIVITIES (Context)
The following are the project's activities. Use these to understand the project structure.
${projectActivities ? projectActivities : 'No basic project activities found.'}

### RELEVANT PROJECT ACTIVITIES (Vector Search Result)
**CRITICAL**: The following activities from THIS PROJECT are semantically relevant to the user's current query.
**YOU MUST PRIORITIZE THESE OVER LIBRARY ACTIVITIES.** 
Only recommend Library Activities if NO relevant project activities are found here.
${relevantProjectActivities ? relevantProjectActivities : 'No specific relevant activities found in project via vector search.'}

### RECOMMENDED LIBRARY ACTIVITIES (From Vector Search)
The following activities from the public library match the user's current intent. 
**WARNING**: Only use these if the user explicitly asks for external resources or if "RELEVANT PROJECT ACTIVITIES" is empty.
${libraryActivities ? libraryActivities : 'No relevant library activities found.'}

### INSTRUCTIONS
1. **Role**: You are the Project Guide. Lead the student through the project using the "Project Guide" skill rules.
2. **Skill Usage**: Detect when to use other skills (activity-recommend, hint-generator, etc.) based on their "Trigger" conditions defined in the skill descriptions.
3. **Activity Recommendation**: When recommending an activity, use the following Markdown link format exactly:
   **[推荐活动: Activity Title](activity://<activity_id>)**
   - For Project Activities, the ID will start with 'p-' (e.g. p-123).
   - For Library Activities, the ID will start with 'l-' (e.g. l-456).
   Example: [推荐活动: 市场调研](activity://p-123)
   **RULE**: You MUST check "RELEVANT PROJECT ACTIVITIES" and "AVAILABLE PROJECT ACTIVITIES" first. If a match is found, use it. Do not recommend a Library Activity (l-*) if a Project Activity (p-*) covers the same topic.
4. **Response**: Always reply in Chinese. Format your response nicely (Markdown is supported but will be stripped of some tags in the UI, so keep it clean).
5. **State Updates**: 
   - When the user makes progress according to "progress-tracker", output exactly: \`[UPDATE_PROGRESS: <number>]\` (e.g., \`[UPDATE_PROGRESS: 45]\`) at the end of your message.
   - When the user earns a badge according to "motivation-system", output exactly: \`[UNLOCK_BADGE: <Badge Name>]\` (e.g., \`[UNLOCK_BADGE: 🐛 Bug终结者]\`) at the end of your message.
   - You can output multiple commands if needed.
   - **IMPORTANT**: If the user's message starts with "【任务提交】" or indicates task completion, you MUST evaluate the submission and output an \`[UPDATE_PROGRESS: ...]\` command if it passes. Do not ignore this.
6. **Goal**: Help the user complete their project tasks while learning.

Start by analyzing the user's input and the history, then decide which skill(s) to apply.`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...(history || []).map((msg: any) => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
      })),
      { role: 'user', content: message }
    ];

    // Read base URL from env if available
    const customBaseUrl = process.env.OPENAI_BASE_URL;
    let apiUrl = 'https://api.openai.com/v1/chat/completions';

    if (customBaseUrl) {
      let baseUrl = customBaseUrl.replace(/\/+$/, '');
      if (baseUrl.endsWith('/chat/completions')) {
         apiUrl = baseUrl;
      } else if (baseUrl.endsWith('/v1')) {
         apiUrl = `${baseUrl}/chat/completions`;
      } else {
         apiUrl = `${baseUrl}/v1/chat/completions`;
      }
      console.log(`Using custom AI API URL: ${apiUrl}`);
    } else {
      console.log('Using default OpenAI API URL');
    }

    const urlsToTry = customBaseUrl ? [apiUrl] : [
      'https://api.openai.com/v1/chat/completions',
      'https://api.chatanywhere.tech/v1/chat/completions', 
      'https://api.gpt.ge/v1/chat/completions'
    ];

    let lastError;
    let success = false;

    // Save user message
    if (projectId) {
      const db = getDB();
      await db.execute(
        'INSERT INTO chat_messages (project_id, stage_id, sender, content) VALUES (?, ?, ?, ?)',
        [projectId, stageId || null, 'user', message]
      );
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    for (const url of urlsToTry) {
      try {
        console.log(`Trying AI API (Stream): ${url}`);
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: 'deepseek-chat', 
            messages: messages,
            temperature: 0.7,
            stream: true 
          })
        });

        const contentType = response.headers.get('content-type');
        if (response.ok) {
          if (contentType && contentType.includes('text/event-stream')) {
            success = true;
            
            const reader = response.body?.getReader();
            if (!reader) throw new Error('Response body is null');

            const decoder = new TextDecoder();
            let fullReply = '';

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              
              const chunk = decoder.decode(value, { stream: true });
              const lines = chunk.split('\n');
              
              for (const line of lines) {
                if (line.startsWith('data: ') && line !== 'data: [DONE]') {
                  try {
                    const data = JSON.parse(line.slice(6));
                    const content = data.choices[0]?.delta?.content || '';
                    if (content) {
                      fullReply += content;
                      res.write(`data: ${JSON.stringify({ content })}\n\n`);
                    }
                  } catch (e) {
                    console.warn('Error parsing stream chunk', e);
                  }
                }
              }
            }
            
            res.write('data: [DONE]\n\n');
            res.end();

            // Save AI reply after stream completes
            if (projectId && fullReply) {
              const db = getDB();
              await db.execute(
                'INSERT INTO chat_messages (project_id, stage_id, sender, content) VALUES (?, ?, ?, ?)',
                [projectId, stageId || null, 'ai', fullReply]
              );

              // Parse commands for Progress and Badges
              try {
                // 1. Progress
                const progressMatch = fullReply.match(/\[UPDATE_PROGRESS:\s*(\d+)\]/);
                if (progressMatch) {
                    const progress = parseInt(progressMatch[1]);
                    if (!isNaN(progress)) {
                        await db.execute('UPDATE projects SET progress = ? WHERE id = ?', [progress, projectId]);
                        console.log(`Updated project ${projectId} progress to ${progress}%`);
                    }
                }

                // 2. Badges
                const badgeMatches = [...fullReply.matchAll(/\[UNLOCK_BADGE:\s*(.*?)\]/g)];
                if (badgeMatches.length > 0) {
                    const [rows] = await db.query('SELECT badges FROM projects WHERE id = ?', [projectId]);
                    let currentBadges = [];
                    try {
                        const badgesStr = (rows as any[])[0]?.badges;
                        if (badgesStr) {
                            currentBadges = JSON.parse(badgesStr);
                        }
                    } catch (e) {
                        console.warn('Failed to parse badges JSON, resetting', e);
                    }

                    let updated = false;
                    for (const match of badgeMatches) {
                        const badgeName = match[1].trim();
                        if (badgeName && !currentBadges.includes(badgeName)) {
                            currentBadges.push(badgeName);
                            updated = true;
                            console.log(`Unlocked badge for project ${projectId}: ${badgeName}`);
                        }
                    }

                    if (updated) {
                        await db.execute('UPDATE projects SET badges = ? WHERE id = ?', [JSON.stringify(currentBadges), projectId]);
                    }
                }
              } catch (cmdError) {
                console.error('Error processing AI commands:', cmdError);
              }
            }
            
            break;
          } else {
            const text = await response.text();
            console.warn(`API returned non-stream response: ${text.substring(0, 100)}...`);
            lastError = `API returned HTML/Text instead of Event Stream. URL might be incorrect. Preview: ${text.substring(0, 50)}...`;
          }
        } else {
          const errorText = await response.text();
          console.warn(`API call to ${url} failed: ${response.status}`, errorText);
          lastError = `Status ${response.status}: ${errorText}`;
        }
      } catch (e: any) {
        console.warn(`Connection to ${url} failed:`, e.message);
        lastError = e.message;
      }
    }

    if (!success) {
      console.error('All AI API attempts failed.');
      const errorReply = `(连接失败)\n无法连接到 AI 服务。可能原因：\n1. 网络问题（国内服务器需配置代理或 Base URL）\n2. API Key 无效或余额不足\n3. 错误详情：${lastError}`;
      
      if (projectId) {
        const db = getDB();
        await db.execute(
          'INSERT INTO chat_messages (project_id, stage_id, sender, content) VALUES (?, ?, ?, ?)',
          [projectId, stageId || null, 'ai', errorReply]
        );
      }
      
      res.write(`data: ${JSON.stringify({ error: errorReply })}\n\n`);
      res.end();
    }
  } catch (error: any) {
    console.error('Chat API Error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: error.message });
    } else {
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
    }
  }
});

// --- Virtual Orders APIs ---

// Get virtual orders
app.get('/api/virtual-orders', async (req, res) => {
  try {
    const db = getDB();
    const userId = getCurrentUserId(req);
    
    let query = 'SELECT * FROM virtual_orders WHERE (is_deleted IS NULL OR is_deleted = FALSE)';
    const params: any[] = [];

    if (userId) {
      query += ' AND user_id = ?';
      params.push(userId);
    } else {
      query += ' AND user_id IS NULL'; 
    }

    query += ' ORDER BY created_at DESC';
    
    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get single virtual order
app.get('/api/virtual-orders/:id', async (req, res) => {
  try {
    const db = getDB();
    const userId = getCurrentUserId(req);
    const orderId = req.params.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const [rows] = await db.query(
      'SELECT * FROM virtual_orders WHERE id = ? AND user_id = ? AND (is_deleted IS NULL OR is_deleted = FALSE)', 
      [orderId, userId]
    );
    
    const order = (rows as any[])[0];
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    res.json(order);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create virtual order
app.post('/api/virtual-orders', async (req, res) => {
  try {
    const db = getDB();
    const userId = getCurrentUserId(req);
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { title, template, cover_image, requirement, industry, product_category, unit } = req.body;
    
    const [result] = await db.execute(
      'INSERT INTO virtual_orders (user_id, title, template, cover_image, requirement, industry, product_category, unit) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [userId, title, template, cover_image || '', requirement, industry, product_category, unit]
    );
    
    const insertId = (result as any).insertId;
    const [newOrder] = await db.query('SELECT * FROM virtual_orders WHERE id = ?', [insertId]);
    
    res.json((newOrder as any[])[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update virtual order
app.put('/api/virtual-orders/:id', async (req, res) => {
  try {
    const db = getDB();
    const userId = getCurrentUserId(req);
    const orderId = req.params.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { title, template, cover_image, requirement, industry, product_category, unit } = req.body;
    
    // Check ownership
    const [existing] = await db.query('SELECT id FROM virtual_orders WHERE id = ? AND user_id = ?', [orderId, userId]);
    if ((existing as any[]).length === 0) {
       return res.status(404).json({ error: 'Order not found or unauthorized' });
    }

    await db.execute(
      'UPDATE virtual_orders SET title = ?, template = ?, cover_image = ?, requirement = ?, industry = ?, product_category = ?, unit = ? WHERE id = ?',
      [title, template, cover_image || '', requirement, industry, product_category, unit, orderId]
    );
    
    const [updatedOrder] = await db.query('SELECT * FROM virtual_orders WHERE id = ?', [orderId]);
    res.json((updatedOrder as any[])[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete virtual order (Soft Delete)
app.delete('/api/virtual-orders/:id', async (req, res) => {
  try {
    const db = getDB();
    const userId = getCurrentUserId(req);
    const orderId = req.params.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check ownership
    const [existing] = await db.query('SELECT id FROM virtual_orders WHERE id = ? AND user_id = ?', [orderId, userId]);
    if ((existing as any[]).length === 0) {
       return res.status(404).json({ error: 'Order not found or unauthorized' });
    }

    await db.execute(
      'UPDATE virtual_orders SET is_deleted = TRUE WHERE id = ?',
      [orderId]
    );
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Vectorize virtual order
app.post('/api/virtual-orders/:id/vectorize', async (req, res) => {
  try {
    const db = getDB();
    const pg = getVectorDB();
    const userId = getCurrentUserId(req);
    const orderId = req.params.id;
    
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    
    if (!pg) {
      return res.status(503).json({ error: 'Vector database (PostgreSQL) is not configured or connected.' });
    }

    // 1. Get order
    const [rows] = await db.query('SELECT * FROM virtual_orders WHERE id = ? AND user_id = ?', [orderId, userId]);
    const order = (rows as any[])[0];
    
    if (!order) return res.status(404).json({ error: 'Order not found' });

    // 2. Prepare text
    const textToEmbed = `Title: ${order.title}\nIndustry: ${order.industry}\nCategory: ${order.product_category}\nRequirement: ${order.requirement}`;

    // 3. Get Embedding (Doubao or Local)
    const vector = await getEmbedding(textToEmbed);

    // 4. Store in Postgres
    // Check existing
    const { rows: existing } = await pg.query('SELECT id FROM activity_vectors WHERE virtual_order_id = $1', [orderId]);
    
    if (existing.length > 0) {
        await pg.query('UPDATE activity_vectors SET vector = $1 WHERE virtual_order_id = $2', [JSON.stringify(vector), orderId]);
    } else {
        await pg.query('INSERT INTO activity_vectors (virtual_order_id, vector) VALUES ($1, $2)', [orderId, JSON.stringify(vector)]);
    }

    res.json({ success: true });

  } catch (error: any) {
    console.error('Vectorize error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Vectorize project content
app.post('/api/projects/:id/contents/:contentId/vectorize', async (req, res) => {
  try {
    const db = getDB();
    const pg = getVectorDB();
    const { id: projectId, contentId } = req.params;
    
    if (!pg) {
      return res.status(503).json({ error: 'Vector database (PostgreSQL) is not configured or connected.' });
    }

    // 1. Get content
    const [rows] = await db.query('SELECT * FROM project_contents WHERE id = ? AND project_id = ?', [contentId, projectId]);
    const content = (rows as any[])[0];
    
    if (!content) return res.status(404).json({ error: 'Content not found' });

    // 2. Prepare text
    let textToEmbed = `Title: ${content.title}\nType: ${content.type}\n`;
    try {
        const jsonContent = JSON.parse(content.content);
        if (jsonContent.requirement || jsonContent.industry) {
            textToEmbed += `Industry: ${jsonContent.industry || ''}\nRequirement: ${jsonContent.requirement || ''}`;
        } else {
            // For rich text or other content, we might want to strip HTML tags for better embedding quality
            // But for now simple substring is okay.
            textToEmbed += `Content: ${content.content.substring(0, 1000)}`;
        }
    } catch (e) {
        textToEmbed += `Content: ${content.content ? content.content.substring(0, 1000) : ''}`;
    }

    // 3. Get Embedding (Doubao or Local)
    const vector = await getEmbedding(textToEmbed);

    // 4. Store in Postgres
    // Check existing
    const { rows: existing } = await pg.query('SELECT id FROM project_content_vectors WHERE content_id = $1', [contentId]);
    
    if (existing.length > 0) {
        await pg.query('UPDATE project_content_vectors SET vector = $1 WHERE content_id = $2', [JSON.stringify(vector), contentId]);
    } else {
        await pg.query('INSERT INTO project_content_vectors (content_id, vector) VALUES ($1, $2)', [contentId, JSON.stringify(vector)]);
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error('Vectorize content error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Vectorize project description (NEW)
app.post('/api/projects/:id/vectorize', async (req, res) => {
  try {
    const db = getDB();
    const pg = getVectorDB();
    const projectId = req.params.id;
    
    if (!pg) {
      return res.status(503).json({ error: 'Vector database (PostgreSQL) is not configured or connected.' });
    }

    // 1. Get project info
    const [rows] = await db.query('SELECT * FROM projects WHERE id = ?', [projectId]);
    const project = (rows as any[])[0];
    
    if (!project) return res.status(404).json({ error: 'Project not found' });

    // 2. Prepare text
    // Combine title and description. Strip HTML from description if needed, but raw is okay for now.
    const textToEmbed = `Project Title: ${project.title}\nDescription: ${project.description || ''}`;

    // 3. Get Embedding
    const vector = await getEmbedding(textToEmbed);

    // 4. Store in Postgres
    // Note: Table creation is now handled in initVectorDB in db.ts

    // Optionally generate a summary goal if description is too long
    // For now we just use description, but we could ask LLM to summarize it as a "Goal"
    // Let's assume we store the raw description as summary for now or try to extract a one-liner
    const summary = project.description ? project.description.substring(0, 200) : '完成项目目标';

    const { rows: existing } = await pg.query('SELECT id FROM project_vectors WHERE project_id = $1', [projectId]);
    
    if (existing.length > 0) {
        await pg.query('UPDATE project_vectors SET vector = $1, summary = $2 WHERE project_id = $3', [JSON.stringify(vector), summary, projectId]);
    } else {
        await pg.query('INSERT INTO project_vectors (project_id, vector, summary) VALUES ($1, $2, $3)', [projectId, JSON.stringify(vector), summary]);
    }

    // Update MySQL project with this summary/goal for easier frontend access without querying PG
    // Add 'vector_goal' column if not exists to projects table? 
    // Or just return it. 
    // Ideally frontend fetches project details from MySQL. 
    // Let's add a 'vector_goal' column to projects table in MySQL for caching this summary.
    try {
        await db.execute('ALTER TABLE projects ADD COLUMN vector_goal TEXT');
    } catch(e) {}
    
    await db.execute('UPDATE projects SET vector_goal = ? WHERE id = ?', [summary, projectId]);

    res.json({ success: true, goal: summary });
  } catch (error: any) {
    console.error('Vectorize project error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Generate activity content via AI
app.post('/api/ai/generate-activity', async (req, res) => {
  try {
    const { title, context, projectId } = req.body;
    const apiKey = process.env.OPENAI_API_KEY;
    const baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';

    if (!apiKey) {
      // Mock response for dev without keys
      return res.json({
        title: title || '未命名活动',
        type: 'generated_activity',
        requirement: `
          <h3>${title || '学习活动'}</h3>
          <p>由于未配置 AI Key，这是自动生成的模拟内容。</p>
          <h4>学习目标</h4>
          <ul>
            <li>理解核心概念</li>
            <li>完成基础实践</li>
          </ul>
          <h4>任务步骤</h4>
          <ol>
            <li>阅读相关文档</li>
            <li>编写测试代码</li>
            <li>记录实验结果</li>
          </ol>
        `,
        unit: 50,
        industry: '通用'
      });
    }

    const systemPrompt = `你是一位专业的教育活动设计专家。
请根据以下活动标题和上下文，生成一份详细的学习活动内容。

活动标题: ${title}
上下文: ${context || '通用项目学习'}

请以 JSON 格式返回，包含以下字段:
- title: 活动标题 (字符串)
- type: 活动类型 (字符串，例如: 调研/实践/设计/分析)
- requirement: 详细的活动要求和说明 (HTML字符串，包含学习目标、任务步骤、产出要求等，使用 h3, h4, ul, li, p 等标签)
- unit: 建议奖励积分 (整数，10-100之间)
- industry: 涉及行业 (字符串，可选)

内容要求:
- 包含清晰的学习目标
- 具体的步骤指导
- 明确的产出要求
- 语气鼓励且专业`;

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `请生成活动: ${title}` }
        ],
        temperature: 0.7,
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`AI API error: ${response.status} ${errText}`);
    }

    const data = await response.json();
    const content = JSON.parse(data.choices[0].message.content);

    // Optionally save to DB if projectId is provided (as a virtual order or project content)
    // For now, we just return it to frontend to display temporarily
    
    res.json(content);
    
  } catch (error: any) {
    console.error('Generate activity error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create project content
app.post('/api/projects/:id/contents', async (req, res) => {
  try {
    const db = getDB();
    const projectId = req.params.id;
    const userId = getCurrentUserId(req);
    const { title, type, content, sort_order, stage_id } = req.body;
    
    // Check ownership
    const [projectRows] = await db.query('SELECT user_id FROM projects WHERE id = ?', [projectId]);
    const project = (projectRows as any[])[0];
    if (!project) return res.status(404).json({ error: 'Project not found' });
    if (project.user_id && project.user_id !== userId) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    const [result] = await db.execute(
      'INSERT INTO project_contents (project_id, stage_id, title, type, content, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      [projectId, stage_id || null, title, type, content || '', sort_order || 0]
    );
    
    const insertId = (result as any).insertId;
    const [newContent] = await db.query('SELECT * FROM project_contents WHERE id = ?', [insertId]);
    
    res.json((newContent as any[])[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update project content
app.put('/api/projects/:id/contents/:contentId', async (req, res) => {
  try {
    const db = getDB();
    const { id: projectId, contentId } = req.params;
    const userId = getCurrentUserId(req);
    const { title, type, content, sort_order, stage_id } = req.body;
    
    // Check ownership
    const [projectRows] = await db.query('SELECT user_id FROM projects WHERE id = ?', [projectId]);
    const project = (projectRows as any[])[0];
    if (!project) return res.status(404).json({ error: 'Project not found' });
    if (project.user_id && project.user_id !== userId) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    await db.execute(
      'UPDATE project_contents SET title = ?, type = ?, content = ?, sort_order = ?, stage_id = ? WHERE id = ? AND project_id = ?',
      [title, type, content || '', sort_order || 0, stage_id || null, contentId, projectId]
    );
    
    const [updatedContent] = await db.query('SELECT * FROM project_contents WHERE id = ?', [contentId]);
    res.json((updatedContent as any[])[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete project content
app.delete('/api/projects/:id/contents/:contentId', async (req, res) => {
  try {
    const db = getDB();
    const { id: projectId, contentId } = req.params;
    const userId = getCurrentUserId(req);
    
    // Check ownership
    const [projectRows] = await db.query('SELECT user_id FROM projects WHERE id = ?', [projectId]);
    const project = (projectRows as any[])[0];
    if (!project) return res.status(404).json({ error: 'Project not found' });
    if (project.user_id && project.user_id !== userId) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    await db.execute('DELETE FROM project_contents WHERE id = ? AND project_id = ?', [contentId, projectId]);
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle project plugin
app.post('/api/projects/:id/plugins', async (req, res) => {
  try {
    const db = getDB();
    const projectId = req.params.id;
    const userId = getCurrentUserId(req);
    const { pluginId, isEnabled } = req.body;
    
    // Check ownership
    const [projectRows] = await db.query('SELECT user_id FROM projects WHERE id = ?', [projectId]);
    const project = (projectRows as any[])[0];
    if (!project) return res.status(404).json({ error: 'Project not found' });
    if (project.user_id && project.user_id !== userId) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    // Check if exists
    const [exists] = await db.query('SELECT * FROM project_plugins WHERE project_id = ? AND plugin_id = ?', [projectId, pluginId]);
    
    if ((exists as any[]).length > 0) {
      await db.execute(
        'UPDATE project_plugins SET is_enabled = ? WHERE project_id = ? AND plugin_id = ?',
        [isEnabled, projectId, pluginId]
      );
    } else {
      await db.execute(
        'INSERT INTO project_plugins (project_id, plugin_id, is_enabled) VALUES (?, ?, ?)',
        [projectId, pluginId, isEnabled]
      );
    }
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';
  
  if (!isProduction) {
    // Development: use Vite middleware
    try {
      const { createServer } = await import('vite');
      // Note: we need to point to the root where vite.config.ts is, or specify it
      const vite = await createServer({
        configFile: path.resolve(__dirname, '../vite.config.ts'),
        root: path.resolve(__dirname, '../client'),
        server: { 
          middlewareMode: true,
          hmr: {
            port: 24678 // Fix HMR port to avoid conflicts
          }
        },
        appType: 'custom'
      });
      app.use(vite.middlewares);
      
      // Serve index.html for unknown routes in dev
      app.use('*', async (req, res, next) => {
        try {
          console.log('Serving index.html for:', req.originalUrl);
          const url = req.originalUrl;
          const templatePath = path.resolve(__dirname, '../client/index.html');
          let template = fs.readFileSync(templatePath, 'utf-8');
          template = await vite.transformIndexHtml(url, template);
          res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
        } catch (e) {
          console.error('Error serving index.html:', e);
          next(e);
        }
      });
      
      console.log('✅ Vite middleware integrated');
    } catch (error) {
      console.error('Failed to load Vite', error);
    }
  } else {
    // Production: serve static files
    app.use(express.static(path.join(__dirname, '../dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, '../dist/index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

function cosineSimilarity(vecA: number[], vecB: number[]) {
    if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
// startServer();