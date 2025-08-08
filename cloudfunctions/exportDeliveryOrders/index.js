// 云函数入口文件
const cloud = require('wx-server-sdk')
const XLSX = require('xlsx')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    const {
      startDate,
      endDate,
      status,
      supplierName,
      selectedOrders
    } = event

    let data = []

    // 如果有选中的订单，直接使用选中的数据
    if (selectedOrders && selectedOrders.length > 0) {
      data = selectedOrders
    } else {
      // 构建查询条件
      let query = {
        _openid: wxContext.OPENID
      }

      // 按状态筛选
      if (status) {
        query.status = status
      }

      // 按日期范围筛选
      if (startDate && endDate) {
        query.createTime = db.command.gte(new Date(startDate)).and(db.command.lte(new Date(endDate)))
      }

      // 按供应商名称筛选
      if (supplierName) {
        query['supplierInfo.name'] = db.RegExp({
          regexp: supplierName,
          options: 'i'
        })
      }

      // 查询所有符合条件的记录
      const result = await db.collection('delivery_orders')
        .where(query)
        .orderBy('createTime', 'desc')
        .get()
      
      data = result.data
    }

    // 格式化数据为送货单格式
    const excelData = formatToExcel(data)

    // 生成Excel格式的送货单文件
    const excelBuffer = await generateExcel(excelData)

    // 上传到云存储
    const uploadResult = await cloud.uploadFile({
      cloudPath: `delivery_order_${Date.now()}.xlsx`,
      fileContent: excelBuffer
    })

    return {
      success: true,
      data: {
        fileID: uploadResult.fileID,
        fileName: `送货单_${new Date().toISOString().split('T')[0]}.xlsx`,
        recordCount: data.length
      }
    }

  } catch (error) {
    console.error('导出送货单失败:', error)
    return {
      success: false,
      message: '导出失败，请重试',
      error: error.message
    }
  }
}

// 格式化数据为送货单格式
function formatToExcel(data) {
  const headers = [
    '序号',
    '名称及规格',
    '单位',
    '数量',
    '单价',
    '金额'
  ]

  const rows = []
  
  data.forEach(order => {
    // 添加送货单标题
    rows.push(['', '', '', '', '', ''])
    rows.push(['', '', '送货单', '', '', ''])
    rows.push(['', '', 'DELIVERY', '', '', ''])
    rows.push(['', '', '', '', '', ''])
    
    // 添加送货单基本信息
    rows.push(['送货单号：' + order.deliveryInfo.deliveryNo, '', '', '日期：' + order.deliveryInfo.date, '', ''])
    rows.push(['供应商：' + order.supplierInfo.name, '', '', '', '', ''])
    rows.push(['', '', '', '', '', ''])
    
    // 添加表头
    rows.push(headers)
    
    // 添加菜品数据
    order.foodList.forEach((food, index) => {
      rows.push([
        (index + 1).toString(),
        food.name,
        'kg',
        food.weight,
        food.unitPrice,
        food.totalPrice
      ])
    })
    
    // 添加合计行
    rows.push(['', '', '', '', '合计：', order.totalAmount])
    rows.push(['', '', '', '', '', ''])
    rows.push(['制单人：', '', '', '', '', ''])
    rows.push(['', '', '', '', '', ''])
    rows.push(['', '', '', '', '', ''])
  })

  return {
    headers: headers,
    rows: rows
  }
}

// 生成Excel文件
async function generateExcel(data) {
  const { headers, rows } = data
  
  // 创建工作簿
  const workbook = XLSX.utils.book_new()
  
  // 创建工作表数据
  const worksheetData = rows
  
  // 创建工作表
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData)
  
  // 设置列宽
  const colWidths = [
    { wch: 8 },   // 序号
    { wch: 20 },  // 名称及规格
    { wch: 8 },   // 单位
    { wch: 10 },  // 数量
    { wch: 12 },  // 单价
    { wch: 15 }   // 金额
  ]
  worksheet['!cols'] = colWidths
  
  // 添加工作表到工作簿
  XLSX.utils.book_append_sheet(workbook, worksheet, '送货单')
  
  // 生成Excel文件buffer
  const excelBuffer = XLSX.write(workbook, { 
    type: 'buffer', 
    bookType: 'xlsx' 
  })
  
  return excelBuffer
} 