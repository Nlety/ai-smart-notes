# AI 智能笔记 (AI Smart Notes)

本项目由阿里云ESA提供加速、计算和保护

<img src="https://img.alicdn.com/imgextra/i3/O1CN01H1UU3i1Cti9lYtFrs_!!6000000000139-2-tps-7534-844.png" width="50%" />

---

## 项目简介

AI 智能笔记是一款基于人工智能的笔记应用，帮助用户更高效地记录、整理和优化笔记内容。

## 核心功能

- ✨ **AI 摘要** - 自动生成笔记摘要
- 📝 **内容扩写** - 将简短文字扩展为完整内容
- ✍️ **智能润色** - 优化文字表达
- 🏷️ **标签建议** - AI 自动推荐标签
- ☁️ **云端同步** - EdgeKV 持久化存储

## 技术栈

- HTML5 + Tailwind CSS
- 原生 JavaScript
- OpenAI API (流式响应)
- 阿里云 ESA EdgeKV

## 本地运行

直接用浏览器打开 `index.html` 即可：

```
file:///d:/WorkSpace/Nodejs/esa-pages/ai-smart-notes/index.html
```

首次使用需要配置 AI 模型（点击右上角设置图标）。

## 部署到 ESA

1. 在 ESA 控制台创建 EdgeKV Namespace: `ai_notes`
2. 上传 `edge-functions/notes-storage.js` 作为边缘函数
3. 上传静态资源文件
4. 配置路由规则

## 项目结构

```
ai-smart-notes/
├── index.html
├── esa.jsonc
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── aiService.js
│   ├── storageService.js
│   └── app.js
└── edge-functions/
    └── notes-storage.js
```
