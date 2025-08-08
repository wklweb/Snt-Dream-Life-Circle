// pages/deliveryHistory/deliveryHistory.js
Page({
  data: {
    // 筛选条件
    filters: {
      status: '',
      startDate: '',
      endDate: '',
      supplierName: ''
    },
    // 送货单列表
    deliveryList: [],
    // 分页信息
    pagination: {
      page: 1,
      pageSize: 20,
      hasMore: true,
      total: 0
    },
    // 加载状态
    loading: false,
    // 筛选面板显示状态
    showFilterPanel: false,
    // 下载状态
    downloading: false,
    downloadProgress: 0,
    // 选中状态
    selectedItems: [],
    isSelectMode: false
  },

  onLoad: function (options) {
    // 移除登录限制，允许用户浏览功能
    
    this.loadDeliveryOrders();
  },

  // 加载送货单列表
  loadDeliveryOrders: function(isRefresh = false) {
    if (this.data.loading) return;
    
    this.setData({
      loading: true
    });

    const page = isRefresh ? 1 : this.data.pagination.page;
    
    wx.cloud.callFunction({
      name: 'getDeliveryOrders',
      data: {
        page: page,
        pageSize: this.data.pagination.pageSize,
        ...this.data.filters
      }
    }).then(res => {
      if (res.result.success) {
        const newList = isRefresh ? res.result.data.list : [...this.data.deliveryList, ...res.result.data.list];
        
        this.setData({
          deliveryList: newList,
          pagination: {
            page: res.result.data.page,
            pageSize: res.result.data.pageSize,
            hasMore: res.result.data.hasMore,
            total: res.result.data.total
          },
          loading: false
        });
      } else {
        wx.showToast({
          title: res.result.message || '加载失败',
          icon: 'none',
          duration: 2000
        });
        this.setData({
          loading: false
        });
      }
    }).catch(err => {
      console.error('加载失败:', err);
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none',
        duration: 2000
      });
      this.setData({
        loading: false
      });
    });
  },

  // 下拉刷新
  onPullDownRefresh: function() {
    this.loadDeliveryOrders(true);
    wx.stopPullDownRefresh();
  },

  // 触底加载更多
  onReachBottom: function() {
    if (this.data.pagination.hasMore && !this.data.loading) {
      this.setData({
        'pagination.page': this.data.pagination.page + 1
      });
      this.loadDeliveryOrders();
    }
  },

  // 切换筛选面板
  toggleFilterPanel: function() {
    this.setData({
      showFilterPanel: !this.data.showFilterPanel
    });
  },

  // 更新筛选条件
  updateFilter: function(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    
    this.setData({
      [`filters.${field}`]: value
    });
  },

  // 应用筛选
  applyFilter: function() {
    this.setData({
      showFilterPanel: false,
      'pagination.page': 1
    });
    this.loadDeliveryOrders(true);
  },

  // 重置筛选
  resetFilter: function() {
    this.setData({
      filters: {
        status: '',
        startDate: '',
        endDate: '',
        supplierName: ''
      },
      showFilterPanel: false,
      'pagination.page': 1
    });
    this.loadDeliveryOrders(true);
  },

  // 查看送货单详情
  viewDetail: function(e) {
    const index = e.currentTarget.dataset.index;
    const delivery = this.data.deliveryList[index];
    
    wx.showModal({
      title: `送货单详情 - ${delivery.deliveryInfo.deliveryNo}`,
      content: `供应商：${delivery.supplierInfo.name}\n联系电话：${delivery.supplierInfo.phone}\n地址：${delivery.supplierInfo.address}\n菜品数量：${delivery.foodList.length}种\n总金额：¥${delivery.totalAmount}\n状态：${delivery.status}`,
      showCancel: false,
      confirmText: '知道了'
    });
  },

  // 导出数据
  exportData: function() {
    this.setData({
      downloading: true,
      downloadProgress: 0
    });
    
    wx.showLoading({
      title: '导出中...',
      mask: true
    });
    
    // 模拟进度
    const progressTimer = setInterval(() => {
      const progress = this.data.downloadProgress + 10;
      this.setData({
        downloadProgress: progress > 90 ? 90 : progress
      });
    }, 200);
    
    wx.cloud.callFunction({
      name: 'exportDeliveryOrders',
      data: this.data.filters
    }).then(res => {
      clearInterval(progressTimer);
      this.setData({
        downloading: false,
        downloadProgress: 100
      });
      
      wx.hideLoading();
      
      if (res.result.success) {
        // 保存下载记录
        this.saveDownloadRecord(
          res.result.data.fileID, 
          res.result.data.fileName, 
          res.result.data.fileID // 临时使用fileID作为下载链接
        );
        
        // 显示成功提示
        wx.showModal({
          title: '导出成功',
          content: `已导出 ${res.result.data.recordCount} 条记录\n文件名：${res.result.data.fileName}`,
          confirmText: '下载文件',
          cancelText: '取消',
          success: (modalRes) => {
            if (modalRes.confirm) {
              // 下载文件
              this.downloadFile(res.result.data.fileID, res.result.data.fileName);
            }
          }
        });
      } else {
        wx.showToast({
          title: res.result.message || '导出失败',
          icon: 'none',
          duration: 2000
        });
      }
    }).catch(err => {
      clearInterval(progressTimer);
      this.setData({
        downloading: false,
        downloadProgress: 0
      });
      
      wx.hideLoading();
      console.error('导出失败:', err);
      wx.showToast({
        title: '导出失败，请重试',
        icon: 'none',
        duration: 2000
      });
    });
  },

  // 切换选择模式
  toggleSelectMode: function() {
    const newSelectMode = !this.data.isSelectMode;
    
    if (newSelectMode) {
      // 进入选择模式
      this.setData({
        isSelectMode: true,
        selectedItems: []
      });
      
      wx.showToast({
        title: '已进入选择模式',
        icon: 'success',
        duration: 1000
      });
    } else {
      // 退出选择模式
      this.setData({
        isSelectMode: false,
        selectedItems: []
      });
      
      wx.showToast({
        title: '已退出选择模式',
        icon: 'none',
        duration: 1000
      });
    }
  },

  // 选中/取消选中项目
  toggleSelectItem: function(e) {
    const index = parseInt(e.currentTarget.dataset.index);
    const selectedItems = [...this.data.selectedItems];
    const isSelected = selectedItems.includes(index);
    
    if (isSelected) {
      // 取消选中
      const newSelectedItems = selectedItems.filter(item => item !== index);
      this.setData({
        selectedItems: newSelectedItems
      });
      
      // 显示取消选中提示
      wx.showToast({
        title: '已取消选中',
        icon: 'none',
        duration: 1000
      });
    } else {
      // 选中
      selectedItems.push(index);
      this.setData({
        selectedItems: selectedItems
      });
      
      // 显示选中提示
      wx.showToast({
        title: '已选中',
        icon: 'success',
        duration: 1000
      });
    }
  },

  // 全选/取消全选
  toggleSelectAll: function() {
    if (this.data.selectedItems.length === this.data.deliveryList.length) {
      // 取消全选
      this.setData({
        selectedItems: []
      });
      
      wx.showToast({
        title: '已取消全选',
        icon: 'none',
        duration: 1000
      });
    } else {
      // 全选
      const allIndexes = this.data.deliveryList.map((_, index) => index);
      this.setData({
        selectedItems: allIndexes
      });
      
      wx.showToast({
        title: `已全选 ${allIndexes.length} 项`,
        icon: 'success',
        duration: 1000
      });
    }
  },

  // 导出选中的送货单
  exportSelectedData: function() {
    if (this.data.selectedItems.length === 0) {
      wx.showToast({
        title: '请先选择要导出的送货单',
        icon: 'none',
        duration: 2000
      });
      return;
    }

    this.setData({
      downloading: true,
      downloadProgress: 0
    });
    
    wx.showLoading({
      title: '导出中...',
      mask: true
    });
    
    // 模拟进度
    const progressTimer = setInterval(() => {
      const progress = this.data.downloadProgress + 10;
      this.setData({
        downloadProgress: progress > 90 ? 90 : progress
      });
    }, 200);
    
    // 获取选中的送货单数据
    const selectedOrders = this.data.selectedItems.map(index => this.data.deliveryList[index]);
    
    wx.cloud.callFunction({
      name: 'exportDeliveryOrders',
      data: {
        selectedOrders: selectedOrders,
        ...this.data.filters
      }
    }).then(res => {
      clearInterval(progressTimer);
      this.setData({
        downloading: false,
        downloadProgress: 100,
        isSelectMode: false,
        selectedItems: []
      });
      
      wx.hideLoading();
      
      if (res.result.success) {
        // 保存下载记录
        this.saveDownloadRecord(
          res.result.data.fileID, 
          res.result.data.fileName, 
          res.result.data.fileID
        );
        
        // 显示成功提示
        wx.showModal({
          title: '导出成功',
          content: `已导出 ${res.result.data.recordCount} 条记录\n文件名：${res.result.data.fileName}`,
          confirmText: '下载文件',
          cancelText: '取消',
          success: (modalRes) => {
            if (modalRes.confirm) {
              // 下载文件
              this.downloadFile(res.result.data.fileID, res.result.data.fileName);
            }
          }
        });
      } else {
        wx.showToast({
          title: res.result.message || '导出失败',
          icon: 'none',
          duration: 2000
        });
      }
    }).catch(err => {
      clearInterval(progressTimer);
      this.setData({
        downloading: false,
        downloadProgress: 0
      });
      
      wx.hideLoading();
      console.error('导出失败:', err);
      wx.showToast({
        title: '导出失败，请重试',
        icon: 'none',
        duration: 2000
      });
    });
  },

  // 下载文件
  downloadFile: function(fileID, fileName) {
    // 先获取下载链接
    wx.showLoading({
      title: '获取链接中...',
      mask: true
    });
    
    wx.cloud.getTempFileURL({
      fileList: [fileID]
    }).then(res => {
      wx.hideLoading();
      
      if (res.fileList && res.fileList[0].tempFileURL) {
        const downloadUrl = res.fileList[0].tempFileURL;
        
        // 更新下载记录中的实际链接
        this.updateDownloadRecord(fileID, downloadUrl);
        
        // 显示下载选项
        wx.showActionSheet({
          itemList: ['复制下载链接', '生成二维码', '分享给好友', '在浏览器中打开'],
          success: (actionRes) => {
            switch (actionRes.tapIndex) {
              case 0:
                this.copyDownloadLink(downloadUrl);
                break;
              case 1:
                this.generateQRCode(downloadUrl, fileName);
                break;
              case 2:
                this.shareFile(downloadUrl, fileName);
                break;
              case 3:
                this.openInBrowser(downloadUrl);
                break;
            }
          }
        });
      } else {
        wx.showToast({
          title: '获取链接失败',
          icon: 'none',
          duration: 2000
        });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('获取下载链接失败:', err);
      wx.showToast({
        title: '获取链接失败',
        icon: 'none',
        duration: 2000
      });
    });
  },

  // 更新下载记录
  updateDownloadRecord: function(fileID, downloadUrl) {
    const downloadHistory = wx.getStorageSync('downloadHistory') || [];
    const index = downloadHistory.findIndex(item => item.fileID === fileID);
    
    if (index !== -1) {
      downloadHistory[index].downloadUrl = downloadUrl;
      wx.setStorageSync('downloadHistory', downloadHistory);
    }
  },

  // 复制下载链接
  copyDownloadLink: function(downloadUrl) {
    wx.setClipboardData({
      data: downloadUrl,
      success: () => {
        wx.showModal({
          title: '链接已复制',
          content: '文件下载链接已复制到剪贴板\n请在浏览器中打开链接下载文件',
          showCancel: false,
          confirmText: '知道了'
        });
      }
    });
  },

  // 在浏览器中打开
  openInBrowser: function(downloadUrl) {
    wx.showModal({
      title: '在浏览器中打开',
      content: '即将跳转到浏览器下载文件\n请确保您的设备已安装浏览器',
      confirmText: '确定',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 复制链接并提示用户
          wx.setClipboardData({
            data: downloadUrl,
            success: () => {
              wx.showModal({
                title: '链接已复制',
                content: '下载链接已复制到剪贴板\n请在浏览器中粘贴链接并访问',
                showCancel: false,
                confirmText: '知道了'
              });
            }
          });
        }
      }
    });
  },

  // 生成二维码
  generateQRCode: function(downloadUrl, fileName) {
    wx.showLoading({
      title: '生成二维码中...',
      mask: true
    });
    
    // 使用微信小程序的二维码生成API
    wx.request({
      url: 'https://api.qrserver.com/v1/create-qr-code/',
      data: {
        size: '200x200',
        data: downloadUrl
      },
      success: (res) => {
        wx.hideLoading();
        
        // 显示二维码预览
        wx.showModal({
          title: '二维码已生成',
          content: `扫描二维码即可下载文件：${fileName}\n\n是否保存到相册？`,
          confirmText: '保存',
          cancelText: '取消',
          success: (modalRes) => {
            if (modalRes.confirm) {
              // 保存二维码到相册
              wx.saveImageToPhotosAlbum({
                filePath: res.data,
                success: () => {
                  wx.showToast({
                    title: '二维码已保存',
                    icon: 'success',
                    duration: 2000
                  });
                },
                fail: () => {
                  wx.showToast({
                    title: '保存失败，请检查权限',
                    icon: 'none',
                    duration: 2000
                  });
                }
              });
            }
          }
        });
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({
          title: '生成二维码失败',
          icon: 'none',
          duration: 2000
        });
      }
    });
  },

  // 分享文件
  shareFile: function(downloadUrl, fileName) {
    wx.showModal({
      title: '分享文件',
      content: `文件：${fileName}\n\n分享方式：\n1. 复制链接分享\n2. 生成二维码分享\n3. 通过微信分享`,
      confirmText: '复制链接',
      cancelText: '生成二维码',
      success: (modalRes) => {
        if (modalRes.confirm) {
          // 复制链接
          wx.setClipboardData({
            data: downloadUrl,
            success: () => {
              wx.showToast({
                title: '链接已复制',
                icon: 'success',
                duration: 2000
              });
            }
          });
        } else {
          // 生成二维码
          this.generateQRCode(downloadUrl, fileName);
        }
      }
    });
  },

  // 删除送货单
  deleteDelivery: function(e) {
    const index = e.currentTarget.dataset.index;
    const delivery = this.data.deliveryList[index];
    
    wx.showModal({
      title: '确认删除',
      content: `确定要删除送货单 ${delivery.deliveryInfo.deliveryNo} 吗？`,
      success: (res) => {
        if (res.confirm) {
          // 这里可以调用删除云函数
          wx.showToast({
            title: '删除功能待实现',
            icon: 'none',
            duration: 2000
          });
        }
      }
    });
  },

  // 显示下载历史
  showDownloadHistory: function() {
    wx.showModal({
      title: '下载历史',
      content: '查看最近导出的文件列表',
      confirmText: '查看',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.getDownloadHistory();
        }
      }
    });
  },

  // 获取下载历史
  getDownloadHistory: function() {
    // 这里可以从本地存储或云数据库获取下载历史
    const downloadHistory = wx.getStorageSync('downloadHistory') || [];
    
    if (downloadHistory.length === 0) {
      wx.showModal({
        title: '暂无下载记录',
        content: '您还没有导出过文件',
        showCancel: false,
        confirmText: '知道了'
      });
      return;
    }

    // 显示下载历史列表
    this.showDownloadList(downloadHistory);
  },

  // 显示下载列表
  showDownloadList: function(downloadHistory) {
    const itemList = downloadHistory.map(item => 
      `${item.fileName} (${item.date})`
    );
    
    wx.showActionSheet({
      itemList: itemList,
      success: (res) => {
        const selectedItem = downloadHistory[res.tapIndex];
        this.redownloadFile(selectedItem);
      }
    });
  },

  // 重新下载文件
  redownloadFile: function(fileItem) {
    wx.showModal({
      title: '重新下载',
      content: `文件：${fileItem.fileName}\n\n选择下载方式：`,
      confirmText: '复制链接',
      cancelText: '生成二维码',
      success: (res) => {
        if (res.confirm) {
          // 复制链接
          wx.setClipboardData({
            data: fileItem.downloadUrl,
            success: () => {
              wx.showToast({
                title: '链接已复制',
                icon: 'success',
                duration: 2000
              });
            }
          });
        } else {
          // 生成二维码
          this.generateQRCode(fileItem.downloadUrl, fileItem.fileName);
        }
      }
    });
  },

  // 保存下载记录
  saveDownloadRecord: function(fileID, fileName, downloadUrl) {
    const downloadHistory = wx.getStorageSync('downloadHistory') || [];
    
    const newRecord = {
      fileID: fileID,
      fileName: fileName,
      downloadUrl: downloadUrl,
      date: new Date().toLocaleString()
    };
    
    // 添加到历史记录开头
    downloadHistory.unshift(newRecord);
    
    // 只保留最近10条记录
    if (downloadHistory.length > 10) {
      downloadHistory.splice(10);
    }
    
    wx.setStorageSync('downloadHistory', downloadHistory);
  }
}); 