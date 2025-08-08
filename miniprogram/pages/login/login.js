const app = getApp();
const accountInfo = wx.getAccountInfoSync();
const db = wx.cloud.database();
let _this;
Page({

  /**
   * 页面的初始数据
   */
  data: {
    is_agree: false, // 默认不同意
    showCustomModal: false, // 控制自定义弹窗显示
    laws: '用户服务协议和隐私政策\n\n1. 服务说明\n本小程序提供维修管理服务，不收集用户身份信息。用户信息仅用于提供维修服务，不会用于其他用途。\n\n2. 信息存储\n存储地点：境内\n存储期限：小程序停止运营后及时删除\n\n3. 信息使用\n仅用于提供维修服务，不会用于其他用途。不会收集或存储用户手机号、头像、昵称等身份信息。\n\n4. 信息保护\n承诺不会主动共享或转让用户信息至第三方。不会对外公开披露用户信息。如有投诉建议，请联系开发者或向微信投诉。',
  },
  
  agree() {
    this.setData({
      is_agree: !this.data.is_agree
    })
  },
  
  showLaw() {
    console.log('showLaw function called');
    this.setData({
      showCustomModal: true
    });
  },

  // 隐藏自定义弹窗
  hideCustomModal() {
    this.setData({
      showCustomModal: false
    });
  },

  // 同意自定义弹窗
  agreeCustomModal() {
    this.setData({
      is_agree: true,
      showCustomModal: false
    });
    
    // 保存同意状态到本地存储
    wx.setStorageSync('isAgreed', true);
    
    wx.showToast({
      title: '已同意协议',
      icon: 'success',
      duration: 2000
    });
  },

  // 确认登录
  confirmLogin() {
    if (this.data.is_agree == false) {
      wx.showModal({
        title: '提示',
        content: '请先阅读并同意《用户服务协议》和《隐私政策》',
        confirmText: '查看协议',
        success: (res) => {
          if (res.confirm) {
            this.showLaw();
          }
        }
      });
      return;
    }
    
    // 保存同意状态并跳转到首页
    wx.setStorageSync('isAgreed', true);
    wx.switchTab({
      url: '/pages/index/index',
    });
  },

  onLoad: function (options) {
    _this = this
  },

  backToindex() {
    wx.switchTab({
      url: '/pages/index/index',
    })
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady: function () {

  },

})