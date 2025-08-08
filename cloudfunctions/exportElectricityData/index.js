// 云函数入口文件
const cloud = require('wx-server-sdk')
const xlsx = require('node-xlsx')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const { type, roomId } = event
  
  try {
    let data = []
    
    if (type === 'all') {
      // 导出所有房间数据
      data = await exportAllRoomsData()
    } else if (type === 'room') {
      // 导出单个房间数据
      data = await exportSingleRoomData(roomId)
    }
    
    // 生成Excel文件
    const buffer = xlsx.build([{
      name: '电费数据',
      data: data
    }])
    
    // 上传到云存储
    const fileName = type === 'all' ? '所有房间电费数据.xlsx' : '房间电费数据.xlsx'
    const uploadResult = await cloud.uploadFile({
      cloudPath: `exports/${Date.now()}_${fileName}`,
      fileContent: buffer
    })
    
    return {
      success: true,
      fileID: uploadResult.fileID,
      fileName: fileName
    }
    
  } catch (error) {
    console.error('导出失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 导出所有房间数据
async function exportAllRoomsData() {
  const rooms = await db.collection('electricity_rooms').get()
  
  // 表头
  const headers = ['序号', '房间号', '时间（年月）', '用电度数']
  const data = [headers]
  
  let index = 1
  
  for (const room of rooms.data) {
    const records = room.usageRecords || []
    
    for (const record of records) {
      data.push([
        index,
        room.roomNumber,
        record.date,
        record.usage
      ])
      index++
    }
  }
  
  return data
}

// 导出单个房间数据
async function exportSingleRoomData(roomId) {
  const room = await db.collection('electricity_rooms').doc(roomId).get()
  
  // 表头
  const headers = ['序号', '房间号', '时间（年月）', '用电度数']
  const data = [headers]
  
  const records = room.data.usageRecords || []
  
  records.forEach((record, index) => {
    data.push([
      index + 1,
      room.data.roomNumber,
      record.date,
      record.usage
    ])
  })
  
  return data
} 