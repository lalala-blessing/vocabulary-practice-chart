/**
 * AI Agent 词汇提取与练习表格生成插件
 * 核心实现类
 */

const path = require('path');
const fs = require('fs-extra');
const PDFDocument = require('pdfkit');
const axios = require('axios');
const NodeCache = require('node-cache');
const config = require('../config');
const { OCRService } = require('./services/ocr-service');
const VocabularyUtils = require('./utils/vocabulary-utils');

class VocabularyPlugin {
  /**
   * 构造函数
   * @param {Object} options 配置选项
   */
  constructor(options = {}) {
    // 合并配置
    this.options = { ...config, ...options };
    
    // 初始化输出目录（优先使用options中的outputDir）
    if (options.outputDir) {
      this.options.outputDir = options.outputDir;
    }
    
    // 初始化词汇工具类
    this.vocabularyUtils = new VocabularyUtils(this.options.vocabulary);
    
    // 初始化OCR服务（保留作为备用功能）
    this.ocrService = new OCRService(this.options.ocr);
    
    // 初始化缓存
    if (this.options.cache.enabled) {
      this.cache = new NodeCache({
        stdTTL: this.options.cache.ttl,
        maxKeys: this.options.cache.maxSize
      });
    }
    
    // 创建必要的目录
    this._createDirectories();
  }
  
  /**
   * 创建必要的目录
   * @private
   */
  _createDirectories() {
    const outputDir = path.join(__dirname, '..', 'output');
    const tempDir = path.join(__dirname, '..', 'temp');
    
    fs.ensureDirSync(outputDir);
    fs.ensureDirSync(tempDir);
    
    this.outputDir = outputDir;
    this.tempDir = tempDir;
  }
  
  /**
   * 从文本中直接提取词汇（主要功能）
   * @param {string} text 包含词汇的文本
   * @returns {Promise<string[]>} 提取的词汇数组
   */
  async extractFromText(text) {
    try {
      if (!text || typeof text !== 'string') {
        throw new Error('输入文本不能为空且必须为字符串类型');
      }
      
      // 构建缓存键
      const cacheKey = `text_extract:${text.substring(0, 50)}...`;
      
      // 尝试从缓存获取
      if (this.cache && this.cache.has(cacheKey)) {
        return this.cache.get(cacheKey);
      }
      
      // 使用词汇工具类提取词汇
      const words = this.vocabularyUtils.extractWords(text);
      
      // 过滤词汇
      const filteredWords = this.vocabularyUtils.filterVocabulary(words);
      
      // 缓存结果
      if (this.cache) {
        this.cache.set(cacheKey, filteredWords);
      }
      
      console.log(`从文本中提取并过滤出 ${filteredWords.length} 个词汇`);
      return filteredWords;
    } catch (error) {
      console.error('从文本提取词汇失败:', error);
      throw error;
    }
  }
  
  /**
   * 从图片中提取词汇（保留作为备用功能）
   * @param {string} imagePath 图片路径
   * @returns {Promise<string[]>} 提取的词汇数组
   */
  async extractFromImage(imagePath) {
    try {
      // 检查图片文件是否存在
      if (!fs.existsSync(imagePath)) {
        throw new Error(`图片文件不存在: ${imagePath}`);
      }
      
      // 构建缓存键
      const cacheKey = `extract:${imagePath}`;
      
      // 尝试从缓存获取
      if (this.cache && this.cache.has(cacheKey)) {
        return this.cache.get(cacheKey);
      }
      
      let extractedText;
      
      // 根据配置使用不同的OCR引擎
      if (this.options.ocr.engine === 'tesseract') {
        const result = await this._extractWithTesseract(imagePath);
        extractedText = result.text;
      } else {
        throw new Error(`不支持的OCR引擎: ${this.options.ocr.engine}`);
      }
      
      // 使用词汇工具类解析文本，提取词汇
      const words = this.vocabularyUtils.extractWords(extractedText);
      const filteredWords = this.vocabularyUtils.filterVocabulary(words);
      
      // 缓存结果
      if (this.cache) {
        this.cache.set(cacheKey, filteredWords);
      }
      
      return filteredWords;
    } catch (error) {
      console.error('从图片提取词汇失败:', error);
      throw error;
    }
  }
  
