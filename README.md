# AI词汇学习助手插件

一个强大的AI助手插件，支持从文本输入或词汇列表截图中提取词汇，获取其准确的中英文释义，并生成中译英和英译中填空练习表格，最终输出为PDF格式。

## 功能特性

- 📝 **文本直接输入**：支持从英文单词字符串或段落中直接提取词汇（推荐使用）
- 📊 **OCR文本提取**：从词汇列表截图中智能识别并提取英文词汇（兼容旧功能，作为备用）
- 🌐 **中英文释义查询**：获取词汇的准确中英文解释和发音
- 📝 **智能表格生成**：
  - 中译英填空练习表格（如图二所示）
  - 英译中填空练习表格（如图三所示）
- 📄 **PDF文档输出**：将练习表格导出为格式化的PDF文件
- 💾 **缓存优化**：缓存已查询的词汇信息，提高重复查询效率
- 🔧 **灵活配置**：支持自定义排序、输出格式和PDF样式

## 项目结构

```
├── src/                # 源代码目录
│   ├── app.js          # 主应用模块
│   ├── vocabulary-plugin.js    # 插件主类
│   ├── services/               # 服务模块目录
│   │   ├── cache-service.js    # 缓存服务模块
│   │   ├── ocr-service.js      # OCR服务模块（备用）
│   │   ├── pdf-generator.js    # PDF生成模块
│   │   ├── table-generator.js  # 表格生成模块
│   │   └── translation-service.js # 翻译服务模块
│   └── utils/                  # 工具类目录
│       └── vocabulary-utils.js # 词汇处理工具类
├── examples/           # 示例代码
│   ├── text-input-example.js   # 文本输入使用示例
│   └── usage-example.js        # 兼容使用示例
├── test/               # 测试代码
│   ├── functionality-test.js   # 功能测试
│   ├── simple-validation.js    # 简单验证
│   └── text-input-test.js      # 文本输入测试
├── test-data/          # 测试数据
├── output/             # 输出目录
├── temp/               # 临时目录
├── config.js           # 配置文件
├── package.json        # 项目配置
└── README.md           # 项目文档
```

## 安装指南

### 环境要求

- Node.js 14.x 或更高版本
- npm 6.x 或更高版本

### 安装步骤

1. 克隆或下载项目到本地

2. 安装依赖包

```bash
npm install
```

3. 配置API密钥

创建 `.env` 文件并配置必要的API密钥：

```
# 翻译API配置
TRANSLATION_API_KEY=your_translation_api_key

# OCR服务配置（如使用第三方OCR服务）
OCR_API_KEY=your_ocr_api_key
```

## 使用方法

### 文本输入使用（推荐）

```javascript
const { createPlugin } = require('./index');

// 创建助手实例，配置文本处理选项
const assistant = createPlugin({
  textProcessing: {
    splitMethod: 'line',      // 按行分割文本
    removePunctuation: true,  // 移除标点符号
    preserveCase: false,      // 转换为小写
    removeDuplicates: true    // 移除重复词汇
  }
});

// 从文本中提取词汇并生成PDF
async function processVocabularyText() {
  const vocabularyText = `exceedingly
harmonious
sorrow
somewhat
forehead
crease
concentration`;
  
  try {
    // 完整处理流程：从文本到PDF
    const result = await assistant.processFromTextToPDF(vocabularyText, {
      sortBy: 'alphabetical',
      generateChineseToEnglish: true,
      generateEnglishToChinese: true,
      pdf: {
        title: '我的词汇练习',
        includePhonetic: true
      }
    });
    
    console.log('词汇数量:', result.wordCount);
    console.log('PDF文件生成完成:', result.pdfPaths);
  } catch (error) {
    console.error('处理失败:', error);
  }
}

processVocabularyText();
```

### 基本使用（图片输入 - 兼容旧功能）

```javascript
const { createPlugin } = require('./index');

// 创建助手实例
const assistant = createPlugin();

// 处理图片并生成PDF（兼容旧功能）
async function main() {
  const result = await assistant.processImage('path/to/vocabulary-image.jpg', {
    sortBy: 'alphabetical',
    generateChineseToEnglish: true,
    generateEnglishToChinese: true
  });
  
  console.log('PDF文件生成完成:', result.pdfPaths);
}

main();
```

### 详细示例

请查看 `examples/usage-example.js` 文件，其中包含了以下示例：

1. **从图片提取词汇并生成练习**
2. **完整处理流程（从图片到PDF）**
3. **使用自定义词汇列表**

运行示例：

```bash
node examples/usage-example.js
```

## API 文档

