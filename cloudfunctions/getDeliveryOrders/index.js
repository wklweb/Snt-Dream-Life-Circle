// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    const {
      page = 1,
      pageSize = 20,
      status,
      startDate,
      endDate,
      supplierName
    } = event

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

    // 计算跳过的记录数
    const skip = (page - 1) * pageSize

    // 查询数据
    const result = await db.collection('delivery_orders')
      .where(query)
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get()

    // 查询总数
    const countResult = await db.collection('delivery_orders')
      .where(query)
      .count()

    return {
      success: true,
      data: {
        list: result.data,
        total: countResult.total,
        page: page,
        pageSize: pageSize,
        hasMore: result.data.length === pageSize
      }
    }

  } catch (error) {
    console.error('查询送货单失败:', error)
    return {
      success: false,
      message: '查询失败，请重试',
      error: error.message
    }
  }
} 