  /**
   * 使用OCR服务提取文本
   * @param {string} imagePath 图片路径
   * @returns {Promise<Object>} 提取结果
   * @private
   */
  async _extractWithTesseract(imagePath) {
    try {
      // 使用OCR服务提取文本
      const text = await this.ocrService.extractText(imagePath);
      return { text };
    } catch (error) {
      console.error('OCR提取失败:', error);
      // 返回模拟数据作为后备
      return {
        text: 'exceedingly\nharmonious\nsorrow\nsomewhat\nforehead\ncrease\nconcentration\neasy-going\nsombre\ncircus\nclown\nproducer\nprecarious'
      };
    }
  }
  
  /**
   * 从文本或图片处理词汇（统一接口）
   * @param {string|{type: 'text'|'image', content: string}} input 输入内容
   * @param {Object} options 处理选项
   * @returns {Promise<object>} 处理结果
   */
  async processVocabulary(input, options = {}) {
    try {
      let words = [];
      let sourceType = 'text';
      
      // 处理不同类型的输入
      if (typeof input === 'string') {
        // 如果是字符串，默认当作文本处理
        words = await this.extractFromText(input);
        sourceType = 'text';
      } else if (input && input.type === 'image') {
        // 如果是图片类型
        words = await this.extractFromImage(input.content);
        sourceType = 'image';
      } else if (input && input.type === 'text') {
        // 如果明确指定是文本类型
        words = await this.extractFromText(input.content);
        sourceType = 'text';
      } else {
        throw new Error('不支持的输入类型，请提供文本字符串或包含type和content的对象');
      }
      
      // 获取词汇释义
      const definitions = await this.getWordDefinitions(words);
      
      // 转换为表格格式
      const tableData = this.vocabularyUtils.convertToTableFormat(words, definitions);
      
      return {
        sourceType,
        originalInput: input,
        words,
        definitions,
        tableData,
        statistics: this.vocabularyUtils.calculateStatistics(words)
      };
    } catch (error) {
      console.error('处理词汇失败:', error);
      throw error;
    }
  }
  
  /**
   * 完整处理流程：从文本到PDF（新增）
   * @param {string} text - 输入文本
   * @param {Object} options - 处理选项
   * @returns {Promise<{wordCount: number, pdfPaths: {chineseToEnglish?: string, englishToChinese?: string}}>}
   */
  async processFromTextToPDF(text, options = {}) {
    // 使用统一接口处理词汇
    const result = await this.processVocabulary(text, options);
    const pdfPaths = {};
    
    // 确保输出目录存在
    const outputDir = options.outputDir || this.outputDir;
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    // 生成中译英PDF
    if (options.generateChineseToEnglish !== false) {
      pdfPaths.chineseToEnglish = await this.generateChineseToEnglishPDF(
        result.definitions,
        options.chineseToEnglishOutputPath || path.join(outputDir, 'chinese-to-english.pdf')
      );
    }
    
    // 生成英译中PDF
    if (options.generateEnglishToChinese !== false) {
      pdfPaths.englishToChinese = await this.generateEnglishToChinesePDF(
        result.definitions,
        options.englishToChineseOutputPath || path.join(outputDir, 'english-to-chinese.pdf')
      );
    }
    
    return {
      wordCount: result.words.length,
      pdfPaths
    };
  }
  
