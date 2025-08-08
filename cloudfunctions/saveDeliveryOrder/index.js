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
      supplierInfo,
      deliveryInfo,
      foodList,
      totalAmount
    } = event

    // 数据验证
    if (!supplierInfo || !supplierInfo.name) {
      return {
        success: false,
        message: '供应商信息不完整'
      }
    }

    if (!foodList || foodList.length === 0) {
      return {
        success: false,
        message: '菜品列表不能为空'
      }
    }

    if (!deliveryInfo || !deliveryInfo.deliveryNo) {
      return {
        success: false,
        message: '送货单号不能为空'
      }
    }

    // 构建送货单数据
    const deliveryOrder = {
      _openid: wxContext.OPENID,
      supplierInfo: supplierInfo,
      deliveryInfo: deliveryInfo,
      foodList: foodList,
      totalAmount: totalAmount,
      status: '已提交',
      createTime: db.serverDate(),
      updateTime: db.serverDate()
    }

    // 保存到数据库
    const result = await db.collection('delivery_orders').add({
      data: deliveryOrder
    })

    // 发送通知
    await sendNotification(deliveryOrder)

    return {
      success: true,
      message: '送货单保存成功',
      data: {
        _id: result._id,
        deliveryNo: deliveryInfo.deliveryNo
      }
    }

  } catch (error) {
    console.error('保存送货单失败:', error)
    return {
      success: false,
      message: '保存失败，请重试',
      error: error.message
    }
  }
}

// 发送通知
async function sendNotification(deliveryOrder) {
  try {
    // 这里可以添加通知逻辑，比如发送邮件或短信
    console.log('送货单通知:', deliveryOrder)
  } catch (error) {
    console.error('发送通知失败:', error)
  }
} 