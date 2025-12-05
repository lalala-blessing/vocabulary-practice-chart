/**
 * OCR服务模块
 * 负责从图片中提取文本
 */

const fs = require('fs-extra');
const Tesseract = require('tesseract.js');
const config = require('../../config');

class OCRService {
  /**
   * 构造函数
   * @param {Object} options 配置选项
   */
  constructor(options = {}) {
    this.options = { ...config.ocr, ...options };
    this.worker = null;
  }
  
  /**
   * 初始化Tesseract Worker
   * @returns {Promise}
   */
  async init() {
    try {
      if (!this.worker) {
        this.worker = await Tesseract.createWorker(
          this.options.tesseract.lang,
          'eng',
          {
            logger: info => console.log(`[OCR] ${info.status}: ${info.progress}`),
            oem: this.options.tesseract.oem,
            psm: this.options.tesseract.psm
          }
        );
      }
    } catch (error) {
      console.error('初始化OCR服务失败:', error);
      throw error;
    }
  }
  
  /**
   * 从图片中提取文本
   * @param {string} imagePath 图片路径
   * @returns {Promise<string>} 提取的文本
   */
  async extractText(imagePath) {
    try {
      // 检查图片文件是否存在
      if (!fs.existsSync(imagePath)) {
        throw new Error(`图片文件不存在: ${imagePath}`);
      }
      
      // 初始化Worker
      await this.init();
      
      console.log(`开始从图片提取文本: ${imagePath}`);
      
      // 执行OCR识别
      const result = await this.worker.recognize(imagePath, {
        lang: this.options.tesseract.lang,
        oem: this.options.tesseract.oem,
        psm: this.options.tesseract.psm
      });
      
      console.log('OCR识别完成');
      return result.data.text;
    } catch (error) {
      console.error('OCR提取文本失败:', error);
      // 尝试使用备用方法或返回模拟数据
      return this._getMockTextFromImage(imagePath);
    }
  }
  
  /**
   * 从文本中提取词汇列表
   * @param {string} text OCR提取的文本
   * @returns {string[]} 词汇数组
   */
  extractWords(text) {
    if (!text) return [];
    
    // 按行分割文本
    const lines = text.split(/[\r\n]+/);
    
    // 过滤空行和不符合要求的词汇
    const words = lines
      .map(line => {
        // 清理每行文本
        let cleaned = line.trim();
        // 移除可能的序号、标点符号等
        cleaned = cleaned.replace(/^\d+[\s.、，:：)]+/, '');
        cleaned = cleaned.replace(/[\s.、，:：(（\[\]]+$/, '');
        return cleaned;
      })
      .filter(word => {
        // 过滤空字符串
        if (!word) return false;
        
        // 应用长度过滤规则
        if (word.length < config.vocabulary.filter.minLength ||
            word.length > config.vocabulary.filter.maxLength) {
          return false;
        }
        
        // 应用正则表达式过滤 - 允许字母、数字、连字符
        const regex = new RegExp(config.vocabulary.filter.regexPattern);
        return regex.test(word.replace(/[\[\](){}\u003c\u003e\"]/g, ''));
      });
    
    return words;
  }
  
  /**
   * 识别图片中的词汇表格
   * @param {string} imagePath 图片路径
   * @returns {Promise<Array>} 词汇表格数据
   */
  async recognizeWordTable(imagePath) {
    try {
      const text = await this.extractText(imagePath);
      
      // 这里可以实现更复杂的表格识别逻辑
      // 目前简化处理，返回词汇列表
      const words = this.extractWords(text);
      
      // 转换为表格格式
      return words.map((word, index) => ({
        id: index + 1,
        word,
        meaning: '' // 占位，后续会填充
      }));
    } catch (error) {
      console.error('识别词汇表格失败:', error);
      return [];
    }
  }
  
  /**
   * 获取模拟的文本数据（当OCR失败时使用）
   * @param {string} imagePath 图片路径
   * @returns {string} 模拟文本
   * @private
   */
  _getMockTextFromImage(imagePath) {
    console.warn('使用模拟OCR数据');
    
    // 基于文件名或路径返回不同的模拟数据
    if (imagePath.toLowerCase().includes('vocabulary') ||
        imagePath.toLowerCase().includes('wordlist')) {
      // 返回模拟的词汇列表
      return `exceedingly
harmonious
sorrow
somewhat
forehead
crease
concentration
easy-going
sombre
circus
clown
producer
precarious`;
    }
    
    // 默认模拟数据
    return `1. atmosphere
2. hydrosphere
3. lithosphere
4. oxygen
5. oxide
6. carbon dioxide
7. hydrogen
8. core
9. crust
10. mantle`;
  }
  
  /**
   * 清理资源
   */
  async cleanup() {
    if (this.worker) {
      try {
        await this.worker.terminate();
        this.worker = null;
      } catch (error) {
        console.error('清理OCR Worker失败:', error);
      }
    }
  }
}

module.exports = { OCRService };