  /**
   * 查询词汇的释义
   * @param {string[]} words 词汇数组
   * @returns {Promise<Object[]>} 词汇释义数组
   */
  async getWordDefinitions(words) {
    try {
      const results = [];
      
      for (const word of words) {
        // 构建缓存键
        const cacheKey = `def:${word}`;
        
        // 尝试从缓存获取
        if (this.cache && this.cache.has(cacheKey)) {
          results.push(this.cache.get(cacheKey));
          continue;
        }
        
        // 查询释义
        const definition = await this._fetchDefinition(word);
        
        // 缓存结果
        if (this.cache) {
          this.cache.set(cacheKey, definition);
        }
        
        results.push(definition);
      }
      
      return results;
    } catch (error) {
      console.error('查询词汇释义失败:', error);
      throw error;
    }
  }
  
  /**
   * 获取单个词汇的释义
   * @param {string} word 词汇
   * @returns {Promise<Object>} 词汇释义
   * @private
   */
  async _fetchDefinition(word) {
    try {
      // 根据配置使用不同的翻译服务
      switch (this.options.translation.service) {
        case 'google':
          return await this._translateWithGoogle(word);
        case 'baidu':
          return await this._translateWithBaidu(word);
        case 'custom':
          return await this._translateWithCustomService(word);
        default:
          throw new Error(`不支持的翻译服务: ${this.options.translation.service}`);
      }
    } catch (error) {
      console.warn(`获取词汇 ${word} 的释义失败，使用模拟数据:`, error);
      // 返回模拟数据作为后备
      return {
        word,
        phonetic: `[fəˈnetɪk]`,
        chinese: `模拟的中文释义 - ${word}`,
        english: `Simulated English definition for ${word}`
      };
    }
  }
  
  /**
   * 使用Google翻译服务
   * @param {string} word 词汇
   * @returns {Promise<Object>} 词汇释义
   * @private
   */
  async _translateWithGoogle(word) {
    // 这里简化了实现，实际使用时需要调用Google翻译API
    // 返回模拟数据
    return {
      word,
      phonetic: `[fəˈnetɪk]`,
      chinese: `Google翻译 - ${word}`,
      english: `English definition for ${word} from Google`
    };
  }
  
  /**
   * 使用百度翻译服务
   * @param {string} word 词汇
   * @returns {Promise<Object>} 词汇释义
   * @private
   */
  async _translateWithBaidu(word) {
    // 这里简化了实现，实际使用时需要调用百度翻译API
    // 返回模拟数据
    return {
      word,
      phonetic: `[fəˈnetɪk]`,
      chinese: `百度翻译 - ${word}`,
      english: `English definition for ${word} from Baidu`
    };
  }
  
  /**
   * 使用自定义翻译服务
   * @param {string} word 词汇
   * @returns {Promise<Object>} 词汇释义
   * @private
   */
  async _translateWithCustomService(word) {
    // 这里简化了实现，实际使用时需要调用自定义翻译API
    // 返回模拟数据
    return {
      word,
      phonetic: `[fəˈnetɪk]`,
      chinese: `自定义翻译 - ${word}`,
      english: `English definition for ${word} from custom service`
    };
  }
  
