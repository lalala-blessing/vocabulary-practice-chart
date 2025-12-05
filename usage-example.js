/**
 * AI词汇学习助手使用示例
 * 展示如何使用插件的主要功能
 */

const path = require('path');
const VocabularyLearningAssistant = require('../src/app');

// 创建临时目录用于输出
const outputDir = path.join(__dirname, '../output');

// 创建配置对象
const options = {
  // 自定义配置
  pdf: {
    outputDirectory: outputDir,
    pageSize: 'A4',
    fontSize: 12,
    headerText: '词汇学习练习',
    footerText: 'Created with AI Vocabulary Assistant'
  },
  // 启用日志
  logging: {
    level: 'info',
    console: true
  }
};

// 创建助手实例
const assistant = new VocabularyLearningAssistant(options);

/**
 * 示例1: 从图片提取词汇并生成练习表格
 */
async function exampleFromImage() {
  console.log('\n===== 示例1: 从图片提取词汇 =====');
  
  try {
    // 图片路径（请替换为实际的图片路径）
    const imagePath = path.join(__dirname, '../test-data/vocabulary-screenshot.jpg');
    
    // 处理图片并提取词汇
    console.log(`正在处理图片: ${imagePath}`);
    const result = await assistant.processImage(imagePath, {
      // 可选配置：随机排序词汇
      sortBy: 'random'
    });
    
    if (result.success) {
      console.log(`\n成功提取 ${result.words.length} 个词汇:`);
      console.log('前5个词汇:', result.words.slice(0, 5).join(', '));
      
      console.log('\n词汇统计信息:');
      console.log('- 词汇总数:', result.statistics.totalWords);
      console.log('- 平均长度:', result.statistics.avgLength);
      console.log('- 最短/最长:', result.statistics.minLength, '/', result.statistics.maxLength);
      
      // 保存词汇数据到文件
      const dataFilePath = await assistant.saveVocabularyData(result.tableData);
      console.log('\n词汇数据已保存到:', dataFilePath);
      
      // 生成中译英PDF
      const chineseToEnglishPDF = await assistant.generateChineseToEnglishPDF(result.tableData);
      console.log('中译英练习PDF生成完成:', chineseToEnglishPDF);
      
      // 生成英译中PDF
      const englishToChinesePDF = await assistant.generateEnglishToChinesePDF(result.tableData);
      console.log('英译中练习PDF生成完成:', englishToChinesePDF);
      
      return { chineseToEnglishPDF, englishToChinesePDF };
    } else {
      console.error('处理失败:', result.error);
    }
  } catch (error) {
    console.error('示例1出错:', error.message);
  }
}

/**
 * 示例2: 完整处理流程 - 从图片到PDF
 */
async function exampleFullProcess() {
  console.log('\n\n===== 示例2: 完整处理流程 =====');
  
  try {
    // 图片路径（请替换为实际的图片路径）
    const imagePath = path.join(__dirname, '../test-data/vocabulary-screenshot.jpg');
    
    console.log(`开始完整处理流程: ${imagePath}`);
    const result = await assistant.processFromImageToPDF(imagePath, {
      // 配置选项
      sortBy: 'alphabetical',
      sortOrder: 'asc',
      generateChineseToEnglish: true,
      generateEnglishToChinese: true,
      chineseToEnglishOptions: {
        title: '中译英词汇练习',
        includeNotes: true,
        notes: '请根据中文释义填写对应的英文单词'
      },
      englishToChineseOptions: {
        title: '英译中词汇练习',
        includePhonetic: true
      }
    });
    
    if (result.success) {
      console.log('\n完整处理成功!');
      console.log('生成的PDF文件:');
      if (result.pdfPaths.chineseToEnglish) {
        console.log('- 中译英:', result.pdfPaths.chineseToEnglish);
      }
      if (result.pdfPaths.englishToChinese) {
        console.log('- 英译中:', result.pdfPaths.englishToChinese);
      }
      
      // 显示缓存统计
      const cacheStats = assistant.getCacheStats();
      console.log('\n缓存统计:');
      console.log('- 缓存条目:', cacheStats.size || 0);
    } else {
      console.error('完整处理失败:', result.error);
    }
  } catch (error) {
    console.error('示例2出错:', error.message);
  }
}

/**
 * 示例3: 使用自定义词汇列表
 */
async function exampleCustomVocabulary() {
  console.log('\n\n===== 示例3: 使用自定义词汇列表 =====');
  
  try {
    // 自定义词汇列表
    const customWords = ['exceedingly', 'harmonious', 'sorrow', 'somewhat', 'forehead', 'crease', 'concentration', 'easy-going', 'contre', 'circus'];
    
    console.log(`处理自定义词汇列表 (${customWords.length}个词汇)`);
    
    // 获取词汇释义
    console.log('正在查询词汇释义...');
    const definitions = await assistant.translationService.getDefinitions(customWords);
    
    // 转换为表格格式
    const tableData = assistant.vocabUtils.convertToTableFormat(customWords, definitions);
    
    // 按词汇长度排序
    const sortedData = assistant.vocabUtils.sortByLength(tableData, 'desc');
    
    // 生成PDF
    const chineseToEnglishPDF = await assistant.generateChineseToEnglishPDF(sortedData, {
      title: '自定义词汇表 - 中译英练习',
      includePhonetic: true
    });
    
    const englishToChinesePDF = await assistant.generateEnglishToChinesePDF(sortedData, {
      title: '自定义词汇表 - 英译中练习',
      includeExample: true
    });
    
    console.log('\n自定义词汇表PDF生成完成:');
    console.log('- 中译英:', chineseToEnglishPDF);
    console.log('- 英译中:', englishToChinesePDF);
    
  } catch (error) {
    console.error('示例3出错:', error.message);
  }
}

/**
 * 运行所有示例
 */
async function runAllExamples() {
  console.log('\n======== AI词汇学习助手使用示例 ========');
  
  try {
    // 运行示例1
    await exampleFromImage();
    
    // 运行示例2
    await exampleFullProcess();
    
    // 运行示例3
    await exampleCustomVocabulary();
    
    // 清理缓存
    console.log('\n\n清理缓存...');
    assistant.clearCache();
    console.log('示例运行完成!');
    
  } catch (error) {
    console.error('运行示例时出错:', error.message);
    console.error(error.stack);
  }
}

// 当直接运行此文件时执行示例
if (require.main === module) {
  runAllExamples();
} else {
  // 导出示例函数供其他文件使用
  module.exports = {
    exampleFromImage,
    exampleFullProcess,
    exampleCustomVocabulary,
    runAllExamples
  };
}