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
    // 初始化系统配置
    const configData = {
      "_id": "cd045e75615aebff131fa17a4315382b",
      "systemname": "机房报修助手",
      "_createTime": 1633348607778,
      "_updateTime": 1662429116786,
      "cloudid": "ding******ea2449d",
      "mch_id": "16*****57",
      "cloudName": "1",
      "aboutText": "机房报修助手是为了方便大家对机房进行故障实时上报的平台，致力于建立一个实时、精准、快速的维修上报体系，解决了同学们报修困难、修复慢等问题，使同学们可以快速实时的精准上报机器故障情况！",
      "kefu_phone": "18211390293",
      "version": "V4.0.0",
      "kefu_wechat": "no_love_2023",
      "imageUrl": "cloud://sushebaoxiu-1gp86pqhbdd351bc.7375-sushebaoxiu-1gp86pqhbdd351bc-1305393720/cloudbase-cms/upload/2022-03-16/fdfqp3p0gris3h2nov7wltxpikre8si2_.png",
      "path": "/pages/index/index",
      "title": "工单报修系统全面升级，快来围观！",
      "logo": "cloud://sushebaoxiu-1gp86pqhbdd351bc.7375-sushebaoxiu-1gp86pqhbdd351bc-1305393720/cloudbase-cms/upload/2022-03-16/ztczirc5mlpadf304menp9c1g9d67l7l_.png",
      "handle_notice": "4I4h0-*********uKJGbeImwtEE",
      "apply_notice": "yT-oyIq2A********1BWG8DzW65SETI"
    }

    // 初始化短信配置
    const smsData = {
      "_id": "ca780ad562f9bd7b11227ba906de8c4d",
      "admin_remindText": "有新的维修订单，请您尽快查看并处理该订单！祝您维修顺利~",
      "isopen": true,
      "sms_url": "h5/jump-mp.html",
      "user_orderText": "您上报的维修工单已被工程师接单了，请您耐心等待~",
      "user_remindText": "您上报故障已维修完成，如有问题联系工程师，祝您生活愉快！",
      "_createTime": 1660534139100,
      "_updateTime": 1660619359275
    }

    const result = {
      success: true,
      message: '数据库初始化完成',
      data: {}
    }

    // 尝试创建或更新配置数据
    try {
      await db.collection('c_config').doc(configData._id).set({
        data: configData
      })
      result.data.config = '系统配置已创建'
    } catch (error) {
      console.log('创建系统配置失败:', error)
      result.data.config = '系统配置创建失败，请手动创建 c_config 集合'
    }

    // 尝试创建或更新短信配置
    try {
      await db.collection('c_sms').doc(smsData._id).set({
        data: smsData
      })
      result.data.sms = '短信配置已创建'
    } catch (error) {
      console.log('创建短信配置失败:', error)
      result.data.sms = '短信配置创建失败，请手动创建 c_sms 集合'
    }

    return result

  } catch (error) {
    console.error('数据库初始化失败:', error)
    return {
      success: false,
      message: '数据库初始化失败',
      error: error.message
    }
  }
} 