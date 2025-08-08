// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 云函数入口函数
exports.main = async (event, context) => {
  console.log('getPhoneNumber event:', event);
  console.log('getPhoneNumber context:', context);
  
  // 检查参数
  if (!event.cloudID) {
    console.error('cloudID is missing from event:', event);
    return {
      success: false,
      error: 'cloudID is required',
      event: event
    };
  }
  
  // 检查cloudID格式
  if (typeof event.cloudID !== 'string') {
    console.error('cloudID is not a string:', typeof event.cloudID, event.cloudID);
    return {
      success: false,
      error: 'cloudID must be a string',
      cloudIDType: typeof event.cloudID,
      cloudID: event.cloudID
    };
  }
  
  try {
    console.log('Calling cloud.getOpenData with cloudID:', event.cloudID);
    
    const result = await cloud.getOpenData({
      list: [event.cloudID],
    });
    
    console.log('getOpenData result:', result);
    
    if (!result || !result.list || !result.list[0]) {
      console.error('Invalid result format:', result);
      return {
        success: false,
        error: 'Invalid result format from getOpenData',
        result: result
      };
    }
    
    return {
      success: true,
      result: result
    };
    
  } catch (error) {
    console.error('getOpenData error:', error);
    return {
      success: false,
      error: error.message,
      stack: error.stack
    };
  }
}