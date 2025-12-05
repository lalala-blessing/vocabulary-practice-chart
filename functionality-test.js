/**
 * 功能测试脚本
 * 测试AI词汇学习助手插件的核心功能
 */

const path = require('path');
const fs = require('fs').promises;
const assert = require('assert');
const VocabularyLearningAssistant = require('../src/app');
const VocabularyUtils = require('../src/utils/vocabulary-utils');

// 创建测试环境
const testDir = path.join(__dirname, '..');
const testDataDir = path.join(testDir, 'test-data');
const outputDir = path.join(testDir, 'output');
const logFile = path.join(outputDir, 'test-results.log');

// 确保输出目录存在
async function ensureDirectories() {
  try {
    await fs.mkdir(outputDir, { recursive: true });
  } catch (err) {
    console.error('创建输出目录失败:', err.message);
  }
}

// 日志记录函数
async function log(message) {
  const timestamp = new Date().toISOString();
  const logEntry = `[${timestamp}] ${message}\n`;
  console.log(logEntry.trim());
  try {
    await fs.appendFile(logFile, logEntry);
  } catch (err) {
    console.error('写入日志失败:', err.message);
  }
}

// 测试工具类
async function testVocabularyUtils() {
  log('\n===== 测试词汇工具类 =====');
  
  try {
    const utils = new VocabularyUtils();
    
    // 测试1: 从文本提取词汇
    log('测试1: 从文本提取词汇');
    const testText = 'exceedingly\nharmonious\nsorrow\nsomewhat\nforehead';
    const extractedWords = utils.extractWords(testText);
    assert.strictEqual(extractedWords.length, 5, '应该提取5个词汇');
    assert.deepStrictEqual(extractedWords, ['exceedingly', 'harmonious', 'sorrow', 'somewhat', 'forehead']);
    log('✓ 测试1 通过');
    
    // 测试2: 排序功能
    log('测试2: 词汇排序功能');
    const wordsToSort = ['apple', 'banana', 'cherry', 'date'];
    const sortedAlphabetically = utils.sortWords(wordsToSort, 'alphabetical', 'asc');
    assert.deepStrictEqual(sortedAlphabetically, ['apple', 'banana', 'cherry', 'date']);
    
    const sortedByLength = utils.sortWords(wordsToSort, 'length', 'desc');
    assert.strictEqual(sortedByLength[0], 'banana', '最长的单词应该排在前面');
    log('✓ 测试2 通过');
    
    // 测试3: 表格数据转换
    log('测试3: 表格数据转换');
    const sampleWords = ['hello', 'world'];
    const sampleDefinitions = {
      'hello': { english: 'hello', chinese: '你好', phonetic: '/həˈləʊ/' },
      'world': { english: 'world', chinese: '世界', phonetic: '/wɜːld/' }
    };
    const tableData = utils.convertToTableFormat(sampleWords, sampleDefinitions);
    assert.strictEqual(tableData.length, 2, '应该有2行表格数据');
    assert.strictEqual(tableData[0].english, 'hello');
    assert.strictEqual(tableData[0].chinese, '你好');
    log('✓ 测试3 通过');
    
    // 测试4: 统计功能
    log('测试4: 词汇统计功能');
    const stats = utils.calculateStatistics(wordsToSort);
    assert.strictEqual(stats.totalWords, 4);
    assert.strictEqual(stats.minLength, 4);
    assert.strictEqual(stats.maxLength, 6);
    log('✓ 测试4 通过');
    
    return { success: true, tests: 4, passed: 4 };
  } catch (error) {
    log(`✗ 测试失败: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// 测试核心应用功能
async function testAssistant() {
  log('\n===== 测试核心应用功能 =====');
  
  try {
    const assistant = new VocabularyLearningAssistant({
      pdf: {
        outputDirectory: outputDir,
        pageSize: 'A4'
      },
      logging: {
        level: 'error'
      }
    });
    
    // 测试1: 从文件加载词汇
    log('测试1: 从文件加载词汇');
    const testWordsFile = path.join(testDataDir, 'test-vocabulary-list.txt');
    const testWords = await fs.readFile(testWordsFile, 'utf8');
    const wordsArray = testWords.trim().split('\n');
    assert(wordsArray.length > 0, '词汇列表不应为空');
    log(`✓ 测试1 通过 (加载了 ${wordsArray.length} 个词汇)`);
    
    // 测试2: 表格数据处理
    log('测试2: 表格数据处理');
    // 使用模拟数据进行测试，避免实际API调用
    const mockDefinitions = wordsArray.slice(0, 5).reduce((acc, word, index) => {
      acc[word] = { 
        english: word, 
        chinese: `测试释义${index + 1}`,
        phonetic: `/ˈtes.tɪŋ${index}/` 
      };
      return acc;
    }, {});
    
    const mockTableData = assistant.vocabUtils.convertToTableFormat(
      Object.keys(mockDefinitions), 
      mockDefinitions
    );
    assert.strictEqual(mockTableData.length, 5);
    log('✓ 测试2 通过');
    
    // 测试3: 缓存功能
    log('测试3: 缓存功能');
    // 添加缓存项
    assistant.cacheService.set('test-word', { definition: '测试' });
    const cached = assistant.cacheService.get('test-word');
    assert.deepStrictEqual(cached, { definition: '测试' });
    log('✓ 测试3 通过');
    
    // 测试4: 排序功能
    log('测试4: 排序功能');
    const sortedData = assistant.vocabUtils.sortWords(['zebra', 'apple', 'banana'], 'alphabetical', 'asc');
    assert.strictEqual(sortedData[0], 'apple');
    log('✓ 测试4 通过');
    
    log('\n所有测试通过！');
    return { success: true, tests: 4, passed: 4 };
  } catch (error) {
    log(`✗ 测试失败: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// 性能测试
async function performanceTest() {
  log('\n===== 性能测试 =====');
  
  try {
    const assistant = new VocabularyLearningAssistant();
    
    // 测试词汇提取性能
    const longText = Array(100).fill().map((_, i) => `testword${i}`).join('\n');
    
    const startTime = Date.now();
    const extractedWords = assistant.vocabUtils.extractWords(longText);
    const extractTime = Date.now() - startTime;
    
    log(`词汇提取: 100个词汇，耗时 ${extractTime}ms`);
    
    // 测试排序性能
    const startTime2 = Date.now();
    const sortedWords = assistant.vocabUtils.sortWords(extractedWords, 'random');
    const sortTime = Date.now() - startTime2;
    
    log(`词汇排序: 耗时 ${sortTime}ms`);
    
    // 测试缓存性能
    const cache = assistant.cacheService;
    
    // 添加缓存项
    const startTime3 = Date.now();
    for (let i = 0; i < 50; i++) {
      cache.set(`word${i}`, { definition: `定义${i}` });
    }
    const cacheAddTime = Date.now() - startTime3;
    
    // 读取缓存项
    const startTime4 = Date.now();
    for (let i = 0; i < 50; i++) {
      cache.get(`word${i}`);
    }
    const cacheGetTime = Date.now() - startTime4;
    
    log(`缓存添加: 50项，耗时 ${cacheAddTime}ms`);
    log(`缓存读取: 50项，耗时 ${cacheGetTime}ms`);
    
    return { 
      success: true, 
      extractTime, 
      sortTime, 
      cacheAddTime, 
      cacheGetTime 
    };
  } catch (error) {
    log(`✗ 性能测试失败: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// 运行所有测试
async function runAllTests() {
  log('======== 开始AI词汇学习助手功能测试 ========');
  
  try {
    // 确保目录存在
    await ensureDirectories();
    
    // 运行测试
    const utilsResults = await testVocabularyUtils();
    const assistantResults = await testAssistant();
    const performanceResults = await performanceTest();
    
    // 汇总结果
    log('\n======== 测试结果汇总 ========');
    log(`词汇工具类测试: ${utilsResults.success ? '通过' : '失败'}`);
    log(`核心应用测试: ${assistantResults.success ? '通过' : '失败'}`);
    log(`性能测试: ${performanceResults.success ? '通过' : '失败'}`);
    
    log('\n测试完成！');
    return {
      success: utilsResults.success && assistantResults.success && performanceResults.success,
      details: {
        utilsResults,
        assistantResults,
        performanceResults
      }
    };
  } catch (error) {
    log(`\n✗ 测试框架错误: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// 执行测试
if (require.main === module) {
  runAllTests().then(results => {
    process.exit(results.success ? 0 : 1);
  });
} else {
  module.exports = {
    runAllTests,
    testVocabularyUtils,
    testAssistant,
    performanceTest
  };
}
