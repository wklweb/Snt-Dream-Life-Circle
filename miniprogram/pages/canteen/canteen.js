// pages/canteen/canteen.js
Page({
  data: {
    // 页面数据
  },

  onLoad: function (options) {
    // 移除登录限制，允许用户浏览功能
  },

  // 跳转到送货单功能
  goToDelivery: function() {
    wx.navigateTo({
      url: '/pages/delivery/delivery'
    });
  },

  // 页面显示
  onShow: function() {
    // 页面显示时的逻辑
  },

  // 页面隐藏
  onHide: function() {
    // 页面隐藏时的逻辑
  }
}); 