/**
 * AI Smart Notes - 主应用逻辑
 */

// 应用状态
const AppState = {
    currentNote: null,
    notes: [],
    tags: [],
    isLoading: false
};

// DOM 元素引用
const DOM = {
    notesList: null,
    notesCount: null,
    noteTitle: null,
    noteContent: null,
    tagsContainer: null,
    tagInput: null,
    summaryPanel: null,
    summaryContent: null,
    settingsModal: null,
    loadingOverlay: null,
    loadingText: null,
    toast: null
};

/**
 * 初始化 DOM 引用
 */
function initDOM() {
    DOM.notesList = document.getElementById('notes-list');
    DOM.notesCount = document.getElementById('notes-count');
    DOM.noteTitle = document.getElementById('note-title');
    DOM.noteContent = document.getElementById('note-content');
    DOM.tagsContainer = document.getElementById('tags-container');
    DOM.tagInput = document.getElementById('tag-input');
    DOM.summaryPanel = document.getElementById('summary-panel');
    DOM.summaryContent = document.getElementById('summary-content');
    DOM.settingsModal = document.getElementById('settings-modal');
    DOM.loadingOverlay = document.getElementById('loading-overlay');
    DOM.loadingText = document.getElementById('loading-text');
    DOM.toast = document.getElementById('toast');
}

/**
 * 初始化事件监听
 */
function initEvents() {
    // 新建笔记
    document.getElementById('btn-new-note').addEventListener('click', createNewNote);

    // 保存笔记
    document.getElementById('btn-save-note').addEventListener('click', saveCurrentNote);

    // AI 功能按钮
    document.getElementById('btn-ai-summarize').addEventListener('click', handleAISummarize);
    document.getElementById('btn-ai-expand').addEventListener('click', handleAIExpand);
    document.getElementById('btn-ai-polish').addEventListener('click', handleAIPolish);

    // 关闭摘要面板
    document.getElementById('btn-close-summary').addEventListener('click', () => {
        DOM.summaryPanel.classList.add('hidden');
    });

    // 设置弹窗
    document.getElementById('btn-settings').addEventListener('click', openSettings);
    document.getElementById('btn-close-settings').addEventListener('click', closeSettings);
    document.getElementById('btn-cancel-settings').addEventListener('click', closeSettings);
    document.getElementById('btn-save-settings').addEventListener('click', saveSettings);

    // 标签输入
    DOM.tagInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && DOM.tagInput.value.trim()) {
            addTag(DOM.tagInput.value.trim());
            DOM.tagInput.value = '';
        }
    });

    // 快捷键保存
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            saveCurrentNote();
        }
    });

    // 示例按钮
    document.querySelectorAll('.example-btn').forEach(btn => {
        btn.addEventListener('click', () => loadExample(btn.dataset.example));
    });
}

