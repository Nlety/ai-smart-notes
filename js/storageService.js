/**
 * 存储服务 - ESA EdgeKV 集成
 * AI Smart Notes 专用
 */

// ESA 域名配置
const ESA_DOMAIN = ''; // 空字符串表示使用当前域名

// 本地存储键
const LOCAL_NOTES_KEY = 'ai_notes_local';

/**
 * 获取基础域名
 */
function getBaseDomain() {
    if (ESA_DOMAIN) {
        return ESA_DOMAIN;
    }
    return window.location.origin;
}

/**
 * 生成 UUID
 */
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

/**
 * 获取本地笔记列表
 */
function getLocalNotes() {
    try {
        const notes = localStorage.getItem(LOCAL_NOTES_KEY);
        return notes ? JSON.parse(notes) : [];
    } catch (e) {
        return [];
    }
}

/**
 * 保存笔记到本地
 */
function saveLocalNote(note) {
    const notes = getLocalNotes();
    const existingIdx = notes.findIndex(n => n.id === note.id);

    if (existingIdx >= 0) {
        notes[existingIdx] = note;
    } else {
        notes.unshift(note);
    }

    localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(notes));
    return note;
}

/**
 * 从本地删除笔记
 */
function deleteLocalNote(id) {
    const notes = getLocalNotes();
    const filtered = notes.filter(n => n.id !== id);
    localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(filtered));
}

/**
 * 获取本地单个笔记
 */
function getLocalNote(id) {
    const notes = getLocalNotes();
    return notes.find(n => n.id === id);
}

/**
 * 保存笔记到云端
 */
async function saveNoteToCloud(note) {
    try {
        const response = await fetch(`${getBaseDomain()}/api/notes`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(note)
        });

        if (!response.ok) {
            throw new Error(`保存失败: ${response.status}`);
        }

        const data = await response.json();
        return { success: true, data };
    } catch (error) {
        console.error('Save to cloud error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * 从云端获取笔记列表
 */
async function getNotesFromCloud() {
    try {
        const response = await fetch(`${getBaseDomain()}/api/notes`, {
            method: 'GET'
        });

        if (!response.ok) {
            throw new Error(`获取失败: ${response.status}`);
        }

        const data = await response.json();
        return { success: true, notes: data.notes || [] };
    } catch (error) {
        console.error('Get from cloud error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * 从云端获取单个笔记
 */
async function getNoteFromCloud(id) {
    try {
        const response = await fetch(`${getBaseDomain()}/api/notes/${id}`, {
            method: 'GET'
        });

        if (!response.ok) {
            throw new Error(`获取失败: ${response.status}`);
        }

        const data = await response.json();
        return { success: true, note: data.note };
    } catch (error) {
        console.error('Get note from cloud error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * 从云端删除笔记
 */
async function deleteNoteFromCloud(id) {
    try {
        const response = await fetch(`${getBaseDomain()}/api/notes/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error(`删除失败: ${response.status}`);
        }

        return { success: true };
    } catch (error) {
        console.error('Delete from cloud error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * 保存笔记（本地 + 云端）
 */
async function saveNote(note) {
    // 确保有 ID
    if (!note.id) {
        note.id = generateUUID();
    }

    // 设置时间戳
    const now = new Date().toISOString();
    if (!note.createdAt) {
        note.createdAt = now;
    }
    note.updatedAt = now;

    // 先保存到本地
    saveLocalNote(note);

    // 尝试保存到云端
    const cloudResult = await saveNoteToCloud(note);

    return {
        success: true,
        note,
        cloudSync: cloudResult.success
    };
}

/**
 * 获取所有笔记（优先本地）
 */
async function getNotes() {
    // 获取本地笔记
    const localNotes = getLocalNotes();

    // 尝试从云端同步
    const cloudResult = await getNotesFromCloud();

    if (cloudResult.success && cloudResult.notes.length > 0) {
        // 可以在这里做合并逻辑
        // 目前简单返回本地的
    }

    return localNotes;
}

/**
 * 获取单个笔记
 */
async function getNote(id) {
    // 优先从本地获取
    const localNote = getLocalNote(id);
    if (localNote) {
        return localNote;
    }

    // 尝试从云端获取
    const cloudResult = await getNoteFromCloud(id);
    if (cloudResult.success && cloudResult.note) {
        // 保存到本地
        saveLocalNote(cloudResult.note);
        return cloudResult.note;
    }

    return null;
}

/**
 * 删除笔记
 */
async function deleteNote(id) {
    // 删除本地
    deleteLocalNote(id);

    // 尝试删除云端
    await deleteNoteFromCloud(id);

    return { success: true };
}

// 导出到全局
window.StorageService = {
    generateUUID,
    saveNote,
    getNotes,
    getNote,
    deleteNote,
    getLocalNotes,
    saveLocalNote,
    deleteLocalNote,
    getLocalNote
};