### VocabularyPlugin 类

#### 构造函数

```javascript
const { VocabularyPlugin } = require('./index');
const assistant = new VocabularyPlugin(options);

// 或使用工厂函数（推荐）
const { createPlugin } = require('./index');
const assistant = createPlugin(options);
```

**参数:**
- `options` (Object): 配置选项
  - `textProcessing` (Object): 文本处理配置
    - `splitMethod` (String): 文本分割方式 ('line' 或 'space')
    - `removePunctuation` (Boolean): 是否移除标点符号
    - `preserveCase` (Boolean): 是否保留大小写
    - `removeDuplicates` (Boolean): 是否移除重复词汇
  - `pdf` (Object): PDF配置
  - `logging` (Object): 日志配置

#### extractFromText 方法

从文本中直接提取词汇（主要功能）

```javascript
const words = await assistant.extractFromText(text);
```

**参数:**
- `text` (String): 包含词汇的文本

**返回值:**
- `Promise<string[]>`: 提取的词汇数组

#### extractFromImage 方法

从图片提取词汇（兼容旧功能，作为备用）

```javascript
const words = await assistant.extractFromImage(imagePath);
```

**参数:**
- `imagePath` (String): 图片文件路径

**返回值:**
- `Promise<string[]>`: 提取的词汇数组

#### processVocabulary 方法

统一处理接口：从文本或图片处理词汇

```javascript
const result = await assistant.processVocabulary(input, options);
```

**参数:**
- `input` (String|Object): 输入内容
  - 字符串：直接当作文本处理
  - 对象：`{ type: 'text'|'image', content: string }`
- `options` (Object): 处理选项

**返回值:**
- `Promise<Object>`: 包含词汇列表、释义和统计信息的对象

#### processFromTextToPDF 方法

完整处理流程：从文本到PDF

```javascript
const result = await assistant.processFromTextToPDF(text, options);
```

**参数:**
- `text` (String): 包含词汇的文本
- `options` (Object): 处理选项

**返回值:**
- `Promise<Object>`: 包含词汇数量和PDF文件路径的对象

#### generateChineseToEnglishPDF 方法

生成中译英填空练习PDF

```javascript
const pdfPath = await assistant.generateChineseToEnglishPDF(vocabularyItems, outputPath);
```

**参数:**
- `vocabularyItems` (Array): 词汇项数组
- `outputPath` (String): PDF输出路径

**返回值:**
- `Promise<string>`: 生成的PDF文件路径

#### generateEnglishToChinesePDF 方法

生成英译中填空练习PDF

```javascript
const pdfPath = await assistant.generateEnglishToChinesePDF(vocabularyItems, outputPath);
```

**参数:**
- `vocabularyItems` (Array): 词汇项数组
- `outputPath` (String): PDF输出路径

**返回值:**
- `Promise<string>`: 生成的PDF文件路径

## 配置选项

### PDF 配置

```javascript
const options = {
  pdf: {
    outputDirectory: './output',  // 输出目录
    pageSize: 'A4',              // 页面大小
    fontSize: 12,                // 字体大小
    headerText: '词汇学习',       // 页眉文本
    footerText: 'AI助手生成',      // 页脚文本
    title: '词汇练习表格',         // 表格标题
    includePhonetic: true,       // 是否包含音标
    includeExample: false        // 是否包含例句
  }
};
```

### 排序配置

```javascript
const options = {
  sortBy: 'alphabetical',  // 排序方式: 'alphabetical'(字母顺序), 'length'(长度), 'random'(随机)
  sortOrder: 'asc'         // 排序顺序: 'asc'(升序), 'desc'(降序)
};
```

## 常见问题

1. **OCR识别不准确怎么办？**
   - 确保图片清晰，词汇排列整齐
   - 可以尝试调整图片亮度和对比度
   - 对于复杂布局，可能需要手动校对部分词汇

2. **翻译质量如何？**
   - 系统使用高质量翻译API
   - 对于专业术语，建议手动验证
   - 可以通过配置使用不同的翻译服务

3. **如何自定义PDF样式？**
   - 通过PDF配置选项调整样式
   - 对于高级定制，可以修改 `src/pdf-exporter.js`

## 开发与贡献

### 开发环境设置

```bash
# 安装开发依赖
npm install --save-dev

# 运行测试
npm test
```

### 贡献指南

1. Fork 项目仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add some amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 开启 Pull Request

## 许可证

MIT License

## 联系方式

如有问题或建议，请通过以下方式联系我们：

- 项目邮箱: [support@example.com]
- GitHub Issues: [https://github.com/example/vocabulary-assistant/issues]
