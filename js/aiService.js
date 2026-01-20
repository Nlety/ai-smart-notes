/**
 * AI 服务 - OpenAI API 集成
 * AI Smart Notes 专用
 */

// 配置存储键
const CONFIG_KEY = 'ai_notes_config';
const REMOTE_CONFIG_URL = 'https://ai-pages.dc616fa1.er.aliyun-esa.net/api/storage?key=config';
const DECRYPT_KEY = 'shfn73fnein348un';

/**
 * 使用 CryptoJS RC4 解密配置
 */
function decryptConfig(encryptedValue) {
    try {
        // 使用 CryptoJS RC4 解密
        const decrypted = CryptoJS.RC4.decrypt(encryptedValue, DECRYPT_KEY).toString(CryptoJS.enc.Utf8);
        if (!decrypted) return null;

        const config = JSON.parse(decrypted);
        // 使用指定的模型名
        config.modelName = 'GLM-4-Flash';
        return config;
    } catch (e) {
        console.error('Decrypt error:', e);
        return null;
    }
}

/**
 * 从远程获取配置
 */
async function fetchRemoteConfig() {
    try {
        const response = await fetch(REMOTE_CONFIG_URL);
        if (!response.ok) return null;

        const data = await response.json();
        if (data && data.value) {
            const config = decryptConfig(data.value);
            if (config && config.apiUrl && config.apiKey) {
                // 缓存到本地
                localStorage.setItem(CONFIG_KEY + '_remote', JSON.stringify(config));
                return config;
            }
        }
        return null;
    } catch (e) {
        console.error('Fetch remote config error:', e);
        return null;
    }
}

/**
 * 获取模型配置
 */
function getModelConfig() {
    try {
        // 优先使用用户配置
        const userConfig = localStorage.getItem(CONFIG_KEY);
        if (userConfig) {
            const parsed = JSON.parse(userConfig);
            if (parsed && parsed.apiUrl && parsed.apiKey && parsed.modelName) {
                return parsed;
            }
        }
        // 其次使用缓存的远程配置
        const remoteConfig = localStorage.getItem(CONFIG_KEY + '_remote');
        if (remoteConfig) {
            return JSON.parse(remoteConfig);
        }
        return null;
    } catch (e) {
        return null;
    }
}

/**
 * 保存模型配置
 */
function saveModelConfig(config) {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

/**
 * 初始化配置（应用启动时调用）
 */
async function initConfig() {
    // 检查是否已有配置
    const existingConfig = getModelConfig();
    if (existingConfig) {
        return existingConfig;
    }

    // 尝试从远程获取
    const remoteConfig = await fetchRemoteConfig();
    return remoteConfig;
}

/**
 * 发送流式请求
 */
async function streamChat(prompt, onMessage, onComplete, onError) {
    let config = getModelConfig();

    // 如果没有配置，尝试远程获取
    if (!config || !config.apiUrl || !config.apiKey || !config.modelName) {
        config = await fetchRemoteConfig();
    }

    if (!config || !config.apiUrl || !config.apiKey || !config.modelName) {
        onError(new Error('请先配置模型设置'));
        return { abort: () => { } };
    }

    const controller = new AbortController();
    let isAborted = false;

    try {
        const response = await fetch(`${config.apiUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.apiKey}`
            },
            body: JSON.stringify({
                model: config.modelName,
                messages: [
                    { role: 'system', content: '你是一个专业的写作助手，擅长帮助用户整理和优化笔记内容。请用中文回答。' },
                    { role: 'user', content: prompt }
                ],
                stream: true,
                temperature: 0.7
            }),
            signal: controller.signal
        });

        if (!response.ok) {
            if (response.status === 401) {
                throw new Error('API Key 无效，请检查配置');
            } else if (response.status === 429) {
                throw new Error('请求过于频繁，请稍后再试');
            } else {
                throw new Error(`请求失败: ${response.status}`);
            }
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();

            if (done) {
                onComplete();
                break;
            }

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6).trim();

                    if (data === '[DONE]') {
                        onComplete();
                        return;
                    }

                    try {
                        const json = JSON.parse(data);
                        const content = json.choices?.[0]?.delta?.content;
                        if (content) {
                            onMessage(content);
                        }
                    } catch (e) {
                        // 忽略解析错误
                    }
                }
            }
        }
    } catch (error) {
        if (!isAborted && error.name !== 'AbortError') {
            onError(error);
        }
    }

    return {
        abort: () => {
            isAborted = true;
            controller.abort();
        }
    };
}

/**
 * AI 摘要
 */
async function aiSummarize(content, onMessage, onComplete, onError) {
    const prompt = `请为以下笔记内容生成一个简洁的摘要，控制在100字以内：\n\n${content}\n\n请直接输出摘要内容，不要包含"摘要："等前缀。`;
    return streamChat(prompt, onMessage, onComplete, onError);
}

/**
 * AI 扩写
 */
async function aiExpand(content, onMessage, onComplete, onError) {
    const prompt = `请帮我扩展以下内容，使其更加丰富和详细。保持原有的主题和观点，添加更多细节、例子或解释：\n\n${content}\n\n请直接输出扩展后的内容。`;
    return streamChat(prompt, onMessage, onComplete, onError);
}

/**
 * AI 润色
 */
async function aiPolish(content, onMessage, onComplete, onError) {
    const prompt = `请帮我润色以下内容，优化文字表达，使其更加流畅、专业。保持原意不变：\n\n${content}\n\n请直接输出润色后的内容。`;
    return streamChat(prompt, onMessage, onComplete, onError);
}

/**
 * AI 标签建议
 */
async function aiSuggestTags(content, onComplete, onError) {
    let config = getModelConfig();
    if (!config) config = await fetchRemoteConfig();

    if (!config || !config.apiUrl || !config.apiKey || !config.modelName) {
        onError(new Error('请先配置模型设置'));
        return;
    }

    try {
        const response = await fetch(`${config.apiUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.apiKey}`
            },
            body: JSON.stringify({
                model: config.modelName,
                messages: [
                    { role: 'system', content: '你是一个标签生成专家，请根据内容生成3-5个相关标签。' },
                    { role: 'user', content: `请为以下内容生成3-5个简短的标签，每个标签2-4个字，用逗号分隔：\n\n${content}` }
                ],
                stream: false,
                temperature: 0.5
            })
        });

        if (!response.ok) {
            throw new Error(`请求失败: ${response.status}`);
        }

        const data = await response.json();
        const tagsText = data.choices?.[0]?.message?.content || '';
        const tags = tagsText.split(/[,，]/).map(t => t.trim()).filter(t => t);
        onComplete(tags);
    } catch (error) {
        onError(error);
    }
}

/**
 * 检查是否有可用配置
 */
async function hasAvailableConfig() {
    const config = getModelConfig();
    if (config && config.apiUrl && config.apiKey) return true;

    const remoteConfig = await fetchRemoteConfig();
    return !!(remoteConfig && remoteConfig.apiUrl && remoteConfig.apiKey);
}

// 导出到全局
window.AIService = {
    getModelConfig,
    saveModelConfig,
    initConfig,
    hasAvailableConfig,
    streamChat,
    aiSummarize,
    aiExpand,
    aiPolish,
    aiSuggestTags
};
