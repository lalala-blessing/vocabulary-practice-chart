/**
 * AI Agent 词汇提取与练习表格生成插件
 * 主入口文件
 */

const path = require('path');
const VocabularyPlugin = require('./src/vocabulary-plugin');
const config = require('./config');

/**
 * 导出插件主类和相关功能
 */
module.exports = {
  VocabularyPlugin,
  config,
  createPlugin: (options = {}) => {
    return new VocabularyPlugin(options);
  },
  version: require('./package.json').version
};

// 如果直接运行此文件（非导入模式），显示帮助信息
if (require.main === module) {
  console.log('======================================');
  console.log('词汇提取与练习表格生成插件 v' + require('./package.json').version);
  console.log('======================================');
  console.log('这是一个AI Agent插件，用于从文本输入中提取词汇并生成练习表格。');
  console.log('');
  console.log('使用方法：');
  console.log('1. 将此插件导入到您的AI Agent中');
  console.log('2. 创建插件实例：const plugin = require(\'./index\').createPlugin();');
  console.log('3. 调用插件方法：');
  console.log('   - 从文本提取词汇: plugin.extractFromText(text)');
  console.log('   - 从图片提取词汇(兼容旧功能): plugin.extractFromImage(imagePath)');
  console.log('   - 统一处理接口: plugin.processVocabulary(input)');
  console.log('');
  console.log('详细使用说明请参考文档。');
  console.log('======================================');
}