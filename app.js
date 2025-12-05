/**
 * AI词汇学习助手主应用
 * 整合所有服务，提供完整的词汇学习功能
 */

const fs = require('fs').promises;
const path = require('path');
const config = require('../config');

// 导入服务模块
const { OCRService } = require('./services/ocr-service');
const { TranslationService } = require('./services/translation-service');
const { CacheService, getDefaultCache } = require('./services/cache-service');
const TableGenerator = require('./services/table-generator');
const PDFGenerator = require('./services/pdf-generator');

// 导入工具类
const VocabularyUtils = require('./utils/vocabulary-utils');

class VocabularyLearningAssistant {
  /**
   * 构造函数
   * @param {Object} options 配置选项
   */
  constructor(options = {}) {
    // 初始化服务和工具
    this.options = { ...config, ...options };
    this.cache = options.cache || getDefaultCache();
    
    // 初始化各个服务
    this.ocrService = new OCRService(this.options.ocr);
    this.translationService = new TranslationService(this.options.translation, this.cache);
    this.tableGenerator = new TableGenerator(this.options.pdf);
    this.pdfGenerator = new PDFGenerator(this.options.pdf);
    this.vocabUtils = new VocabularyUtils(this.options.vocabulary);
    
    // 初始化日志
    this.logger = this._initLogger();
    
    this.logger.info('AI词汇学习助手初始化完成');
  }
  
  /**
   * 从截图提取词汇并生成练习表格
   * @param {string} imagePath 图片路径
   * @param {Object} options 配置选项
   * @returns {Promise<Object>} 处理结果
   */
  async processImage(imagePath, options = {}) {
    try {
      this.logger.info(`开始处理图片: ${imagePath}`);
      
      // 1. 从图片提取文本
      const extractedText = await this.ocrService.recognizeText(imagePath);
      this.logger.info(`OCR提取完成，识别到文本长度: ${extractedText.length}`);
      
      // 2. 提取和过滤词汇
      const words = this.vocabUtils.extractWords(extractedText);
      this.logger.info(`成功提取词汇: ${words.length}个`);
      
      if (words.length === 0) {
        throw new Error('未能从图片中提取到有效词汇');
      }
      
      // 3. 查询词汇释义
      const definitions = await this.translationService.getDefinitions(words);
      this.logger.info('词汇释义查询完成');
      
      // 4. 转换为表格格式
      const tableData = this.vocabUtils.convertToTableFormat(words, definitions);
      
      // 5. 生成统计信息
      const statistics = this.vocabUtils.calculateStatistics(words);
      
      // 6. 应用排序（如果需要）
      let sortedTableData = tableData;
      if (options.sortBy) {
        switch (options.sortBy) {
          case 'length':
            sortedTableData = this.vocabUtils.sortByLength(tableData, options.sortOrder || 'asc');
            break;
          case 'alphabetical':
            sortedTableData = this.vocabUtils.sortAlphabetically(tableData, options.sortOrder || 'asc');
            break;
          case 'random':
            sortedTableData = this.vocabUtils.shuffle(tableData);
            break;
        }
      }
      
      return {
        success: true,
        extractedText,
        words,
        definitions,
        tableData: sortedTableData,
        statistics
      };
    } catch (error) {
      this.logger.error(`处理图片失败: ${error.message}`, error);
      return {
        success: false,
        error: error.message,
        stack: error.stack
      };
    }
  }
  
  /**
   * 生成中译英练习表格PDF
   * @param {Array} tableData 表格数据
   * @param {Object} options 配置选项
   * @returns {Promise<string>} PDF文件路径
   */
  async generateChineseToEnglishPDF(tableData, options = {}) {
    try {
      // 生成表格数据
      const chineseToEnglishData = this.tableGenerator.generateChineseToEnglishTable(tableData, options);
      
      // 添加页眉页脚
      const tableWithHeaderFooter = this.tableGenerator.addHeaderFooter(chineseToEnglishData);
      
      // 添加音标（如果有）
      const phoneticData = tableData.map(item => ({
        word: item.word,
        phonetic: item.phonetic
      })).filter(item => item.phonetic);
      
      const finalTableData = this.tableGenerator.addPhoneticToTable(tableWithHeaderFooter, phoneticData);
      
      // 生成PDF
      const pdfPath = await this.pdfGenerator.generatePDF(finalTableData);
      this.logger.info(`中译英练习表格PDF生成完成: ${pdfPath}`);
      
      return pdfPath;
    } catch (error) {
      this.logger.error(`生成中译英PDF失败: ${error.message}`, error);
      throw error;
    }
  }
  