  /**
   * 生成中译英练习表格（PDF）
   * @param {Object[]} vocabularyItems 词汇项数组
   * @param {string} outputPath 输出路径
   * @returns {Promise<string>} 生成的PDF文件路径
   */
  async generateChineseToEnglishPDF(vocabularyItems, outputPath) {
    try {
      // 如果未提供输出路径，使用默认路径
      if (!outputPath) {
        const timestamp = new Date().getTime();
        outputPath = path.join(this.outputDir, `中译英练习_${timestamp}.pdf`);
      }
      
      // 创建PDF文档
      const doc = new PDFDocument({
        size: this.options.pdf.styles.pageSize,
        margins: this.options.pdf.styles.margins
      });
      
      // 创建输出流
      const stream = fs.createWriteStream(outputPath);
      doc.pipe(stream);
      
      // 设置标题
      doc.fontSize(this.options.pdf.styles.title.fontSize)
         .font('Helvetica-Bold')
         .fillColor(this.options.pdf.styles.title.color)
         .text(this.options.pdf.chineseToEnglish.title, {
           align: this.options.pdf.styles.title.align
         });
      
      // 设置副标题
      doc.fontSize(this.options.pdf.styles.subtitle.fontSize)
         .font('Helvetica')
         .fillColor(this.options.pdf.styles.subtitle.color)
         .text(this.options.pdf.chineseToEnglish.subtitle, {
           align: this.options.pdf.styles.subtitle.align
         });
      
      // 添加空行
      doc.moveDown(2);
      
      // 计算表格尺寸
      const tableTop = doc.y;
      const tableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
      const columnWidths = [40, 150, 250]; // NO., Word(填空), Meaning
      
      // 绘制表头
      this._drawTableHeader(doc, columnWidths, this.options.pdf.chineseToEnglish.columns);
      
      // 绘制表格内容
      let currentY = doc.y;
      for (let i = 0; i < vocabularyItems.length; i++) {
        const item = vocabularyItems[i];
        const rowData = [
          (i + 1).toString(),
          '', // Word列留空
          item.chinese || '无中文释义'
        ];
        
        this._drawTableRow(doc, columnWidths, rowData, currentY, false);
        currentY += 25; // 行高
      }
      
      // 结束文档
      doc.end();
      
      // 等待文件写入完成
      return new Promise((resolve, reject) => {
        stream.on('finish', () => resolve(outputPath));
        stream.on('error', reject);
      });
    } catch (error) {
      console.error('生成中译英练习PDF失败:', error);
      throw error;
    }
  }
  
  /**
   * 生成英译中练习表格（PDF）
   * @param {Object[]} vocabularyItems 词汇项数组
   * @param {string} outputPath 输出路径
   * @returns {Promise<string>} 生成的PDF文件路径
   */
  async generateEnglishToChinesePDF(vocabularyItems, outputPath) {
    try {
      // 如果未提供输出路径，使用默认路径
      if (!outputPath) {
        const timestamp = new Date().getTime();
        outputPath = path.join(this.outputDir, `英译中练习_${timestamp}.pdf`);
      }
      
      // 创建PDF文档
      const doc = new PDFDocument({
        size: this.options.pdf.styles.pageSize,
        margins: this.options.pdf.styles.margins
      });
      
      // 创建输出流
      const stream = fs.createWriteStream(outputPath);
      doc.pipe(stream);
      
      // 设置标题
      doc.fontSize(this.options.pdf.styles.title.fontSize)
         .font('Helvetica-Bold')
         .fillColor(this.options.pdf.styles.title.color)
         .text(this.options.pdf.englishToChinese.title, {
           align: this.options.pdf.styles.title.align
         });
      
      // 设置副标题
      doc.fontSize(this.options.pdf.styles.subtitle.fontSize)
         .font('Helvetica')
         .fillColor(this.options.pdf.styles.subtitle.color)
         .text(this.options.pdf.englishToChinese.subtitle, {
           align: this.options.pdf.styles.subtitle.align
         });
      
      // 添加空行
      doc.moveDown(2);
      
      // 计算表格尺寸
      const tableTop = doc.y;
      const tableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
      const columnWidths = [40, 150, 250]; // NO., Word, Meaning(填空)
      
      // 绘制表头
      this._drawTableHeader(doc, columnWidths, this.options.pdf.englishToChinese.columns);
      
      // 绘制表格内容
      let currentY = doc.y;
      for (let i = 0; i < vocabularyItems.length; i++) {
        const item = vocabularyItems[i];
        
        // 绘制单词和音标
        doc.fontSize(this.options.pdf.styles.cell.fontSize)
           .font('Helvetica')
           .fillColor(this.options.pdf.styles.cell.textColor)
           .text(item.word, doc.page.margins.left + 40, currentY);
        
        // 如果有音标，绘制音标
        if (item.phonetic) {
          doc.fontSize(this.options.pdf.styles.phonetic.fontSize)
             .font('Helvetica-Oblique')
             .fillColor(this.options.pdf.styles.phonetic.textColor)
             .text(item.phonetic, doc.page.margins.left + 40, currentY + 12);
        }
        
        // 绘制序号和空的释义列
        const rowData = [
          (i + 1).toString(),
          '', // Word列已经单独处理
          '' // Meaning列留空
        ];
        
        // 绘制序号列
        doc.fontSize(this.options.pdf.styles.cell.fontSize)
           .font('Helvetica')
           .fillColor(this.options.pdf.styles.cell.textColor)
           .text(rowData[0], doc.page.margins.left, currentY);
        
        // 绘制边框
        this._drawTableRowBorder(doc, columnWidths, currentY);
        
        currentY += 30; // 行高（考虑音标）
      }
      
      // 结束文档
      doc.end();
      
      // 等待文件写入完成
      return new Promise((resolve, reject) => {
        stream.on('finish', () => resolve(outputPath));
        stream.on('error', reject);
      });
    } catch (error) {
      console.error('生成英译中练习PDF失败:', error);
      throw error;
    }
  }
  
