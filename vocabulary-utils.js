/**
 * 词汇处理工具类
 * 提供词汇提取、表格转换、统计分析和排序功能
 */

const config = require('../../config');

class VocabularyUtils {
  /**
   * 构造函数
   * @param {Object} options 配置选项
   */
  constructor(options = {}) {
    this.options = {
      filter: { ...config.vocabulary.filter, ...options.filter },
      textProcessing: { ...config.textProcessing, ...options.textProcessing }
    };
  }
  
  /**
   * 清理和标准化词汇
   * @param {string} word 原始词汇
   * @returns {string} 标准化后的词汇
   */
  normalizeWord(word) {
    if (!word || typeof word !== 'string') {
      return '';
    }
    
    // 去除首尾空白字符
    let normalized = word.trim();
    
    // 移除非单词字符（保留连字符）
    if (this.options.filter.regexPattern) {
      const regex = new RegExp(this.options.filter.regexPattern);
      const match = normalized.match(regex);
      if (match) {
        normalized = match[0];
      } else {
        // 如果不匹配正则，尝试提取字母和数字
        normalized = normalized.replace(/[^a-zA-Z0-9\-]/g, '');
      }
    }
    
    // 转换为小写
    normalized = normalized.toLowerCase();
    
    return normalized;
  }
  
  /**
   * 过滤词汇列表
   * @param {Array} words 原始词汇列表
   * @returns {Array} 过滤后的词汇列表
   */
  filterVocabulary(words) {
    if (!Array.isArray(words)) {
      return [];
    }
    
    const { minLength, maxLength } = this.options.filter;
    
    return words
      .map(word => this.normalizeWord(word))
      // 过滤空字符串
      .filter(word => word.length > 0)
      // 过滤长度不符合要求的词汇
      .filter(word => word.length >= minLength && word.length <= maxLength)
      // 去重
      .filter((word, index, self) => self.indexOf(word) === index);
  }
  
  /**
   * 将词汇列表转换为表格数据格式
   * @param {Array} words 词汇列表
   * @param {Object} definitions 词汇释义对象
   * @returns {Array} 表格数据格式的词汇列表
   */
  convertToTableFormat(words, definitions = {}) {
    if (!Array.isArray(words)) {
      return [];
    }
    
    // 转换为表格格式
    return words.map((word, index) => {
      const definition = definitions[word] || {};
      
      return {
        // 添加序号
        no: index + 1,
        // 英文单词
        word: word,
        // 音标（如果有）
        phonetic: definition.phonetic || '',
        // 中文释义
        meaning: definition.meaning || '待查询',
        // 词性（如果有）
        partOfSpeech: definition.partOfSpeech || '',
        // 示例句子（如果有）
        example: definition.example || '',
        // 记忆辅助（如果有）
        mnemonic: definition.mnemonic || '',
        // 提取的原始信息
        source: definition.source || 'OCR提取'
      };
    });
  }
  
  /**
   * 按长度对词汇进行排序
   * @param {Array} words 词汇列表
   * @param {string} order 排序顺序 'asc' 或 'desc'
   * @returns {Array} 排序后的词汇列表
   */
  sortByLength(words, order = 'asc') {
    if (!Array.isArray(words)) {
      return [];
    }
    
    const sortedData = [...words].sort((a, b) => {
      const lengthA = a.word ? a.word.length : 0;
      const lengthB = b.word ? b.word.length : 0;
      
      if (order === 'desc') {
        return lengthB - lengthA;
      }
      return lengthA - lengthB;
    });
    
    // 重新编号
    return this._renumberTable(sortedData);
  }
  
  /**
   * 按字母顺序对词汇进行排序
   * @param {Array} words 词汇列表
   * @param {string} order 排序顺序 'asc' 或 'desc'
   * @returns {Array} 排序后的词汇列表
   */
  sortAlphabetically(words, order = 'asc') {
    if (!Array.isArray(words)) {
      return [];
    }
    
    const sortedData = [...words].sort((a, b) => {
      const wordA = a.word ? a.word.toLowerCase() : '';
      const wordB = b.word ? b.word.toLowerCase() : '';
      
      if (order === 'desc') {
        return wordB.localeCompare(wordA);
      }
      return wordA.localeCompare(wordB);
    });
    
    // 重新编号
    return this._renumberTable(sortedData);
  }
  
  /**
   * 随机排序词汇
   * @param {Array} words 词汇列表
   * @returns {Array} 随机排序后的词汇列表
   */
  shuffle(words) {
    if (!Array.isArray(words)) {
      return [];
    }
    
    // Fisher-Yates 洗牌算法
    const shuffledData = [...words];
    for (let i = shuffledData.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledData[i], shuffledData[j]] = [shuffledData[j], shuffledData[i]];
    }
    
