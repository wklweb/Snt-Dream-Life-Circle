// pages/dormitory/dormitory.js
Page({
  data: {
    // 页面数据
  },

  onLoad: function (options) {
    // 移除登录限制，允许用户浏览功能
  },

  // 跳转到电费统计功能
  goToElectricity: function() {
    wx.navigateTo({
      url: '/pages/electricity/electricity'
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