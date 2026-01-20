/**
 * 阿里云 ESA 边缘函数 - AI 智能笔记存储服务
 * 
 * 功能：
 * 1. POST /api/notes - 保存笔记
 * 2. GET /api/notes - 获取笔记列表
 * 3. GET /api/notes/{id} - 获取单个笔记
 * 4. DELETE /api/notes/{id} - 删除笔记
 */

const NAMESPACE = 'ai_notes';
const NOTES_INDEX_KEY = 'notes_index';

export default {
  async fetch(request) {
    return handleRequest(request);
  }
};

async function handleRequest(request) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  // CORS 预检请求
  if (method === 'OPTIONS') {
    return handleCORS();
  }

  try {
    // POST /api/notes - 保存笔记
    if (method === 'POST' && path === '/api/notes') {
      return await handleSaveNote(request);
    }

    // GET /api/notes - 获取笔记列表
    if (method === 'GET' && path === '/api/notes') {
      return await handleGetNotes();
    }

    // GET /api/notes/{id} - 获取单个笔记
    if (method === 'GET' && path.startsWith('/api/notes/')) {
      return await handleGetNote(path);
    }

    // DELETE /api/notes/{id} - 删除笔记
    if (method === 'DELETE' && path.startsWith('/api/notes/')) {
      return await handleDeleteNote(path);
    }

    return new Response('Not Found', { 
      status: 404,
      headers: getCORSHeaders()
    });
  } catch (error) {
    console.error('Request error:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Internal Server Error' 
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...getCORSHeaders()
      }
    });
  }
}

/**
 * 保存笔记
 */
async function handleSaveNote(request) {
  try {
    const body = await request.json();
    const { id, title, content, summary, tags } = body;

    if (!id || !title) {
      return new Response(JSON.stringify({ 
        error: 'Missing required fields: id and title' 
      }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          ...getCORSHeaders()
        }
      });
    }

    const edgeKV = new EdgeKV({ namespace: NAMESPACE });
    const now = new Date().toISOString();

    // 构建笔记对象
    const note = {
      id,
      title,
      content: content || '',
      summary: summary || '',
      tags: tags || [],
      createdAt: body.createdAt || now,
      updatedAt: now
    };

    // 保存笔记
    await edgeKV.put(`note_${id}`, JSON.stringify(note));

    // 更新索引
    let index = [];
    try {
      const indexData = await edgeKV.get(NOTES_INDEX_KEY, { type: 'text' });
      if (indexData) {
        index = JSON.parse(indexData);
      }
    } catch (e) {
      index = [];
    }

    // 添加或更新索引项
    const existingIdx = index.findIndex(item => item.id === id);
    const indexItem = { id, title, updatedAt: now };
    if (existingIdx >= 0) {
      index[existingIdx] = indexItem;
    } else {
      index.unshift(indexItem);
    }

    await edgeKV.put(NOTES_INDEX_KEY, JSON.stringify(index));

    return new Response(JSON.stringify({ 
      success: true,
      message: 'Note saved successfully',
      note
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...getCORSHeaders()
      }
    });
  } catch (error) {
    console.error('Save note error:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Failed to save note' 
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...getCORSHeaders()
      }
    });
  }
}

/**
 * 获取笔记列表
 */
async function handleGetNotes() {
  try {
    const edgeKV = new EdgeKV({ namespace: NAMESPACE });
    
    let index = [];
    try {
      const indexData = await edgeKV.get(NOTES_INDEX_KEY, { type: 'text' });
      if (indexData) {
        index = JSON.parse(indexData);
      }
    } catch (e) {
      index = [];
    }

    return new Response(JSON.stringify({ 
      success: true,
      notes: index
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        ...getCORSHeaders()
      }
    });
  } catch (error) {
    console.error('Get notes error:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Failed to get notes' 
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...getCORSHeaders()
      }
    });
  }
}

/**
 * 获取单个笔记
 */
async function handleGetNote(path) {
  try {
    const id = path.split('/').pop();

    if (!id) {
      return new Response(JSON.stringify({ error: 'Invalid note ID' }), { 
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          ...getCORSHeaders()
        }
      });
    }

    const edgeKV = new EdgeKV({ namespace: NAMESPACE });
    const noteData = await edgeKV.get(`note_${id}`, { type: 'text' });

    if (!noteData) {
      return new Response(JSON.stringify({ error: 'Note not found' }), { 
        status: 404,
        headers: {
          'Content-Type': 'application/json',
          ...getCORSHeaders()
        }
      });
    }

    const note = JSON.parse(noteData);

    return new Response(JSON.stringify({ 
      success: true,
      note
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...getCORSHeaders()
      }
    });
  } catch (error) {
    console.error('Get note error:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Failed to get note' 
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...getCORSHeaders()
      }
    });
  }
}

/**
 * 删除笔记
 */
async function handleDeleteNote(path) {
  try {
    const id = path.split('/').pop();

    if (!id) {
      return new Response(JSON.stringify({ error: 'Invalid note ID' }), { 
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          ...getCORSHeaders()
        }
      });
    }

    const edgeKV = new EdgeKV({ namespace: NAMESPACE });
    
    // 删除笔记
    await edgeKV.delete(`note_${id}`);

    // 更新索引
    let index = [];
    try {
      const indexData = await edgeKV.get(NOTES_INDEX_KEY, { type: 'text' });
      if (indexData) {
        index = JSON.parse(indexData);
      }
    } catch (e) {
      index = [];
    }

    index = index.filter(item => item.id !== id);
    await edgeKV.put(NOTES_INDEX_KEY, JSON.stringify(index));

    return new Response(JSON.stringify({ 
      success: true,
      message: 'Note deleted successfully'
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...getCORSHeaders()
      }
    });
  } catch (error) {
    console.error('Delete note error:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Failed to delete note' 
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...getCORSHeaders()
      }
    });
  }
}

/**
 * 处理 CORS 预检请求
 */
function handleCORS() {
  return new Response(null, {
    status: 204,
    headers: getCORSHeaders()
  });
}

/**
 * 获取 CORS 响应头
 */
function getCORSHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400'
  };
}
