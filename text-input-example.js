/**
 * 文本输入词汇提取示例
 * 展示如何使用插件从文本直接提取词汇
 */

const path = require('path');
const { createPlugin } = require('../index');

/**
 * 主函数 - 演示文本输入功能
 */
async function runExample() {
  try {
    console.log('======================================');
    console.log('文本输入词汇提取示例');
    console.log('======================================');
    
    // 创建插件实例
    const plugin = createPlugin({
      textProcessing: {
        splitMethod: 'line',  // 按行分割文本
        removePunctuation: true,
        preserveCase: false,
        removeDuplicates: true
      }
    });
    
    // 示例1：按行输入单词列表
    console.log('\n示例1：按行输入单词列表');
    console.log('----------------------------');
    
    const vocabularyText = `exceedingly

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
    
    console.log('输入的单词列表：');
    console.log(vocabularyText);
    
    // 从文本中提取词汇
    const words = await plugin.extractFromText(vocabularyText);
    
    console.log('\n提取的词汇：');
    console.log(words);
    console.log(`共提取了 ${words.length} 个词汇`);
    
    // 示例2：使用统一处理接口
    console.log('\n示例2：使用统一处理接口');
    console.log('----------------------------');
    
    const processingResult = await plugin.processVocabulary(vocabularyText);
    
    console.log('处理结果：');
    console.log('- 词汇数量:', processingResult.words.length);
    console.log('- 词汇列表:', processingResult.words);
    console.log('- 统计信息:', processingResult.statistics);
    
    // 示例3：使用空格分隔的文本
    console.log('\n示例3：使用空格分隔的文本');
    console.log('----------------------------');
    
    const paragraphText = "This is an example paragraph containing several important words. We need to extract these words for vocabulary practice. Words like 'vocabulary', 'practice', 'extract', and 'example' are key.";
    
    // 创建使用空格分割的插件实例
    const spaceSplitPlugin = createPlugin({
      textProcessing: {
        splitMethod: 'space',  // 按空格分割文本
        removePunctuation: true
      }
    });
    
    const paragraphWords = await spaceSplitPlugin.extractFromText(paragraphText);
    
    console.log('输入的段落：', paragraphText);
    console.log('\n提取的词汇：', paragraphWords);
    console.log(`共提取了 ${paragraphWords.length} 个词汇`);
    
    console.log('\n======================================');
    console.log('示例运行完成！');
    console.log('======================================');
    
  } catch (error) {
    console.error('示例运行出错:', error);
  }
}

// 运行示例
if (require.main === module) {
  runExample();
}

module.exports = { runExample };
