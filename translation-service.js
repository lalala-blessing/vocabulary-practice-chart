/**
 * 翻译服务模块
 * 负责查询词汇的中英文释义
 */

const axios = require('axios');
const crypto = require('crypto');
const config = require('../../config');
const path = require('path');
const { getDefaultCache } = require('./cache-service');

class TranslationService {
  /**
   * 构造函数
   * @param {Object} options 配置选项
   * @param {Object} cache 缓存实例
   */
  constructor(options = {}, cache = null) {
    this.options = { ...config.translation, ...options };
    this.cache = cache;
    
    // 初始化模拟词典数据（用于演示和离线使用）
    this.mockDictionary = {
      'exceedingly': {
        word: 'exceedingly',
        phonetic: '[ɪkˈsiːdɪŋli]',
        chinese: '非常；极其；极度地',
        english: 'to an unusual degree; extremely'
      },
      'harmonious': {
        word: 'harmonious',
        phonetic: '[hɑːˈməʊniəs]',
        chinese: '和谐的；协调的；悦耳的',
        english: 'forming a pleasing or consistent whole'
      },
      'sorrow': {
        word: 'sorrow',
        phonetic: '[ˈsɒrəʊ]',
        chinese: '悲伤；悲痛；悲哀',
        english: 'deep distress, sadness, or regret, especially for the loss of someone or something loved'
      },
      'somewhat': {
        word: 'somewhat',
        phonetic: '[ˈsʌmwɒt]',
        chinese: '稍微；有点；有几分',
        english: 'to some extent; a little'
      },
      'forehead': {
        word: 'forehead',
        phonetic: '[ˈfɒrɪd]',
        chinese: '额头；前额',
        english: 'the part of the face above the eyebrows and below the hairline'
      },
      'crease': {
        word: 'crease',
        phonetic: '[kriːs]',
        chinese: '折痕；皱纹；弄皱',
        english: 'a line or ridge produced on a surface by folding, pressure, or stretching'
      },
      'concentration': {
        word: 'concentration',
        phonetic: '[ˌkɒnsnˈtreɪʃn]',
        chinese: '专注；集中；浓度',
        english: 'the action or power of focusing one\'s attention or mental effort'
      },
      'easy-going': {
        word: 'easy-going',
        phonetic: '[ˌiːzi ˈɡəʊɪŋ]',
        chinese: '随和的；悠闲的；从容的',
        english: 'relaxed and tolerant in attitude or manner'
      },
      'sombre': {
        word: 'sombre',
        phonetic: '[ˈsɒmbə]',
        chinese: '忧郁的；昏暗的；严峻的',
        english: 'having or conveying a feeling of deep seriousness and sadness'
      },
      'circus': {
        word: 'circus',
        phonetic: '[ˈsɜːkəs]',
        chinese: '马戏团；马戏表演；热闹的场面',
        english: 'a travelling company of acrobats, clowns, and other entertainers which gives performances, typically in a large tent'
      },
      'clown': {
        word: 'clown',
        phonetic: '[klaʊn]',
        chinese: '小丑；蠢货；扮小丑',
        english: 'a comic entertainer, especially one in a circus, wearing a traditional costume and exaggerated make-up'
      },
      'producer': {
        word: 'producer',
        phonetic: '[prəˈdjuːsə]',
        chinese: '生产者；制作者；制作人',
        english: 'a person, company, or country that makes, grows, or supplies goods or commodities for sale'
      },
      'precarious': {
        word: 'precarious',
        phonetic: '[prɪˈkeəriəs]',
        chinese: '不稳定的；危险的；摇摇欲坠的',
        english: 'not securely held or in position; dangerously likely to fall or collapse'
      },
      'atmosphere': {
        word: 'atmosphere',
        phonetic: '[ˈætməsfɪə]',
        chinese: '大气；气氛；氛围',
        english: 'the envelope of gases surrounding the earth or another planet'
      },
      'hydrosphere': {
        word: 'hydrosphere',
        phonetic: '[ˈhaɪdrəsfɪə]',
        chinese: '水圈；水界',
        english: 'all the waters on the earth\'s surface, such as lakes and seas, and sometimes including water over the earth\'s surface, such as clouds'
      },
      'lithosphere': {
        word: 'lithosphere',
        phonetic: '[ˈlɪθəsfɪə]',
        chinese: '岩石圈；陆界',
        english: 'the rigid outer part of the earth, consisting of the crust and upper mantle'
      },
      'oxygen': {
        word: 'oxygen',
        phonetic: '[ˈɒksɪdʒən]',
        chinese: '氧；氧气',
        english: 'a colorless, odorless reactive gas, the chemical element of atomic number 8 and the life-supporting component of the air'
      }
    };
  }
  