// 示例数据
const EXAMPLES = {
    meeting: {
        title: '产品需求评审会议记录',
        content: `会议时间：2024年1月15日 14:00-16:00
参会人员：产品经理、技术负责人、UI设计师、测试负责人

一、会议议题
本次会议主要讨论新版本用户中心模块的需求方案。

二、讨论内容
1. 用户信息展示优化
- 增加头像上传功能，支持裁剪
- 个人资料页面重新设计，采用卡片式布局
- 添加账号安全等级展示

2. 会员体系改版
- VIP等级从3级扩展到5级
- 每个等级增加专属权益说明
- 添加会员成长值进度条

3. 消息通知中心
- 整合站内信、系统通知、活动推送
- 支持消息分类筛选
- 添加消息免打扰设置

三、待办事项
- 产品经理：完善PRD文档，下周一前提交
- 设计师：出具UI设计初稿，下周三评审
- 技术：评估技术可行性，给出工期评估`
    },
    study: {
        title: 'JavaScript异步编程学习笔记',
        content: `## Promise 基础

Promise是ES6引入的异步编程解决方案，比传统的回调函数更加强大和优雅。

### 三种状态
- pending（进行中）
- fulfilled（已成功）
- rejected（已失败）

### 基本用法
const promise = new Promise((resolve, reject) => {
    // 异步操作
    if (success) {
        resolve(value);
    } else {
        reject(error);
    }
});

### 链式调用
Promise支持链式调用，通过.then()方法可以依次处理多个异步操作。

promise
    .then(result => { return nextPromise; })
    .then(result => { return anotherPromise; })
    .catch(error => { console.error(error); });

### async/await
ES2017引入的async/await是Promise的语法糖，让异步代码看起来像同步代码。

async function fetchData() {
    try {
        const response = await fetch(url);
        const data = await response.json();
        return data;
    } catch (error) {
        console.error(error);
    }
}`
    },
    idea: {
        title: '智能家居APP创意构想',
        content: `产品名称：HomeSync 智能家居管家

核心理念：让科技融入生活，让家更懂你

主要功能模块：

1. 场景联动
- 起床模式：窗帘自动打开，播放轻音乐
- 离家模式：关闭所有电器，开启安防
- 回家模式：提前开启空调，打开玄关灯

2. 语音控制
- 接入主流语音助手
- 支持自定义语音指令
- 多人声纹识别

3. 能耗管理
- 实时用电监测
- 智能节能建议
- 月度能耗报告

4. 安防监控
- 门窗传感器联动
- 异常入侵报警
- 远程查看监控

差异化优势：
- AI学习用户习惯，自动优化场景
- 跨品牌设备兼容
- 本地化处理，保护隐私`
    },
    travel: {
        title: '日本东京5日游攻略',
        content: `目的地：日本东京
出行时间：2024年4月（樱花季）
预算：人均15000元

Day 1 - 到达与浅草
- 上午：抵达成田机场，购买Suica卡
- 下午：浅草寺、仲见世商店街
- 晚上：隅田川畔赏夜景，尝试正宗拉面

Day 2 - 现代东京
- 上午：明治神宫，感受神社文化
- 下午：原宿竹下通、表参道购物
- 晚上：涩谷十字路口，Shibuya Sky观景

Day 3 - 富士山一日游
- 报名当地一日游团
- 河口湖温泉
- 富士山五合目打卡

Day 4 - 文化体验
- 上午：上野公园赏樱
- 下午：秋叶原动漫圣地巡礼
- 晚上：新宿歌舞伎町

Day 5 - 购物返程
- 银座购物
- 前往羽田机场
- 办理退税，返程

必备物品清单：
- 护照、签证
- 日元现金
- 转换插头
- 移动WiFi`
    }
};

function loadExample(type) {
    const example = EXAMPLES[type];
    if (!example) return;

    createNewNote();
    DOM.noteTitle.value = example.title;
    DOM.noteContent.value = example.content;
    showToast('info', '已加载示例', '点击 AI 按钮体验智能功能');
}

/**
 * 创建新笔记
 */
function createNewNote() {
    AppState.currentNote = {
        id: StorageService.generateUUID(),
        title: '',
        content: '',
        summary: '',
        tags: [],
        createdAt: new Date().toISOString()
    };

    DOM.noteTitle.value = '';
    DOM.noteContent.value = '';
    DOM.summaryPanel.classList.add('hidden');
    AppState.tags = [];
    renderTags();

    DOM.noteTitle.focus();
    showToast('info', '新建笔记', '开始编写新笔记');
}

/**
 * 保存当前笔记
 */
async function saveCurrentNote() {
    const title = DOM.noteTitle.value.trim();
    const content = DOM.noteContent.value.trim();

    if (!title) {
        showToast('warning', '请输入标题', '笔记标题不能为空');
        DOM.noteTitle.focus();
        return;
    }

    if (!AppState.currentNote) {
        AppState.currentNote = {
            id: StorageService.generateUUID(),
            createdAt: new Date().toISOString()
        };
    }

    AppState.currentNote.title = title;
    AppState.currentNote.content = content;
    AppState.currentNote.tags = [...AppState.tags];
    AppState.currentNote.summary = DOM.summaryContent.textContent || '';

    showLoading('正在保存...');

    const result = await StorageService.saveNote(AppState.currentNote);

    hideLoading();

    if (result.success) {
        showToast('success', '保存成功', result.cloudSync ? '已同步到云端' : '已保存到本地');
        await loadNotes();
    } else {
        showToast('error', '保存失败', '请稍后重试');
    }
}