    // 重新编号
    return this._renumberTable(shuffledData);
  }
  
  /**
   * 从文本中提取词汇
   * @param {string} text 文本内容
   * @returns {Array} 提取的词汇列表
   */
  extractWords(text) {
    if (!text || typeof text !== 'string') {
      return [];
    }
    
    let words = [];
    const { splitMethod, removePunctuation, preserveCase, removeDuplicates } = this.options.textProcessing;
    
    // 根据配置选择分割方式
    if (splitMethod === 'line') {
      // 按行分割文本
      const lines = text.split(/[\r\n]+/);
      words = lines.map(line => this._cleanWord(line.trim()));
    } else if (splitMethod === 'space') {
      // 移除多余的空白字符并分割文本
      const cleanedText = text.replace(/[\r\n\s]+/g, ' ').trim();
      // 分割文本为单词
      words = cleanedText.split(/[\s,.;:!?"'()\[\]{}\u003c\u003e\/\-_]+/)
        .map(word => this._cleanWord(word));
    } else {
      // 默认按行分割
      const lines = text.split(/[\r\n]+/);
      words = lines.map(line => this._cleanWord(line.trim()));
    }
    
    // 过滤和处理词汇
    words = words
      // 移除空字符串
      .filter(word => word.length > 0)
      // 过滤词汇长度
      .filter(word => word.length >= (this.options.filter.minLength || 3) && 
                      word.length <= (this.options.filter.maxLength || 20))
      // 匹配词汇模式
      .filter(word => {
        if (this.options.filter.regexPattern) {
          const regex = new RegExp(this.options.filter.regexPattern);
          return regex.test(word);
        }
        return /^[a-zA-Z]+(?:-[a-zA-Z]+)?$/.test(word);
      })
      // 排除常见词汇
      .filter(word => {
        const excludeWords = ['the', 'and', 'but', 'or', 'for', 'with', 'on', 'at', 
                            'to', 'from', 'by', 'in', 'of', 'a', 'an', 'is', 'are', 
                            'was', 'were'];
        return !excludeWords.includes(word);
      });
      
    // 去重
    if (removeDuplicates) {
      words = [...new Set(words)];
    }
    
    return words;
  }
  
  /**
   * 清理单词
   * @param {string} word 原始单词
   * @returns {string} 清理后的单词
   * @private
   */
  _cleanWord(word) {
    let cleaned = word;
    
    // 移除序号
    cleaned = cleaned.replace(/^\d+[\s.、，:：)]+/, '');
    
    // 移除标点符号（如果配置了）
    if (this.options.textProcessing.removePunctuation) {
      cleaned = cleaned.replace(/[\s.、，:：(（\[\]）)"'?!;；。,]/g, '');
    }
    
    // 转换大小写（如果配置了）
    if (!this.options.textProcessing.preserveCase) {
      cleaned = cleaned.toLowerCase();
    }
    
    return cleaned;
  }
  
  /**
   * 按首字母分组词汇
   * @param {Array} words 词汇列表
   * @returns {Object} 按首字母分组的词汇对象
   */
  groupByFirstLetter(words) {
    if (!Array.isArray(words)) {
      return {};
    }
    
    return words.reduce((groups, item) => {
      const word = item.word || item;
      if (word && word.length > 0) {
        const firstLetter = word[0].toUpperCase();
        if (!groups[firstLetter]) {
          groups[firstLetter] = [];
        }
        groups[firstLetter].push(item);
      }
      return groups;
    }, {});
  }
  
  /**
   * 计算词汇统计信息
   * @param {Array} words 词汇列表
   * @returns {Object} 统计信息
   */
  calculateStatistics(words) {
    if (!Array.isArray(words) || words.length === 0) {
      return {
        totalWords: 0,
        avgLength: 0,
        minLength: 0,
        maxLength: 0,
        lengthDistribution: {},
        letterFrequency: {}
      };
    }
    
    // 计算基本统计
    const lengths = words.map(word => word.length);
    const totalWords = words.length;
    const avgLength = lengths.reduce((sum, len) => sum + len, 0) / totalWords;
    const minLength = Math.min(...lengths);
    const maxLength = Math.max(...lengths);
    
    // 计算长度分布
    const lengthDistribution = {};
    lengths.forEach(len => {
      lengthDistribution[len] = (lengthDistribution[len] || 0) + 1;
    });
    
    // 计算字母频率
    const letterFrequency = {};
    words.forEach(word => {
      word.toLowerCase().split('').forEach(char => {
        if (char >= 'a' && char <= 'z') {
          letterFrequency[char] = (letterFrequency[char] || 0) + 1;
        }
      });
    });
    
    return {
      totalWords,
      avgLength: parseFloat(avgLength.toFixed(2)),
      minLength,
      maxLength,
      lengthDistribution,
      letterFrequency
    };
  }
  
  /**
   * 重新编号表格数据
   * @param {Array} tableData 表格数据
   * @returns {Array} 重新编号后的表格数据
   * @private
   */
  _renumberTable(tableData) {
    return tableData.map((item, index) => ({
      ...item,
      no: index + 1
    }));
  }
}

module.exports = VocabularyUtils;