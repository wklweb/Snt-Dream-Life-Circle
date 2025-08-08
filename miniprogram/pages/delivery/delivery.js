// pages/delivery/delivery.js
Page({
  data: {
    supplierInfo: { name: '' },
    deliveryInfo: { date: '', deliveryNo: '' },
    foodList: [],
    currentFood: { name: '', weight: '', unitPrice: '', totalPrice: '' },
    totalAmount: 0,
    formValid: false
  },

  onLoad: function (options) {
    // 移除登录限制，允许用户浏览功能
    this.generateDeliveryNo();
    this.setCurrentDate();
  },

  generateDeliveryNo: function() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hour = String(now.getHours()).padStart(2, '0');
    const minute = String(now.getMinutes()).padStart(2, '0');
    const second = String(now.getSeconds()).padStart(2, '0');
    const deliveryNo = `DH${year}${month}${day}${hour}${minute}${second}`;
    this.setData({ 'deliveryInfo.deliveryNo': deliveryNo });
  },

  setCurrentDate: function() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    this.setData({ 'deliveryInfo.date': `${year}-${month}-${day}` });
  },

  inputSupplierInfo: function(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({ [`supplierInfo.${field}`]: value });
    this.validateForm();
  },

  inputFoodInfo: function(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({ [`currentFood.${field}`]: value });
    if (field === 'weight' || field === 'unitPrice') {
      this.calculateTotalPrice();
    }
  },

  calculateTotalPrice: function() {
    const weight = parseFloat(this.data.currentFood.weight) || 0;
    const unitPrice = parseFloat(this.data.currentFood.unitPrice) || 0;
    const totalPrice = weight * unitPrice;
    this.setData({ 'currentFood.totalPrice': totalPrice.toFixed(2) });
  },

  addFood: function() {
    const currentFood = this.data.currentFood;
    if (!currentFood.name || !currentFood.weight || !currentFood.unitPrice) {
      wx.showToast({ title: '请填写完整的菜品信息', icon: 'none', duration: 2000 });
      return;
    }
    
    const foodList = [...this.data.foodList];
    foodList.push({ ...currentFood, id: Date.now() });
    
    const totalAmount = foodList.reduce((sum, food) => {
      return sum + (parseFloat(food.totalPrice) || 0);
    }, 0);
    
    const emptyFood = { name: '', weight: '', unitPrice: '', totalPrice: '' };
    
    this.setData({
      foodList: foodList,
      currentFood: emptyFood,
      totalAmount: totalAmount.toFixed(2)
    });
    
    this.validateForm();
    wx.showToast({ title: '菜品已添加', icon: 'success', duration: 1500 });
  },

  deleteFood: function(e) {
    const index = e.currentTarget.dataset.index;
    const foodList = [...this.data.foodList];
    foodList.splice(index, 1);
    
    const totalAmount = foodList.reduce((sum, food) => {
      return sum + (parseFloat(food.totalPrice) || 0);
    }, 0);
    
    this.setData({
      foodList: foodList,
      totalAmount: totalAmount.toFixed(2)
    });
    
    this.validateForm();
  },

  validateForm: function() {
    const supplierInfo = this.data.supplierInfo;
    const foodList = this.data.foodList;
    const isValid = supplierInfo.name && foodList.length > 0;
    this.setData({ formValid: isValid });
  },

  submitDelivery: function() {
    if (!this.data.formValid) {
      wx.showToast({ title: '请完善所有信息', icon: 'none', duration: 2000 });
      return;
    }
    
    wx.showModal({
      title: '确认提交',
      content: '确定要提交这份送货单吗？',
      success: (res) => {
        if (res.confirm) {
          this.saveDeliveryOrder();
        }
      }
    });
  },

  saveDeliveryOrder: function() {
    wx.showLoading({ title: '提交中...', mask: true });
    
    wx.cloud.callFunction({
      name: 'saveDeliveryOrder',
      data: {
        supplierInfo: this.data.supplierInfo,
        deliveryInfo: this.data.deliveryInfo,
        foodList: this.data.foodList,
        totalAmount: this.data.totalAmount
      }
    }).then(res => {
      wx.hideLoading();
      if (res.result.success) {
        wx.showToast({ title: '提交成功', icon: 'success', duration: 2000 });
        this.resetForm();
        wx.showModal({
          title: '提交成功',
          content: `送货单号：${res.result.data.deliveryNo}\n已保存到数据库`,
          showCancel: false,
          confirmText: '知道了'
        });
      } else {
        wx.showToast({ title: res.result.message || '提交失败', icon: 'none', duration: 2000 });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('保存失败:', err);
      wx.showToast({ title: '提交失败，请重试', icon: 'none', duration: 2000 });
    });
  },

  resetForm: function() {
    this.setData({
      supplierInfo: { name: '' },
      foodList: [],
      currentFood: { name: '', weight: '', unitPrice: '', totalPrice: '' },
      totalAmount: 0,
      formValid: false
    });
    this.generateDeliveryNo();
    this.setCurrentDate();
  },

  previewDelivery: function() {
    if (this.data.foodList.length === 0) {
      wx.showToast({ title: '暂无菜品信息', icon: 'none', duration: 2000 });
      return;
    }
    wx.showModal({
      title: '送货单预览',
      content: `供应商：${this.data.supplierInfo.name}\n菜品数量：${this.data.foodList.length}种\n总金额：¥${this.data.totalAmount}`,
      showCancel: false,
      confirmText: '知道了'
    });
  },

  goToHistory: function() {
    wx.navigateTo({ url: '/pages/deliveryHistory/deliveryHistory' });
  }
}); 