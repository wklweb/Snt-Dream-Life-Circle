// pages/roomDetail/roomDetail.js
const db = wx.cloud.database()

Page({
  data: {
    roomId: '',
    roomNumber: '',
    roomName: '',
    totalRecords: 0,
    latestUsage: 0,
    averageUsage: 0,
    usageRecords: [],
    showAddRecordModal: false,
    inputData: {
      date: '',
      usage: '',
      remark: ''
    },
    uploadImages: [],
    // 添加角色权限相关数据
    userRole: '',
    isAdmin: false,
    openid: ''
  },

  onLoad: function (options) {
    const { roomId, roomNumber, roomName } = options;
    
    this.setData({
      roomId: roomId,
      roomNumber: roomNumber,
      roomName: roomName || ''
    });

    // 获取用户信息和角色
    this.getUserInfo();
    this.loadRoomDetail();
  },

  // 获取用户信息和角色
  getUserInfo: function() {
    wx.cloud.callFunction({
      name: 'login'
    }).then(res => {
      const openid = res.result.openid;
      this.setData({
        openid: openid
      });
      
      // 获取用户角色
      this.getUserRole(openid);
    }).catch(err => {
      console.error('获取用户信息失败:', err);
    });
  },

  // 获取用户角色
  getUserRole: function(openid) {
    db.collection('c_role').where({
      openid: openid,
      role: '超级管理员',
      using: true
    }).get().then(res => {
      if (res.data.length > 0) {
        this.setData({
          userRole: '超级管理员',
          isAdmin: true
        });
      } else {
        this.setData({
          userRole: '普通用户',
          isAdmin: false
        });
      }
    }).catch(err => {
      console.error('获取用户角色失败:', err);
      this.setData({
        userRole: '普通用户',
        isAdmin: false
      });
    });
  },

  // 加载房间详情
  loadRoomDetail: function() {
    wx.showLoading({
      title: '加载中...',
      mask: true
    });

    db.collection('electricity_rooms').doc(this.data.roomId).get({
      success: (res) => {
        const room = res.data;
        const records = room.usageRecords || [];
        
        // 按时间倒序排列记录
        const sortedRecords = records.sort((a, b) => {
          return new Date(b.createTime) - new Date(a.createTime);
        });

        // 计算统计信息
        const totalRecords = records.length;
        const latestUsage = totalRecords > 0 ? records[totalRecords - 1].usage : 0;
        const averageUsage = totalRecords > 0 ? Math.round(records.reduce((sum, record) => sum + record.usage, 0) / totalRecords) : 0;

        // 格式化记录时间
        const formattedRecords = sortedRecords.map(record => ({
          ...record,
          createTime: this.formatDate(new Date(record.createTime))
        }));

        this.setData({
          usageRecords: formattedRecords,
          totalRecords: totalRecords,
          latestUsage: latestUsage,
          averageUsage: averageUsage
        });

        wx.hideLoading();
      },
      fail: (err) => {
        console.error('加载房间详情失败:', err);
        wx.hideLoading();
        wx.showToast({
          title: '加载失败',
          icon: 'none',
          duration: 2000
        });
      }
    });
  },

  // 格式化日期
  formatDate: function(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hour}:${minute}`;
  },

  // 格式化日期为picker格式（只显示月份）
  formatDateForPicker: function(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  },

  // 显示添加记录表单
  showAddRecordForm: function() {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '权限不足，仅管理员可操作',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    this.setData({
      showAddRecordModal: true,
      inputData: {
        date: this.formatDateForPicker(new Date()),
        usage: '',
        remark: ''
      },
      uploadImages: []
    });
  },

  // 隐藏添加记录表单
  hideAddRecordForm: function() {
    this.setData({
      showAddRecordModal: false
    });
  },

  // 阻止事件冒泡
  stopPropagation: function() {
    // 阻止事件冒泡
  },

  // 日期选择变化
  onDateChange: function(e) {
    this.setData({
      'inputData.date': e.detail.value
    });
  },

  // 输入数据变化
  onInputChange: function(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({
      [`inputData.${field}`]: value
    });
  },

  // 选择图片
  chooseImage: function() {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '权限不足，仅管理员可操作',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    wx.chooseImage({
      count: 3 - this.data.uploadImages.length,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const newImages = [...this.data.uploadImages, ...res.tempFilePaths];
        this.setData({
          uploadImages: newImages
        });
      }
    });
  },

  // 删除上传图片
  deleteUploadImage: function(e) {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '权限不足，仅管理员可操作',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    const index = e.currentTarget.dataset.index;
    const images = [...this.data.uploadImages];
    images.splice(index, 1);
    this.setData({
      uploadImages: images
    });
  },

  // 预览上传图片
  previewUploadImage: function(e) {
    const url = e.currentTarget.dataset.url;
    wx.previewImage({
      current: url,
      urls: this.data.uploadImages
    });
  },

  // 提交添加记录
  submitAddRecord: function() {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '权限不足，仅管理员可操作',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    const { inputData, uploadImages } = this.data;
    
    if (!inputData.date || !inputData.usage) {
      wx.showToast({
        title: '请填写完整的用电数据',
        icon: 'none',
        duration: 2000
      });
      return;
    }

    wx.showLoading({
      title: '保存中...',
      mask: true
    });

    // 上传图片到云存储
    const uploadPromises = uploadImages.map(filePath => {
      return wx.cloud.uploadFile({
        cloudPath: `electricity/${this.data.roomNumber}/${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`,
        filePath: filePath
      });
    });

    Promise.all(uploadPromises).then(results => {
      const imageUrls = results.map(res => res.fileID);
      
      // 创建新的用电记录
      const newRecord = {
        date: inputData.date,
        usage: parseFloat(inputData.usage),
        remark: inputData.remark || '',
        images: imageUrls,
        createTime: new Date()
      };

      // 更新房间记录
      db.collection('electricity_rooms').doc(this.data.roomId).update({
        data: {
          usageRecords: db.command.push(newRecord),
          updateTime: new Date()
        },
        success: (res) => {
          wx.hideLoading();
          wx.showToast({
            title: '保存成功',
            icon: 'success',
            duration: 2000
          });
          
          this.hideAddRecordForm();
          this.loadRoomDetail(); // 重新加载房间详情
        },
        fail: (err) => {
          console.error('保存数据失败:', err);
          wx.hideLoading();
          wx.showToast({
            title: '保存失败',
            icon: 'none',
            duration: 2000
          });
        }
      });
    }).catch(err => {
      console.error('上传图片失败:', err);
      wx.hideLoading();
      wx.showToast({
        title: '图片上传失败',
        icon: 'none',
        duration: 2000
      });
    });
  },

  // 显示记录详情
  showRecordDetail: function(e) {
    const record = e.currentTarget.dataset.record;
    let content = `日期：${record.date}\n用电量：${record.usage} kWh`;
    
    if (record.remark) {
      content += `\n备注：${record.remark}`;
    }
    
    if (record.images && record.images.length > 0) {
      content += `\n图片数量：${record.images.length} 张`;
    }
    
    wx.showModal({
      title: '记录详情',
      content: content,
      showCancel: false,
      confirmText: '知道了'
    });
  },

  // 预览图片
  previewImage: function(e) {
    const url = e.currentTarget.dataset.url;
    wx.previewImage({
      current: url,
      urls: [url]
    });
  },

  // 删除记录
  deleteRecord: function(e) {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '权限不足，仅管理员可操作',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    const record = e.currentTarget.dataset.record;
    const index = e.currentTarget.dataset.index;
    
    wx.showModal({
      title: '确认删除',
      content: `确定要删除 ${record.date} 的用电记录吗？\n用电量：${record.usage} kWh`,
      confirmText: '删除',
      confirmColor: '#ff6b6b',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.performDeleteRecord(index);
        }
      }
    });
  },

  // 执行删除记录
  performDeleteRecord: function(index) {
    wx.showLoading({
      title: '删除中...',
      mask: true
    });

    // 获取当前记录列表
    const records = [...this.data.usageRecords];
    const recordToDelete = records[index];
    
    // 从数组中移除该记录
    records.splice(index, 1);

    // 更新数据库
    db.collection('electricity_rooms').doc(this.data.roomId).update({
      data: {
        usageRecords: records,
        updateTime: new Date()
      },
      success: (res) => {
        wx.hideLoading();
        wx.showToast({
          title: '删除成功',
          icon: 'success',
          duration: 2000
        });
        
        // 重新加载房间详情
        this.loadRoomDetail();
      },
      fail: (err) => {
        console.error('删除记录失败:', err);
        wx.hideLoading();
        wx.showToast({
          title: '删除失败',
          icon: 'none',
          duration: 2000
        });
      }
    });
  },

  // 导出房间数据
  exportRoomData: function() {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '权限不足，仅管理员可操作',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    wx.showModal({
      title: '确认导出',
      content: `确定要导出房间 ${this.data.roomNumber} 的电费数据吗？`,
      confirmText: '导出',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.performExportRoomData();
        }
      }
    });
  },

  // 执行导出房间数据
  performExportRoomData: function() {
    wx.showLoading({
      title: '导出中...',
      mask: true
    });

    wx.cloud.callFunction({
      name: 'exportElectricityData',
      data: {
        type: 'room',
        roomId: this.data.roomId
      }
    }).then(res => {
      wx.hideLoading();
      
      if (res.result.success) {
        wx.showModal({
          title: '导出成功',
          content: '文件已生成，是否下载？',
          confirmText: '下载',
          cancelText: '取消',
          success: (modalRes) => {
            if (modalRes.confirm) {
              this.downloadFile(res.result.fileID, res.result.fileName);
            }
          }
        });
      } else {
        wx.showToast({
          title: '导出失败',
          icon: 'none',
          duration: 2000
        });
      }
    }).catch(err => {
      console.error('导出失败:', err);
      wx.hideLoading();
      wx.showToast({
        title: '导出失败',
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
        
        // 保存下载记录
        this.saveDownloadRecord(fileID, fileName, downloadUrl);
        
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

  // 保存下载记录
  saveDownloadRecord: function(fileID, fileName, downloadUrl) {
    const downloadHistory = wx.getStorageSync('downloadHistory') || [];
    const newRecord = {
      fileID: fileID,
      fileName: fileName,
      downloadUrl: downloadUrl,
      date: new Date().toLocaleString(),
      type: '房间电费数据'
    };
    
    // 添加到历史记录开头
    downloadHistory.unshift(newRecord);
    
    // 只保留最近20条记录
    if (downloadHistory.length > 20) {
      downloadHistory.splice(20);
    }
    
    wx.setStorageSync('downloadHistory', downloadHistory);
  },

  // 复制下载链接
  copyDownloadLink: function(downloadUrl) {
    wx.setClipboardData({
      data: downloadUrl,
      success: () => {
        wx.showModal({
          title: '链接已复制',
          content: '下载链接已复制到剪贴板，您可以：\n\n1. 粘贴到浏览器地址栏\n2. 分享给其他人\n3. 保存到收藏夹',
          confirmText: '知道了',
          showCancel: false
        });
      }
    });
  },

  // 生成二维码
  generateQRCode: function(downloadUrl, fileName) {
    wx.showModal({
      title: '二维码分享',
      content: `文件：${fileName}\n\n请截图二维码分享给其他人，他们可以通过扫描二维码下载文件。`,
      confirmText: '生成二维码',
      cancelText: '取消',
      success: (modalRes) => {
        if (modalRes.confirm) {
          // 这里可以调用生成二维码的API
          wx.showToast({
            title: '二维码功能待实现',
            icon: 'none',
            duration: 2000
          });
        }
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

  // 在浏览器中打开
  openInBrowser: function(downloadUrl) {
    wx.showModal({
      title: '在浏览器中打开',
      content: '系统将为您打开浏览器并访问下载链接，您可以在浏览器中下载文件。',
      confirmText: '打开浏览器',
      cancelText: '取消',
      success: (modalRes) => {
        if (modalRes.confirm) {
          // 复制链接到剪贴板
          wx.setClipboardData({
            data: downloadUrl,
            success: () => {
              wx.showToast({
                title: '链接已复制，请在浏览器中粘贴',
                icon: 'none',
                duration: 3000
              });
            }
          });
        }
      }
    });
  },

  // 页面显示
  onShow: function() {
    // 页面显示时重新加载数据
    this.loadRoomDetail();
  },

  // 页面隐藏
  onHide: function() {
    // 页面隐藏时的逻辑
  }
}); 