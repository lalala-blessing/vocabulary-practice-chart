/**
 * PDF生成服务
 * 负责将表格数据转换为PDF文件
 */

const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const config = require('../../config');

class PDFGenerator {
  /**
   * 构造函数
   * @param {Object} options 配置选项
   */
  constructor(options = {}) {
    this.options = {
      // 合并配置中的PDF样式
      styles: { ...config.pdf.styles, ...options.styles },
      // 输出配置
      output: { ...config.pdf.output, ...options.output }
    };
  }
  
  /**
   * 生成PDF文件
   * @param {Object} tableData 表格数据
   * @param {string} outputPath 输出文件路径
   * @returns {Promise<string>} 生成的PDF文件路径
   */
  async generatePDF(tableData, outputPath = null) {
    return new Promise((resolve, reject) => {
      try {
        // 创建文档
        const doc = new PDFDocument({
          size: this.options.styles.pageSize || 'A4',
          margin: this.options.styles.margins || 20
        });
        
        // 确保输出目录存在
        if (!outputPath) {
          outputPath = this._generateOutputPath(tableData.title || 'vocabulary');
        }
        
        const outputDir = path.dirname(outputPath);
        if (!fs.existsSync(outputDir)) {
          fs.mkdirSync(outputDir, { recursive: true });
        }
        
        // 创建输出流
        const writeStream = fs.createWriteStream(outputPath);
        doc.pipe(writeStream);
        
        // 监听完成事件
        writeStream.on('finish', () => {
          resolve(outputPath);
        });
        
        // 监听错误事件
        writeStream.on('error', (error) =
          reject(error);
        });
        
        // 绘制表格
        this._drawTable(doc, tableData);
        
        // 结束文档生成
        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
  
  /**
   * 生成输出文件路径
   * @param {string} title 标题
   * @returns {string} 输出文件路径
   * @private
   */
  _generateOutputPath(title) {
    const { directory, fileNamePattern } = this.options.output;
    const date = new Date().toISOString().split('T')[0];
    
    // 生成文件名
    let fileName = fileNamePattern
      .replace('{type}', title.toLowerCase().replace(/\s+/g, '_'))
      .replace('{date}', date);
    
    // 确保文件名以.pdf结尾
    if (!fileName.endsWith('.pdf')) {
      fileName += '.pdf';
    }
    
    return path.join(directory, fileName);
  }
  
  /**
   * 绘制表格
   * @param {Object} doc PDF文档实例
   * @param {Object} tableData 表格数据
   * @private
   */
  _drawTable(doc, tableData) {
    // 绘制标题
    this._drawTitle(doc, tableData);
    
    // 获取页面尺寸和边距
    const pageSize = doc.page.size;
    const margins = this.options.styles.margins || { top: 20, right: 20, bottom: 20, left: 20 };
    
    // 计算表格区域
    const tableTop = doc.y;
    const tableWidth = pageSize.width - margins.left - margins.right;
    const tableHeight = pageSize.height - tableTop - margins.bottom;
    
    // 计算列宽
    const columns = tableData.columns || {};
    const columnKeys = Object.keys(columns);
    const numColumns = columnKeys.length;
    
    // 默认列宽分配
    const columnWidths = {};
    
    // 特殊处理ID列
    if (columnKeys.includes('id')) {
      columnWidths.id = 50;
    }
    
    // 计算剩余宽度
    let remainingWidth = tableWidth;
    for (const width of Object.values(columnWidths)) {
      remainingWidth -= width;
    }
    
    // 平均分配剩余宽度
    const avgWidth = remainingWidth / (numColumns - Object.keys(columnWidths).length);
    
    // 设置所有列宽
    columnKeys.forEach(key => {
      if (!columnWidths[key]) {
        columnWidths[key] = avgWidth;
      }
    });
    
    // 绘制表头
    this._drawTableHeader(doc, columns, columnKeys, columnWidths);
    
    // 绘制表格行
    const rows = tableData.rows || [];
    const rowHeight = this.options.styles.cell ? this.options.styles.cell.rowHeight || 25 : 25;
    
    for (const row of rows) {
      // 检查是否需要新页面
      if (doc.y + rowHeight > pageSize.height - margins.bottom) {
        doc.addPage();
        // 在新页面重绘表头
        doc.y = margins.top;
        this._drawTableHeader(doc, columns, columnKeys, columnWidths);
      }
      
      // 绘制行
      this._drawTableRow(doc, row, columnKeys, columnWidths, rowHeight);
    }
    
    // 绘制页脚
    this._drawFooter(doc, tableData);
  }
  
  /**
   * 绘制标题
   * @param {Object} doc PDF文档实例
   * @param {Object} tableData 表格数据
   * @private
   */
  _drawTitle(doc, tableData) {
    const titleStyle = this.options.styles.title || {};
    const subtitleStyle = this.options.styles.subtitle || {};
    
    // 绘制主标题
    if (tableData.title) {
      doc.fontSize(titleStyle.fontSize || 24)
         .font(titleStyle.bold ? 'Helvetica-Bold' : 'Helvetica')
         .fillColor(titleStyle.color || '#000000')
         .text(tableData.title, {
           align: titleStyle.align || 'center'
         });
    }
    
    // 绘制副标题
    if (tableData.subtitle) {
      doc.moveDown(0.5);
      doc.fontSize(subtitleStyle.fontSize || 16)
         .font('Helvetica')
         .fillColor(subtitleStyle.color || '#666666')
         .text(tableData.subtitle, {
           align: subtitleStyle.align || 'right'
         });
    }
    
    // 添加日期（如果启用）
    if (titleStyle.showDate !== false) {
      doc.moveDown(0.2);
      doc.fontSize(10)
         .fillColor('#666666')
         .text(new Date().toLocaleDateString(), {
           align: 'right'
         });
    }
    
    doc.moveDown(1);
  }
  
  /**
   * 绘制表头
   * @param {Object} doc PDF文档实例
   * @param {Object} columns 列定义
   * @param {Array} columnKeys 列键数组
   * @param {Object} columnWidths 列宽对象
   * @private
   */
  _drawTableHeader(doc, columns, columnKeys, columnWidths) {
    const headerStyle = this.options.styles.header || {};
    const cellHeight = 25;
    
    // 设置表头样式
    doc.fontSize(headerStyle.fontSize || 12)
       .font('Helvetica-Bold')
       .fillColor(headerStyle.textColor || '#FFFFFF');
    
    let x = doc.x;
    const y = doc.y;
    
    // 绘制每个表头单元格
    for (const key of columnKeys) {
      const width = columnWidths[key];
      
      // 绘制单元格背景
      doc.rect(x, y, width, cellHeight)
         .fill(headerStyle.fillColor || '#4287F5');
      
      // 绘制文本
      doc.text(columns[key], x + 5, y + 5, {
        width: width - 10,
        height: cellHeight - 10,
        align: 'left'
      });
      
      // 绘制边框
      doc.strokeColor(this.options.styles.cell.borderColor || '#CCCCCC')
         .lineWidth(0.5)
         .stroke();
      
      x += width;
    }
    
    // 移动到下一行
    doc.y = y + cellHeight;
  }
  
  /**
   * 绘制表格行
   * @param {Object} doc PDF文档实例
   * @param {Object} row 行数据
   * @param {Array} columnKeys 列键数组
   * @param {Object} columnWidths 列宽对象
   * @param {number} rowHeight 行高
   * @private
   */
  _drawTableRow(doc, row, columnKeys, columnWidths, rowHeight) {
    const cellStyle = this.options.styles.cell || {};
    const phoneticStyle = this.options.styles.phonetic || {};
    
    // 设置单元格文本样式
    doc.fontSize(cellStyle.fontSize || 10)
       .font('Helvetica')
       .fillColor(cellStyle.textColor || '#000000');
    
    let x = doc.x;
    const y = doc.y;
    
    // 绘制每个单元格
    for (const key of columnKeys) {
      const width = columnWidths[key];
      const value = row[key] !== undefined && row[key] !== null ? row[key] : '';
      
      // 绘制单元格边框
      doc.rect(x, y, width, rowHeight)
         .strokeColor(cellStyle.borderColor || '#CCCCCC')
         .lineWidth(0.5)
         .stroke();
      
      // 绘制文本
      doc.text(value.toString(), x + 5, y + 5, {
        width: width - 10,
        height: rowHeight - 10,
        align: 'left'
      });
      
      // 如果是单词列且有音标，绘制音标
      if (key.toLowerCase().includes('word') && row._phonetic) {
        doc.fontSize(phoneticStyle.fontSize || 8)
           .font('Helvetica-Oblique')
           .fillColor(phoneticStyle.textColor || '#666666')
           .text(row._phonetic, x + 5, y + rowHeight - 12, {
             width: width - 10,
             align: 'left'
           });
        
        // 恢复字体样式
        doc.fontSize(cellStyle.fontSize || 10)
           .font('Helvetica')
           .fillColor(cellStyle.textColor || '#000000');
      }
      
      x += width;
    }
    
    // 移动到下一行
    doc.y = y + rowHeight;
  }
  
  /**
   * 绘制页脚
   * @param {Object} doc PDF文档实例
   * @param {Object} tableData 表格数据
   * @private
   */
  _drawFooter(doc, tableData) {
    const pageSize = doc.page.size;
    const margins = this.options.styles.margins || { top: 20, right: 20, bottom: 20, left: 20 };
    
    // 移动到页面底部
    doc.y = pageSize.height - margins.bottom - 15;
    
    // 绘制页脚文本
    doc.fontSize(8)
       .fillColor('#666666')
       .text('Generated by AI词汇学习助手', {
         align: 'center'
       });
  }
  
  /**
   * 批量生成PDF文件
   * @param {Array} tableDataArray 表格数据数组
   * @returns {Promise<Array>} 生成的PDF文件路径数组
   */
  async generateBatchPDF(tableDataArray) {
    if (!Array.isArray(tableDataArray)) {
      throw new Error('表格数据必须是数组格式');
    }
    
    const promises = tableDataArray.map(data => this.generatePDF(data));
    return await Promise.all(promises);
  }
}

module.exports = PDFGenerator;