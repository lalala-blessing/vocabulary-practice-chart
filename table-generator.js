/**
 * 表格生成服务
 * 负责创建中译英和英译中填空表格
 */

const config = require('../../config');

class TableGenerator {
  /**
   * 构造函数
   * @param {Object} options 配置选项
   */
  constructor(options = {}) {
    this.options = {
      // 合并配置中的表格样式
      chineseToEnglish: { ...config.pdf.chineseToEnglish, ...options.chineseToEnglish },
      englishToChinese: { ...config.pdf.englishToChinese, ...options.englishToChinese },
      styles: { ...config.pdf.styles, ...options.styles }
    };
  }
  
  /**
   * 生成中译英填空表格数据
   * @param {Array} vocabularyList 词汇列表，包含word和meaning
   * @param {Object} options 表格选项
   * @returns {Object} 表格数据
   */
  generateChineseToEnglishTable(vocabularyList, options = {}) {
    const tableOptions = { ...this.options.chineseToEnglish, ...options };
    
    // 创建表格数据
    const tableData = {
      title: tableOptions.title,
      subtitle: tableOptions.subtitle,
      columns: tableOptions.columns,
      rows: vocabularyList.map((vocab, index) => ({
        [tableOptions.columns.id]: index + 1,
        [tableOptions.columns.word]: this._generateBlank(vocab.word),
        [tableOptions.columns.meaning]: vocab.meaning,
        // 存储原始单词用于后续比对
        _originalWord: vocab.word
      }))
    };
    
    return tableData;
  }
  
  /**
   * 生成英译中填空表格数据
   * @param {Array} vocabularyList 词汇列表，包含word和meaning
   * @param {Object} options 表格选项
   * @returns {Object} 表格数据
   */
  generateEnglishToChineseTable(vocabularyList, options = {}) {
    const tableOptions = { ...this.options.englishToChinese, ...options };
    
    // 创建表格数据
    const tableData = {
      title: tableOptions.title,
      subtitle: tableOptions.subtitle,
      columns: tableOptions.columns,
      rows: vocabularyList.map((vocab, index) => ({
        [tableOptions.columns.id]: index + 1,
        [tableOptions.columns.word]: vocab.word,
        [tableOptions.columns.meaning]: this._generateBlank(vocab.meaning),
        // 存储原始释义用于后续比对
        _originalMeaning: vocab.meaning
      }))
    };
    
    return tableData;
  }
  
  /**
   * 生成空白（下划线）用于填空
   * @param {string} text 原始文本
   * @param {Object} options 空白生成选项
   * @returns {string} 空白字符串
   * @private
   */
  _generateBlank(text, options = {}) {
    const { 
      showHint = config.vocabulary.hint.enabled,
      hintType = config.vocabulary.hint.type,
      minLength = 10,
      maxLength = 30
    } = options;
    
    // 计算空白长度，根据文本长度调整
    let blankLength = Math.min(maxLength, Math.max(minLength, text.length * 1.5));
    
    // 创建空白下划线
    let blank = '_'.repeat(blankLength);
    
    // 如果启用提示
    if (showHint) {
      switch (hintType) {
        case 'firstLetter':
          // 显示第一个字母作为提示
          if (text && text.length > 0) {
            blank = text[0] + blank.substring(1);
          }
          break;
          
        case 'firstThreeLetters':
          // 显示前三个字母作为提示
          if (text && text.length > 3) {
            blank = text.substring(0, 3) + blank.substring(3);
          } else if (text) {
            blank = text + blank.substring(text.length);
          }
          break;
          
        case 'length':
          // 只显示长度（用不同长度的下划线表示）
          blank = '_'.repeat(Math.min(maxLength, Math.max(minLength, text.length)));
          break;
          
        case 'noHint':
        default:
          // 不显示提示
          break;
      }
    }
    
    return blank;
  }
  