/**
 * 加载笔记列表
 */
async function loadNotes() {
    AppState.notes = await StorageService.getNotes();
    renderNotesList();
}

/**
 * 渲染笔记列表
 */
function renderNotesList() {
    DOM.notesCount.textContent = `${AppState.notes.length} 篇`;

    if (AppState.notes.length === 0) {
        DOM.notesList.innerHTML = `
      <div class="text-center py-8 text-gray-400">
        <svg class="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
        </svg>
        <p class="text-sm">暂无笔记</p>
        <p class="text-xs mt-1">点击上方按钮创建</p>
      </div>
    `;
        return;
    }

    DOM.notesList.innerHTML = AppState.notes.map(note => `
    <div class="note-item ${AppState.currentNote?.id === note.id ? 'active' : ''}" data-id="${note.id}">
      <div class="flex items-start justify-between">
        <div class="flex-1 min-w-0">
          <div class="note-title">${escapeHtml(note.title || '无标题')}</div>
          <div class="note-date">${formatDate(note.updatedAt || note.createdAt)}</div>
          <div class="note-preview">${escapeHtml(note.content?.substring(0, 50) || '')}</div>
        </div>
        <button class="delete-btn p-1 text-gray-400 hover:text-red-500 transition-colors" onclick="event.stopPropagation(); deleteNote('${note.id}')">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
          </svg>
        </button>
      </div>
    </div>
  `).join('');

    // 绑定点击事件
    DOM.notesList.querySelectorAll('.note-item').forEach(item => {
        item.addEventListener('click', () => openNote(item.dataset.id));
    });
}

/**
 * 打开笔记
 */
async function openNote(id) {
    const note = await StorageService.getNote(id);

    if (!note) {
        showToast('error', '加载失败', '笔记不存在');
        return;
    }

    AppState.currentNote = note;
    DOM.noteTitle.value = note.title || '';
    DOM.noteContent.value = note.content || '';

    if (note.summary) {
        DOM.summaryContent.textContent = note.summary;
        DOM.summaryPanel.classList.remove('hidden');
    } else {
        DOM.summaryPanel.classList.add('hidden');
    }

    AppState.tags = note.tags || [];
    renderTags();

    renderNotesList();
}

/**
 * 删除笔记
 */
async function deleteNote(id) {
    if (!confirm('确定要删除这篇笔记吗？')) return;

    await StorageService.deleteNote(id);

    if (AppState.currentNote?.id === id) {
        createNewNote();
    }

    await loadNotes();
    showToast('success', '删除成功', '笔记已删除');
}

/**
 * AI 摘要
 */
async function handleAISummarize() {
    const content = DOM.noteContent.value.trim();

    if (!content) {
        showToast('warning', '内容为空', '请先输入笔记内容');
        return;
    }

    DOM.summaryContent.textContent = '';
    DOM.summaryPanel.classList.remove('hidden');

    await AIService.aiSummarize(
        content,
        (text) => {
            DOM.summaryContent.textContent += text;
        },
        () => {
            showToast('success', '摘要生成完成', '');
        },
        (error) => {
            showToast('error', '生成失败', error.message);
        }
    );
}

/**
 * AI 扩写
 */
async function handleAIExpand() {
    const content = DOM.noteContent.value.trim();

    if (!content) {
        showToast('warning', '内容为空', '请先输入笔记内容');
        return;
    }

    let expandedContent = '';

    await AIService.aiExpand(
        content,
        (text) => {
            expandedContent += text;
            DOM.noteContent.value = expandedContent;
        },
        () => {
            showToast('success', '扩写完成', '内容已更新');
        },
        (error) => {
            showToast('error', '扩写失败', error.message);
        }
    );
}

/**
 * AI 润色
 */
async function handleAIPolish() {
    const content = DOM.noteContent.value.trim();

    if (!content) {
        showToast('warning', '内容为空', '请先输入笔记内容');
        return;
    }

    let polishedContent = '';

    await AIService.aiPolish(
        content,
        (text) => {
            polishedContent += text;
            DOM.noteContent.value = polishedContent;
        },
        () => {
            showToast('success', '润色完成', '内容已更新');
        },
        (error) => {
            showToast('error', '润色失败', error.message);
        }
    );
}

