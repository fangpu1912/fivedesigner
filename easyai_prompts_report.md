# EasyAI 项目系统提示词提取报告

## 项目信息
- **项目名称**: EasyAI
- **来源路径**: `E:\easyai`
- **提取日期**: 2026-05-18
- **重要说明**: 由于提取的是编译后的代码（dist/.output 目录），原始的系统提示词可能在源代码中。本报告包含从编译代码中提取的所有提示词相关信息。

---

## 一、工作流模板默认提示词

### 1. 编辑图片模板
```
默认提示词: "把图片中人物转换成吉卜力风格"
模型: gpt-image-1
```

### 2. 文生3D模型模板
```
默认提示词: "一辆精致的卡车"
模型版本: 3D文生3D图v2.5
```

### 3. 图生3D模型模板
```
模型版本: 3D图生3D图v2.5
```

### 4. 多视图生3D模型模板
```
模型版本: 3D多视图生3D图v2.5
```

### 5. 文生图模板
```
默认提示词: "画一个可爱的小女孩"
模型: gpt-image-1
生成数量: 2
```

---

## 二、界面提示词配置项

### 全局LLM配置

| 配置项 | 标签 | 占位符/说明 | 上下文 |
|--------|------|-------------|--------|
| systemPrompt | 系统提示词 | - | Agent节点配置 |
| userPrompt | 用户提示词 | - | Agent节点配置 |
| defaultPresetPrompt | 默认预设提示词 | "请输入默认预设提示词" | 全局LLM配置 |
| summaryTitlePrompt | 会话标题总结提示词 | "未设置时使用系统默认提示词（会自动要求标题前加最贴切 emoji）" | 全局LLM配置 |
| errorHandlingPrompt | 错误处理预设提示词 | "将错误信息转换为用户友好的信息，用中文描述" | 全局LLM配置 |
| chatSystemPromptHidden | 隐藏系统提示词 | - | 全局LLM配置 |

### 图像生成配置

| 配置项 | 标签 | 上下文 |
|--------|------|--------|
| positive | 正向提示词 | 图像生成 |
| negative_prompt | 负向提示词 | 图像生成 |

---

## 三、支持的AI能力类型

| 类型 | 标签 | 颜色标识 |
|------|------|----------|
| text_generate | 文本生成 | blue |
| text_embedding | 文本嵌入 | geekblue |
| image_generate | 图像生成 | purple |
| image_edit | 图像编辑 | pink |
| image_analysis | 图像分析 | cyan |
| video_understanding | 视频理解 | cyan |
| audio_understanding | 音频理解 | orange |
| omni | 全能 | purple |
| tools_call | 工具调用 | green |
| video_generate | 视频生成 | red |
| image_to_video | 图生视频 | magenta |
| video_edit | 视频编辑 | volcano |
| audio_generate | 音频生成 | orange |
| digital_human_generate | 数字人生成 | gold |
| text_to_model | 文生模型 | lime |
| text_to_speech | 文本转语音 | geekblue |
| image_to_model | 图生模型 | cyan |
| multiview_to_model | 多视图生模型 | blue |

---

## 四、错误处理关键词

### 重试允许关键词
- temporary unavailable
- upstream timeout

### 重试拒绝关键词
- content_policy_violation
- invalid image format

### 自动禁用关键词
- invalid api key
- insufficient balance

### 优先级降低关键词
- upstream timeout
- service unavailable

---

## 五、工作流节点类型

1. **Start** - 开始节点
2. **End** - 结束节点
3. **Task** - 任务节点
4. **Agent** - 智能体节点
5. **DrawApp** - 绘图应用节点
6. **ComponentInput** - 组件输入节点
7. **OpenAIImage** - OpenAI图像节点

---

## 六、输入组件类型

| 组件ID | 组件名称 |
|--------|----------|
| ImageUploadAuto | 上传图片 |
| Positive | 正向提示词 |
| PositiveTemplate | 正向提示词模板 |
| MaskEditor | 遮罩编辑器 |
| SwapBgEditor | 背景替换编辑器 |
| ImageGroupEditor | 图片组编辑器 |
| Seed | 种子 |
| AdvanceSeed | 高级种子 |
| ImageSelectPreview | 图片选择预览 |
| MultiSourceImageUploadAuto | 多源图片上传 |
| FirstLastFrameUpload | 首尾帧上传 |
| FourViewImageUpload | 四视图上传 |
| OmniPanel | 全能面板 |
| SmartMultiFramePanel | 智能多帧面板 |

---

## 七、建议的完整提示词来源

由于当前提取的是编译后的代码，建议从以下位置获取完整的系统提示词：

### 1. 原始源代码仓库
- **文件类型**: `*.ts`, `*.tsx`, `*.js`, `*.vue`
- **搜索关键词**: 
  - `systemPrompt`
  - `system_prompt`
  - `prompt`
  - `instruction`
  - `角色`
  - `提示词`
  - `你是一个`
  - `请扮演`

### 2. 数据库或配置文件
- **文件类型**: `*.json`, `*.yaml`, `*.yml`, `*.sql`
- **说明**: 可能包含预设提示词模板

### 3. Agent配置
- **说明**: 智能体的系统提示词通常存储在数据库中

### 4. 可能包含提示词的文件路径
```
E:\easyai\extracted\server\app\dist\2.js      (工作流模板)
E:\easyai\extracted\server\app\dist\main.js   (主应用代码)
E:\easyai\extracted\web\app\.output\public\_nuxt\*.js  (前端编译代码)
```

---

## 八、提取限制说明

1. **编译代码限制**: 当前提取的是编译后的代码，变量名被压缩，字符串可能被混淆
2. **动态提示词**: 部分提示词可能是动态从数据库加载的，不会在代码中体现
3. **用户自定义**: 用户创建的Agent提示词存储在数据库中，无法从代码提取
4. **配置文件**: 部分提示词可能在环境变量或配置文件中

---

## 九、下一步建议

如需获取完整的系统提示词，建议：

1. **获取源代码**: 联系项目维护者获取原始源代码仓库
2. **数据库导出**: 导出数据库中 `agents`、`prompts`、`templates` 等相关表
3. **配置文件检查**: 检查 `.env`、`.json`、`.yaml` 等配置文件
4. **运行时抓取**: 在应用运行时通过网络抓包或日志记录获取实际发送的提示词
