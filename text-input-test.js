/**
 * 文本输入功能测试脚本
 */

const path = require('path');
const { createPlugin } = require('../index');
const fs = require('fs');

/**
 * 运行测试
 */
async function runTests() {
  console.log('======================================');
  console.log('文本输入功能测试');
  console.log('======================================');
  
  try {
    // 测试1: 从文本提取词汇
    await testExtractFromText();
    
    // 测试2: 使用统一处理接口
    await testProcessVocabulary();
    
    // 测试3: 不同的分割方式
    await testDifferentSplitMethods();
    
    console.log('\n✅ 所有测试通过！');
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error);
  }
}

/**
 * 测试1: 从文本提取词汇
 */
async function testExtractFromText() {
  console.log('\n测试1: 从文本提取词汇');
  console.log('----------------------------');
  
  const plugin = createPlugin();
  
  // 测试用例1: 按行输入的单词
  const vocabularyText = `exceedingly
harmonious
sorrow
somewhat
forehead
crease
concentration`;
  
  const words = await plugin.extractFromText(vocabularyText);
  console.log('输入文本:');
  console.log(vocabularyText);
  console.log('\n提取的词汇:', words);
  
  // 验证结果
  if (words.length === 7) {
    console.log('✓ 词汇数量正确');
  } else {
    throw new Error(`词汇数量不正确: 期望7个，实际${words.length}个`);
  }
  
  // 检查所有关键词是否存在
  const expectedWords = ['exceedingly', 'harmonious', 'sorrow', 'somewhat', 'forehead', 'crease', 'concentration'];
  for (const word of expectedWords) {
    if (!words.includes(word.toLowerCase())) {
      throw new Error(`单词不存在: ${word}`);
    }
  }
  console.log('✓ 所有关键词都被正确提取');
}

/**
 * 测试2: 使用统一处理接口
 */
async function testProcessVocabulary() {
  console.log('\n测试2: 使用统一处理接口');
  console.log('----------------------------');
  
  const plugin = createPlugin({
    textProcessing: {
      removeDuplicates: true
    }
  });
  
  const testText = `test
test
unique
words
words
are
here`;
  
  const result = await plugin.processVocabulary(testText);
  
  console.log('输入文本:', testText);
  console.log('\n处理结果:');
  console.log('- 词汇数量:', result.words.length);
  console.log('- 词汇列表:', result.words);
  console.log('- 统计信息:', result.statistics);
  
  // 验证结果
  if (result.words.length === 5) {  // 去重后应该是5个单词
    console.log('✓ 词汇去重功能正常');
  } else {
    throw new Error(`去重功能异常: 期望5个单词，实际${result.words.length}个`);
  }
  
  if (result.statistics && result.statistics.uniqueWords === 5) {
    console.log('✓ 统计信息正确');
  } else {
    throw new Error('统计信息不正确');
  }
}

/**
 * 测试3: 不同的分割方式
 */
async function testDifferentSplitMethods() {
  console.log('\n测试3: 不同的分割方式');
  console.log('----------------------------');
  
  // 测试按行分割
  const linePlugin = createPlugin({
    textProcessing: {
      splitMethod: 'line'
    }
  });
  
  // 测试按空格分割
  const spacePlugin = createPlugin({
    textProcessing: {
      splitMethod: 'space'
    }
  });
  
  const testText = 'hello world\nthis is a test';
  
  const lineSplitWords = await linePlugin.extractFromText(testText);
  const spaceSplitWords = await spacePlugin.extractFromText(testText);
  
  console.log('测试文本:', JSON.stringify(testText));
  console.log('\n按行分割结果:', lineSplitWords);
  console.log('按空格分割结果:', spaceSplitWords);
  
  // 验证结果
  if (lineSplitWords.length === 2) {
    console.log('✓ 按行分割功能正常');
  } else {
    throw new Error(`按行分割异常: 期望2个单词，实际${lineSplitWords.length}个`);
  }
  
  if (spaceSplitWords.length === 5) {
    console.log('✓ 按空格分割功能正常');
  } else {
    throw new Error(`按空格分割异常: 期望5个单词，实际${spaceSplitWords.length}个`);
  }
}

// 运行测试
runTests();