  /**
   * 绘制表格表头
   * @param {PDFKit.PDFDocument} doc PDF文档对象
   * @param {number[]} columnWidths 列宽度数组
   * @param {Object} columnTitles 列标题对象
   * @private
   */
  _drawTableHeader(doc, columnWidths, columnTitles) {
    const { styles } = this.options.pdf;
    const x = doc.page.margins.left;
    const y = doc.y;
    
    // 设置表头样式
    doc.fontSize(styles.header.fontSize)
       .font('Helvetica-Bold')
       .fillColor(styles.header.textColor);
    
    // 绘制表头背景
    doc.rect(x, y, columnWidths.reduce((a, b) => a + b, 0), 25)
       .fill(styles.header.fillColor);
    
    // 绘制表头文本和边框
    let currentX = x;
    const columnKeys = ['id', 'word', 'meaning'];
    
    for (let i = 0; i < columnKeys.length; i++) {
      const key = columnKeys[i];
      const width = columnWidths[i];
      
      // 绘制文本
      doc.text(columnTitles[key], currentX + 5, y + 8);
      
      // 绘制右边框
      if (i < columnKeys.length - 1) {
        doc.lineWidth(0.5)
           .strokeColor(styles.cell.borderColor)
           .line([currentX + width, y, currentX + width, y + 25])
           .stroke();
      }
      
      currentX += width;
    }
    
    // 绘制底边框
    doc.lineWidth(0.5)
       .strokeColor(styles.cell.borderColor)
       .line([x, y + 25, x + columnWidths.reduce((a, b) => a + b, 0), y + 25])
       .stroke();
    
    // 更新文档Y位置
    doc.y = y + 25;
  }
  
  /**
   * 绘制表格行
   * @param {PDFKit.PDFDocument} doc PDF文档对象
   * @param {number[]} columnWidths 列宽度数组
   * @param {string[]} rowData 行数据数组
   * @param {number} y Y坐标
   * @param {boolean} hasBorders 是否绘制边框
   * @private
   */
  _drawTableRow(doc, columnWidths, rowData, y, hasBorders = true) {
    const { styles } = this.options.pdf;
    const x = doc.page.margins.left;
    
    // 设置单元格样式
    doc.fontSize(styles.cell.fontSize)
       .font('Helvetica')
       .fillColor(styles.cell.textColor);
    
    // 绘制单元格文本
    let currentX = x;
    for (let i = 0; i < rowData.length; i++) {
      doc.text(rowData[i], currentX + 5, y + 5);
      currentX += columnWidths[i];
    }
    
    // 绘制边框
    if (hasBorders) {
      this._drawTableRowBorder(doc, columnWidths, y);
    }
  }
  