  /**
   * 查询单个词汇的释义
   * @param {string} word 词汇
   * @returns {Promise<Object>} 词汇释义
   */
  async getDefinition(word) {
    try {
      // 标准化单词（小写）
      const normalizedWord = word.toLowerCase().trim();
      
      // 构建缓存键
      const cacheKey = `def:${normalizedWord}`;
      
      // 尝试从缓存获取
      if (this.cache && this.cache.has(cacheKey)) {
        return this.cache.get(cacheKey);
      }
      
      // 首先检查模拟词典
      if (this.mockDictionary[normalizedWord]) {
        const definition = this.mockDictionary[normalizedWord];
        // 缓存结果
        if (this.cache) {
          this.cache.set(cacheKey, definition);
        }
        return definition;
      }
      
      // 根据配置使用不同的翻译服务
      let definition;
      switch (this.options.service) {
        case 'google':
          definition = await this._translateWithGoogle(normalizedWord);
          break;
        case 'baidu':
          definition = await this._translateWithBaidu(normalizedWord);
          break;
        case 'custom':
          if (this.options.custom && this.options.custom.enabled) {
            definition = await this._translateWithCustomService(normalizedWord);
          } else {
            // 如果自定义服务未启用，返回模拟数据
            definition = this._generateMockDefinition(normalizedWord);
          }
          break;
        default:
          console.warn(`不支持的翻译服务: ${this.options.service}，使用模拟数据`);
          definition = this._generateMockDefinition(normalizedWord);
      }
      
      // 缓存结果
      if (this.cache) {
        this.cache.set(cacheKey, definition);
      }
      
      return definition;
    } catch (error) {
      console.error(`查询词汇 ${word} 的释义失败:`, error);
      // 返回生成的模拟数据作为后备
      return this._generateMockDefinition(word);
    }
  }
  
  /**
   * 批量查询词汇释义
   * @param {string[]} words 词汇数组
   * @returns {Promise<Object[]>} 词汇释义数组
   */
  async getDefinitions(words) {
    try {
      const promises = words.map(word => this.getDefinition(word));
      return await Promise.all(promises);
    } catch (error) {
      console.error('批量查询词汇释义失败:', error);
      // 返回所有词汇的模拟释义
      return words.map(word => this._generateMockDefinition(word));
    }
  }
  
  /**
   * 使用Google翻译服务
   * @param {string} word 词汇
   * @returns {Promise<Object>} 词汇释义
   * @private
   */
  async _translateWithGoogle(word) {
    try {
      // Google翻译API调用（简化实现）
      // 注意：实际使用时需要配置有效的API密钥和正确的API端点
      const apiKey = this.options.apiKeys.google;
      
      if (!apiKey) {
        // 如果没有API密钥，返回模拟数据
        return this._generateMockDefinition(word);
      }
      
      // 这里是概念性的实现，实际项目中需要使用正确的Google API
      // const response = await axios.get('https://translation.googleapis.com/language/translate/v2', {
      //   params: {
      //     q: word,
      //     source: 'en',
      //     target: 'zh-CN',
      //     key: apiKey
      //   }
      // });
      
      // 模拟API响应
      return this._generateMockDefinition(word);
    } catch (error) {
      console.error('Google翻译失败:', error);
      throw error;
    }
  }
  
