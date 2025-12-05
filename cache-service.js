/**
 * 缓存服务模块
 * 提供内存缓存和持久化缓存功能
 */

const fs = require('fs').promises;
const path = require('path');
const LRU = require('lru-cache');
const config = require('../../config');

class CacheService {
  /**
   * 构造函数
   * @param {Object} options 缓存配置选项
   */
  constructor(options = {}) {
    // 从全局配置获取默认值，同时支持通过options覆盖
    const defaultOptions = {
      maxSize: config.cache.maxSize || 1000,
      maxAge: config.cache.ttl || 24 * 60 * 60 * 1000, // 默认缓存1天
      persistent: config.cache.enabled !== undefined ? config.cache.enabled : true,
      storagePath: path.join(process.cwd(), 'data', 'cache.json')
    };
    
    this.options = { ...defaultOptions, ...options };
    
    // 初始化LRU缓存
    this.cache = new LRU({
      max: this.options.maxSize,
      maxAge: this.options.maxAge
    });
    
    // 如果启用持久化，加载缓存数据
    if (this.options.persistent) {
      this._loadCache();
    }
  }
  
  /**
   * 设置缓存项
   * @param {string} key 缓存键
   * @param {*} value 缓存值
   */
  set(key, value) {
    this.cache.set(key, value);
    
    // 如果启用持久化，保存缓存
    if (this.options.persistent) {
      this._saveCache();
    }
  }
  
  /**
   * 获取缓存项
   * @param {string} key 缓存键
   * @returns {*} 缓存值，如果不存在返回undefined
   */
  get(key) {
    return this.cache.get(key);
  }
  
  /**
   * 检查缓存项是否存在
   * @param {string} key 缓存键
   * @returns {boolean} 是否存在
   */
  has(key) {
    return this.cache.has(key);
  }
  
  /**
   * 删除缓存项
   * @param {string} key 缓存键
   */
  del(key) {
    this.cache.del(key);
    
    // 如果启用持久化，保存缓存
    if (this.options.persistent) {
      this._saveCache();
    }
  }
  
  /**
   * 清空缓存
   */
  reset() {
    this.cache.reset();
    
    // 如果启用持久化，保存缓存
    if (this.options.persistent) {
      this._saveCache();
    }
  }
  
  /**
   * 获取缓存大小
   * @returns {number} 缓存项数量
   */
  size() {
    return this.cache.itemCount;
  }
  
  /**
   * 保存缓存到文件
   * @private
   */
  async _saveCache() {
    try {
      // 确保存储目录存在
      const dirPath = path.dirname(this.options.storagePath);
      try {
        await fs.mkdir(dirPath, { recursive: true });
      } catch (err) {
        if (err.code !== 'EEXIST') {
          throw err;
        }
      }
      
      // 将缓存数据转换为可序列化的格式
      const cacheData = Array.from(this.cache.keys()).reduce((acc, key) => {
        const value = this.cache.get(key);
        // 只序列化可以JSON化的值
        try {
          JSON.stringify(value);
          acc[key] = value;
        } catch (e) {
          console.warn(`无法序列化缓存项: ${key}`);
        }
        return acc;
      }, {});
      
      // 保存到文件
      await fs.writeFile(this.options.storagePath, JSON.stringify(cacheData), 'utf8');
    } catch (error) {
      console.error('保存缓存失败:', error);
    }
  }
  
  /**
   * 从文件加载缓存
   * @private
   */
  async _loadCache() {
    try {
      // 检查文件是否存在
      try {
        await fs.access(this.options.storagePath);
      } catch (err) {
        // 文件不存在，无需加载
        if (err.code === 'ENOENT') {
          return;
        }
        throw err;
      }
      
      // 读取缓存文件
      const data = await fs.readFile(this.options.storagePath, 'utf8');
      const cacheData = JSON.parse(data);
      
      // 恢复缓存数据
      for (const [key, value] of Object.entries(cacheData)) {
        this.cache.set(key, value);
      }
      
      console.log(`从${this.options.storagePath}加载了${this.cache.itemCount}条缓存记录`);
    } catch (error) {
      console.error('加载缓存失败:', error);
      // 加载失败时，不影响应用运行，继续使用空缓存
    }
  }
  
  /**
   * 获取缓存统计信息
   * @returns {Object} 缓存统计
   */
  getStats() {
    return {
      size: this.cache.itemCount,
      maxSize: this.options.maxSize,
      maxAge: this.options.maxAge,
      persistent: this.options.persistent,
      storagePath: this.options.persistent ? this.options.storagePath : null
    };
  }
  
  /**
   * 导出缓存数据
   * @returns {Object} 缓存数据
   */// 导出缓存数据
  exportData() {
    const data = {};
    for (const key of this.cache.keys()) {
      data[key] = this.cache.get(key);
    }
    return data;
  }
  
  /**
   * 导入缓存数据
   * @param {Object} data 缓存数据
   */
  importData(data) {
    for (const [key, value] of Object.entries(data)) {
      this.cache.set(key, value);
    }
    
    // 如果启用持久化，保存缓存
    if (this.options.persistent) {
      this._saveCache();
    }
  }
}

// 导出一个默认实例
let defaultCache = null;
function getDefaultCache() {
  if (!defaultCache) {
    defaultCache = new CacheService();
  }
  return defaultCache;
}

module.exports = {
  CacheService,
  getDefaultCache
};