  /**
   * 生成英译中练习表格PDF
   * @param {Array} tableData 表格数据
   * @param {Object} options 配置选项
   * @returns {Promise<string>} PDF文件路径
   */
  async generateEnglishToChinesePDF(tableData, options = {}) {
    try {
      // 生成表格数据
      const englishToChineseData = this.tableGenerator.generateEnglishToChineseTable(tableData, options);
      
      // 添加页眉页脚
      const tableWithHeaderFooter = this.tableGenerator.addHeaderFooter(englishToChineseData);
      
      // 添加音标（如果有）
      const phoneticData = tableData.map(item => ({
        word: item.word,
        phonetic: item.phonetic
      })).filter(item => item.phonetic);
      
      const finalTableData = this.tableGenerator.addPhoneticToTable(tableWithHeaderFooter, phoneticData);
      
      // 生成PDF
      const pdfPath = await this.pdfGenerator.generatePDF(finalTableData);
      this.logger.info(`英译中练习表格PDF生成完成: ${pdfPath}`);
      
      return pdfPath;
    } catch (error) {
      this.logger.error(`生成英译中PDF失败: ${error.message}`, error);
      throw error;
    }
  }
  
  /**
   * 完整处理流程：从图片到PDF
   * @param {string} imagePath 图片路径
   * @param {Object} options 配置选项
   * @returns {Promise<Object>} 处理结果
   */
  async processFromImageToPDF(imagePath, options = {}) {
    try {
      // 1. 处理图片并提取词汇
      const processResult = await this.processImage(imagePath, options);
      
      if (!processResult.success) {
        throw new Error(processResult.error);
      }
      
      const result = {
        ...processResult,
        pdfPaths: {}
      };
      
      // 2. 生成中译英PDF（如果需要）
      if (options.generateChineseToEnglish !== false) {
        result.pdfPaths.chineseToEnglish = await this.generateChineseToEnglishPDF(
          processResult.tableData,
          options.chineseToEnglishOptions
        );
      }
      
      // 3. 生成英译中PDF（如果需要）
      if (options.generateEnglishToChinese !== false) {
        result.pdfPaths.englishToChinese = await this.generateEnglishToChinesePDF(
          processResult.tableData,
          options.englishToChineseOptions
        );
      }
      
      this.logger.info('完整处理流程完成');
      return result;
    } catch (error) {
      this.logger.error(`完整处理流程失败: ${error.message}`, error);
      return {
        success: false,
        error: error.message
      };
    }
  }
  
  /**
   * 保存词汇数据到文件
   * @param {Array} tableData 表格数据
   * @param {string} outputPath 输出文件路径
   * @returns {Promise<string>} 保存的文件路径
   */
  async saveVocabularyData(tableData, outputPath = null) {
    try {
      if (!outputPath) {
        outputPath = path.join(this.options.data.directory, `vocabulary_${Date.now()}.json`);
      }
      
      // 确保目录存在
      const dirPath = path.dirname(outputPath);
      try {
        await fs.mkdir(dirPath, { recursive: true });
      } catch (err) {
        if (err.code !== 'EEXIST') {
          throw err;
        }
      }
      
      // 保存数据
      await fs.writeFile(outputPath, JSON.stringify(tableData, null, 2), 'utf8');
      this.logger.info(`词汇数据保存到: ${outputPath}`);
      
      return outputPath;
    } catch (error) {
      this.logger.error(`保存词汇数据失败: ${error.message}`, error);
      throw error;
    }
  }
  
  /**
   * 初始化日志器
   * @returns {Object} 日志器实例
   * @private
   */
  _initLogger() {
    const loggingOptions = this.options.logging || {};
    const level = loggingOptions.level || 'info';
    const consoleEnabled = loggingOptions.console !== false;
    const logFilePath = loggingOptions.file;
    
    const levels = { debug: 0, info: 1, warn: 2, error: 3 };
    const currentLevel = levels[level] || levels.info;
    
    const logger = {
      _shouldLog(level) {
        return levels[level] >= currentLevel;
      },
      
      _log(level, message, error) {
        if (!this._shouldLog(level)) return;
        
        const timestamp = new Date().toISOString();
        const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
        
        if (consoleEnabled) {
          if (level === 'error' && error) {
            console.error(logMessage);
            console.error(error);
          } else if (level === 'warn') {
            console.warn(logMessage);
          } else if (level === 'debug') {
            console.debug(logMessage);
          } else {
            console.log(logMessage);
          }
        }
        
        // 文件日志（如果配置）
        if (logFilePath) {
          try {
            const logDir = path.dirname(logFilePath);
            if (!fs.existsSync(logDir)) {
              fs.mkdirSync(logDir, { recursive: true });
            }
            fs.appendFileSync(logFilePath, logMessage + '\n');
            if (error) {
              fs.appendFileSync(logFilePath, error.stack + '\n');
            }
          } catch (err) {
            // 如果日志写入失败，只输出到控制台
            console.error('Failed to write to log file:', err);
          }
        }
      },
      
      debug(message) {
        this._log('debug', message);
      },
      
      info(message) {
        this._log('info', message);
      },
      
      warn(message) {
        this._log('warn', message);
      },
      
      error(message, error) {
        this._log('error', message, error);
      }
    };
    
    return logger;
  }
  
  /**
   * 获取缓存统计信息
   * @returns {Object} 缓存统计
   */
  getCacheStats() {
    if (this.cache) {
      return this.cache.getStats ? this.cache.getStats() : {};
    }
    return {};
  }
  
  /**
   * 清理缓存
   */
  clearCache() {
    if (this.cache && this.cache.reset) {
      this.cache.reset();
      this.logger.info('缓存已清理');
    }
  }
}

module.exports = VocabularyLearningAssistant;