  /**
   * 为表格添加音标
   * @param {Object} tableData 表格数据
   * @param {Array} phoneticData 音标数据数组
   * @returns {Object} 更新后的表格数据
   */
  addPhoneticToTable(tableData, phoneticData) {
    if (!phoneticData || phoneticData.length === 0) {
      return tableData;
    }
    
    // 创建词汇到音标的映射
    const phoneticMap = phoneticData.reduce((map, item) => {
      if (item.word && item.phonetic) {
        map[item.word.toLowerCase()] = item.phonetic;
      }
      return map;
    }, {});
    
    // 为每行添加音标
    const updatedRows = tableData.rows.map(row => {
      const wordKey = Object.keys(row).find(key => key.toLowerCase().includes('word'));
      if (wordKey) {
        const word = row._originalWord || row[wordKey];
        const phonetic = phoneticMap[word.toLowerCase()];
        if (phonetic) {
          // 添加音标字段
          return {
            ...row,
            _phonetic: phonetic
          };
        }
      }
      return row;
    });
    
    return {
      ...tableData,
      rows: updatedRows,
      hasPhonetic: true
    };
  }
  
  /**
   * 对表格数据进行排序
   * @param {Object} tableData 表格数据
   * @param {string} sortBy 排序字段
   * @param {string} order 排序顺序 'asc' 或 'desc'
   * @returns {Object} 排序后的表格数据
   */
  sortTableData(tableData, sortBy = 'id', order = 'asc') {
    const sortedRows = [...tableData.rows].sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];
      
      // 数字比较
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return order === 'asc' ? aValue - bValue : bValue - aValue;
      }
      
      // 字符串比较
      aValue = String(aValue || '').toLowerCase();
      bValue = String(bValue || '').toLowerCase();
      
      if (order === 'asc') {
        return aValue.localeCompare(bValue);
      } else {
        return bValue.localeCompare(aValue);
      }
    });
    
    return {
      ...tableData,
      rows: sortedRows
    };
  }
  
  /**
   * 添加页眉和页脚信息
   * @param {Object} tableData 表格数据
   * @param {Object} headerInfo 页眉信息
   * @param {Object} footerInfo 页脚信息
   * @returns {Object} 更新后的表格数据
   */
  addHeaderFooter(tableData, headerInfo = {}, footerInfo = {}) {
    // 添加日期信息如果配置中启用
    if (this.options.styles.title.showDate !== false) {
      headerInfo.date = headerInfo.date || new Date().toLocaleDateString();
    }
    
    return {
      ...tableData,
      header: {
        title: tableData.title,
        subtitle: tableData.subtitle,
        ...headerInfo
      },
      footer: {
        pageCount: footerInfo.pageCount || null,
        generatedBy: footerInfo.generatedBy || 'AI词汇学习助手',
        ...footerInfo
      }
    };
  }
  
  /**
   * 将表格数据转换为CSV格式
   * @param {Object} tableData 表格数据
   * @returns {string} CSV格式的表格数据
   */
  toCSV(tableData) {
    const columns = tableData.columns || {};
    const rows = tableData.rows || [];
    
    // 提取列名
    const columnKeys = Object.keys(columns);
    const columnNames = columnKeys.map(key => columns[key]);
    
    // 创建CSV头部
    let csv = columnNames.map(name => `"${name}"`).join(',') + '\n';
    
    // 添加数据行
    for (const row of rows) {
      const values = columnKeys.map(key => {
        // 跳过内部字段
        if (key.startsWith('_')) return '';
        
        const value = row[key] !== undefined && row[key] !== null ? String(row[key]) : '';
        // 转义双引号并添加引号
        return `"${value.replace(/"/g, '""')}"`;
      });
      csv += values.join(',') + '\n';
    }
    
    return csv;
  }
  
  /**
   * 验证表格数据
   * @param {Object} tableData 表格数据
   * @returns {Object} 验证结果 { valid: boolean, errors: string[] }
   */
  validateTableData(tableData) {
    const errors = [];
    
    // 检查必要字段
    if (!tableData) {
      errors.push('表格数据不能为空');
      return { valid: false, errors };
    }
    
    if (!tableData.rows || !Array.isArray(tableData.rows)) {
      errors.push('表格必须包含有效的行数据');
    }
    
    if (!tableData.columns || typeof tableData.columns !== 'object') {
      errors.push('表格必须包含有效的列定义');
    }
    
    // 检查每一行是否包含必要的列
    if (tableData.rows && tableData.rows.length > 0 && tableData.columns) {
      const requiredColumns = Object.keys(tableData.columns);
      
      for (let i = 0; i < tableData.rows.length; i++) {
        const row = tableData.rows[i];
        requiredColumns.forEach(col => {
          if (row[col] === undefined) {
            errors.push(`第 ${i + 1} 行缺少 ${tableData.columns[col]} 列的数据`);
          }
        });
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
}

module.exports = TableGenerator;