/**
 * 添加标签
 */
function addTag(tag) {
    if (!AppState.tags.includes(tag)) {
        AppState.tags.push(tag);
        renderTags();
    }
}

/**
 * 移除标签
 */
function removeTag(tag) {
    AppState.tags = AppState.tags.filter(t => t !== tag);
    renderTags();
}

/**
 * 渲染标签
 */
function renderTags() {
    DOM.tagsContainer.innerHTML = AppState.tags.map(tag => `
    <span class="tag">
      ${escapeHtml(tag)}
      <span class="remove-tag" onclick="removeTag('${escapeHtml(tag)}')">&times;</span>
    </span>
  `).join('');
}

/**
 * 打开设置弹窗
 */
function openSettings() {
    const config = AIService.getModelConfig() || {};
    document.getElementById('api-url').value = config.apiUrl || '';
    document.getElementById('api-key').value = config.apiKey || '';
    document.getElementById('model-name').value = config.modelName || '';
    DOM.settingsModal.classList.add('show');
}

/**
 * 关闭设置弹窗
 */
function closeSettings() {
    DOM.settingsModal.classList.remove('show');
}

/**
 * 保存设置
 */
function saveSettings() {
    const config = {
        apiUrl: document.getElementById('api-url').value.trim(),
        apiKey: document.getElementById('api-key').value.trim(),
        modelName: document.getElementById('model-name').value.trim()
    };

    if (!config.apiUrl || !config.apiKey || !config.modelName) {
        showToast('warning', '配置不完整', '请填写所有字段');
        return;
    }

    AIService.saveModelConfig(config);
    closeSettings();
    showToast('success', '配置已保存', 'AI 模型配置成功');
}

/**
 * 显示加载遮罩
 */
function showLoading(text = 'AI 正在思考中...') {
    DOM.loadingText.textContent = text;
    DOM.loadingOverlay.classList.add('show');
    AppState.isLoading = true;
}

/**
 * 隐藏加载遮罩
 */
function hideLoading() {
    DOM.loadingOverlay.classList.remove('show');
    AppState.isLoading = false;
}

/**
 * 显示 Toast 通知
 */
function showToast(type, title, message) {
    const iconColors = {
        success: 'bg-gradient-to-r from-green-500 to-emerald-500',
        error: 'bg-gradient-to-r from-red-500 to-rose-500',
        warning: 'bg-gradient-to-r from-amber-500 to-orange-500',
        info: 'bg-gradient-to-r from-blue-500 to-indigo-500'
    };

    const icons = {
        success: '<svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>',
        error: '<svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>',
        warning: '<svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>',
        info: '<svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>'
    };

    document.getElementById('toast-icon').className = `w-8 h-8 rounded-full flex items-center justify-center ${iconColors[type]}`;
    document.getElementById('toast-icon').innerHTML = icons[type];
    document.getElementById('toast-title').textContent = title;
    document.getElementById('toast-message').textContent = message;

    DOM.toast.classList.add('show');

    setTimeout(() => {
        DOM.toast.classList.remove('show');
    }, 3000);
}

/**
 * HTML 转义
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * 格式化日期
 */
function formatDate(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;

    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)} 天前`;

    return date.toLocaleDateString('zh-CN');
}

/**
 * 应用初始化
 */
async function init() {
    initDOM();
    initEvents();

    // 加载笔记列表
    await loadNotes();

    // 初始化 AI 配置（从远程获取或使用本地缓存）
    const config = await AIService.initConfig();
    if (!config) {
        // 只有在远程配置获取失败且没有本地配置时才提示用户
        setTimeout(() => {
            openSettings();
            showToast('info', '欢迎使用', '请配置 AI 模型');
        }, 500);
    }

    // 创建新笔记
    createNewNote();
}

// 全局函数暴露
window.removeTag = removeTag;
window.deleteNote = deleteNote;

// 启动应用
document.addEventListener('DOMContentLoaded', init);