  /**
   * 使用百度翻译服务
   * @param {string} word 词汇
   * @returns {Promise<Object>} 词汇释义
   * @private
   */
  async _translateWithBaidu(word) {
    try {
      // 百度翻译API调用（简化实现）
      const { appId, appKey } = this.options.apiKeys.baidu;
      
      if (!appId || !appKey) {
        // 如果没有API密钥，返回模拟数据
        return this._generateMockDefinition(word);
      }
      
      // 百度翻译API需要签名
      const salt = Date.now();
      const sign = crypto.createHash('md5')
        .update(appId + word + salt + appKey)
        .digest('hex');
      
      // 这里是概念性的实现，实际项目中需要使用正确的百度API
      // const response = await axios.post('https://fanyi-api.baidu.com/api/trans/vip/translate', null, {
      //   params: {
      //     q: word,
      //     from: 'en',
      //     to: 'zh',
      //     appid: appId,
      //     salt: salt,
      //     sign: sign
      //   }
      // });
      
      // 模拟API响应
      return this._generateMockDefinition(word);
    } catch (error) {
      console.error('百度翻译失败:', error);
      throw error;
    }
  }
  
  /**
   * 使用自定义翻译服务
   * @param {string} word 词汇
   * @returns {Promise<Object>} 词汇释义
   * @private
   */
  async _translateWithCustomService(word) {
    try {
      const { endpoint, apiKey } = this.options.apiKeys.custom;
      
      if (!endpoint || !apiKey) {
        // 如果没有配置自定义服务，返回模拟数据
        return this._generateMockDefinition(word);
      }
      
      // 调用自定义翻译API
      // 这里是概念性的实现，实际项目中需要根据自定义API的要求进行调整
      // const response = await axios.post(endpoint, {
      //   word: word,
      //   from: 'en',
      //   to: 'zh'
      // }, {
      //   headers: {
      //     'Authorization': `Bearer ${apiKey}`,
      //     'Content-Type': 'application/json'
      //   }
      // });
      
      // 模拟API响应
      return this._generateMockDefinition(word);
    } catch (error) {
      console.error('自定义翻译服务失败:', error);
      // 错误时返回模拟数据，确保服务继续运行
      return this._generateMockDefinition(word);
    }
  }
  
  /**
   * 生成模拟的词汇释义
   * @param {string} word 词汇
   * @returns {Object} 模拟的词汇释义
   * @private
   */
  _generateMockDefinition(word) {
    // 为未知词汇生成模拟释义
    const normalizedWord = word.toLowerCase().trim();
    
    // 简单的词汇类型判断
    let wordType = '名词';
    if (normalizedWord.endsWith('ing')) {
      wordType = '动名词';
    } else if (normalizedWord.endsWith('ed')) {
      wordType = '形容词/动词过去式';
    } else if (normalizedWord.endsWith('ly')) {
      wordType = '副词';
    } else if (normalizedWord.endsWith('ful') || normalizedWord.endsWith('less')) {
      wordType = '形容词';
    }
    
    return {
      word: normalizedWord,
      phonetic: `[fəˈnɛtɪk]`,
      chinese: `${wordType} - ${normalizedWord}的中文释义`,
      english: `English definition for ${normalizedWord}`
    };
  }
  
  /**
   * 添加词汇到模拟词典
   * @param {string} word 词汇
   * @param {Object} definition 释义
   */
  addToMockDictionary(word, definition) {
    const normalizedWord = word.toLowerCase().trim();
    this.mockDictionary[normalizedWord] = {
      word: normalizedWord,
      ...definition
    };
  }
  
  /**
   * 批量添加词汇到模拟词典
   * @param {Object} dictionary 词汇词典对象
   */
  addBatchToMockDictionary(dictionary) {
    for (const [word, definition] of Object.entries(dictionary)) {
      this.addToMockDictionary(word, definition);
    }
  }
}

module.exports = { TranslationService };