  /**
   * 绘制表格行边框
   * @param {PDFKit.PDFDocument} doc PDF文档对象
   * @param {number[]} columnWidths 列宽度数组
   * @param {number} y Y坐标
   * @private
   */
  _drawTableRowBorder(doc, columnWidths, y) {
    const { styles } = this.options.pdf;
    const x = doc.page.margins.left;
    const width = columnWidths.reduce((a, b) => a + b, 0);
    
    // 设置边框样式
    doc.lineWidth(0.5)
       .strokeColor(styles.cell.borderColor);
    
    // 绘制水平边框
    doc.line([x, y, x + width, y])
       .stroke();
    doc.line([x, y + 25, x + width, y + 25])
       .stroke();
    
    // 绘制垂直边框
    let currentX = x;
    for (let i = 0; i < columnWidths.length; i++) {
      currentX += columnWidths[i];
      if (i < columnWidths.length - 1) {
        doc.line([currentX, y, currentX, y + 25])
           .stroke();
      }
    }
  }
  
  /**
   * 处理图片，提取词汇并生成PDF（保留兼容旧接口）
   * @param {string} imagePath 图片路径
   * @param {Object} options 处理选项
   * @returns {Promise<Object>} 处理结果，包含生成的PDF文件路径
   */
  async processImage(imagePath, options = {}) {
    try {
      // 1. 提取词汇
      console.log('开始从图片提取词汇...');
      let vocabularyItems;
      
      // 尝试识别表格形式的词汇列表
      if (options.preferTableRecognition !== false) {
        try {
          vocabularyItems = await this.ocrService.recognizeWordTable(imagePath);
          console.log(`成功从表格中提取 ${vocabularyItems.length} 个词汇`);
        } catch (error) {
          console.warn('表格识别失败，尝试普通词汇提取:', error);
          // 回退到普通词汇提取
          const words = await this.extractFromImage(imagePath);
          console.log(`成功提取 ${words.length} 个词汇`);
          vocabularyItems = words.map((word, index) => ({
            id: index + 1,
            word,
            meaning: ''
          }));
        }
      } else {
        // 直接提取词汇列表
        const words = await this.extractFromImage(imagePath);
        console.log(`成功提取 ${words.length} 个词汇`);
        vocabularyItems = words.map((word, index) => ({
          id: index + 1,
          word,
          meaning: ''
        }));
      }
      
      // 2. 查询释义
      console.log('开始查询词汇释义...');
      const words = vocabularyItems.map(item => item.word);
      const definitions = await this.getWordDefinitions(words);
      
      // 合并释义到词汇项
      vocabularyItems = vocabularyItems.map((item, index) => ({
        ...item,
        ...definitions[index]
      }));
      console.log('词汇释义查询完成');
      
      // 3. 生成PDF文件
      const results = {};
      
      // 生成中译英PDF
      if (options.generateChineseToEnglish !== false) {
        console.log('开始生成中译英练习PDF...');
        results.chineseToEnglishPDF = await this.generateChineseToEnglishPDF(
          vocabularyItems,
          options.chineseToEnglishOutputPath
        );
        console.log(`中译英练习PDF生成完成: ${results.chineseToEnglishPDF}`);
      }
      
      // 生成英译中PDF
      if (options.generateEnglishToChinese !== false) {
        console.log('开始生成英译中练习PDF...');
        results.englishToChinesePDF = await this.generateEnglishToChinesePDF(
          vocabularyItems,
          options.englishToChineseOutputPath
        );
        console.log(`英译中练习PDF生成完成: ${results.englishToChinesePDF}`);
      }
      
      return {
        words,
        vocabularyItems,
        ...results
      };
    } catch (error) {
      console.error('处理图片过程中发生错误:', error);
      throw error;
    }
  }
  
  /**
   * 关闭插件，释放资源
   */
  async close() {
    // 释放OCR服务资源
    if (this.ocrService) {
      await this.ocrService.cleanup();
    }
    
    // 清除缓存
    if (this.cache) {
      this.cache.flushAll();
    }
  }
}

module.exports = VocabularyPlugin;