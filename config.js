/**
 * AI Agent 词汇提取插件配置
 */

module.exports = {
  // OCR配置（保留作为备用功能）
  ocr: {
    // 使用tesseract.js作为OCR引擎
    engine: 'tesseract',
    // Tesseract配置
    tesseract: {
      lang: 'eng',
      oem: 1, // OCR Engine Mode
      psm: 3  // Page Segmentation Mode
    }
  },
  
  // 文本处理配置
  textProcessing: {
    // 文本分割方式: 'line' (按行) 或 'space' (按空格)
    splitMethod: 'line',
    // 是否移除标点符号
    removePunctuation: true,
    // 是否保留大小写（false表示转换为小写）
    preserveCase: false,
    // 是否移除重复词汇
    removeDuplicates: true
  },
  
  // 翻译服务配置
  translation: {
    // 选择翻译服务: 'google' 或 'baidu' 或 'custom'
    service: 'google',
    // API密钥配置（需要用户自行填写）
    apiKeys: {
      google: '',
      baidu: {
        appId: '',
        appKey: ''
      },
      custom: {
        endpoint: '',
        apiKey: ''
      }
    },
    // 自定义翻译配置
    custom: {
      enabled: false
    }
  },
  
  // PDF生成配置
  pdf: {
    // 中译英表格配置
    chineseToEnglish: {
      title: 'Vocabulary List - 默写单词',
      subtitle: 'List 1',
      columns: {
        id: 'NO.',
        word: 'Word',
        meaning: 'Meaning'
      }
    },
    // 英译中表格配置
    englishToChinese: {
      title: 'Vocabulary List - 默写释义',
      subtitle: 'List 1',
      columns: {
        id: 'NO.',
        word: 'Word',
        meaning: 'Meaning'
      }
    },
    // 表格样式配置
    styles: {
      // 页面尺寸和边距
      pageSize: 'A4',
      margins: {
        top: 30,
        right: 30,
        bottom: 30,
        left: 30
      },
      // 标题样式
      title: {
        fontSize: 24,
        bold: true,
        color: '#000000',
        align: 'center'
      },
      // 副标题样式
      subtitle: {
        fontSize: 16,
        color: '#666666',
        align: 'right'
      },
      // 表头样式
      header: {
        fontSize: 12,
        bold: true,
        fillColor: '#4287F5',
        textColor: '#FFFFFF'
      },
      // 单元格样式
      cell: {
        fontSize: 10,
        textColor: '#000000',
        borderColor: '#CCCCCC'
      },
      // 音标样式
      phonetic: {
        fontSize: 8,
        fontStyle: 'italic',
        textColor: '#666666'
      }
    }
  },
  
  // 缓存配置
  cache: {
    enabled: true,
    ttl: 86400000, // 24小时，单位毫秒
    maxSize: 1000
  },
  
  // 日志配置
  logging: {
    level: 'info', // error, warn, info, debug
    file: null // 日志文件路径，为null时仅输出到控制台
  },
  
  // 词汇处理配置
  vocabulary: {
    // 词汇过滤配置
    filter: {
      // 最小词汇长度
      minLength: 2,
      // 最大词汇长度
      maxLength: 50,
      // 词汇匹配正则表达式
      regexPattern: '^[\\w\\-]+$'
    },
    // 提示生成配置
    hint: {
      enabled: true,
      // 提示类型: 'firstLetter'（首字母）, 'length'（长度）, 'partial'（部分显示）
      type: 'firstLetter'
    }
  }
};