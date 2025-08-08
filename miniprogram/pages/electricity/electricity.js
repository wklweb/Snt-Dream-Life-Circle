// pages/electricity/electricity.js
const db = wx.cloud.database()

Page({
  data: {
    totalRooms: 0,
    totalUsage: 0,
    averageUsage: 0,
    rooms: [],
    evidenceImages: [],
    showAddRoomModal: false,
    showInputModal: false,
    roomNumbers: [],
    selectedRoomIndex: 0,
    selectedRoomNumber: '',
    inputData: {
      date: '',
      usage: '',
      remark: ''
    },
    addRoomData: {
      roomNumber: '',
      roomName: ''
    },
    uploadImages: [],
    // 添加角色权限相关数据
    userRole: '',
    isAdmin: false,
    openid: ''
  },

  onLoad: function (options) {
    // 获取用户openid和角色信息
    this.getUserInfo();
    this.loadRooms();
    this.loadEvidenceImages();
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

  // 加载房间数据
  loadRooms: function() {
    wx.showLoading({
      title: '加载中...',
      mask: true
    });

    db.collection('electricity_rooms').get({
      success: (res) => {
        const rooms = res.data.map(room => {
          // 计算房间统计信息
          const records = room.usageRecords || [];
          const recordCount = records.length;
          const latestUsage = recordCount > 0 ? records[recordCount - 1].usage : 0;

          return {
            _id: room._id,
            roomNumber: room.roomNumber,
            roomName: room.roomName || '',
            latestUsage: latestUsage,
            recordCount: recordCount,
            lastUpdate: room.updateTime ? this.formatDate(new Date(room.updateTime)) : '暂无数据'
          };
        });

        // 计算总统计
        const totalRooms = rooms.length;
        const totalUsage = rooms.reduce((sum, room) => sum + room.latestUsage, 0);
        const averageUsage = totalRooms > 0 ? Math.round(totalUsage / totalRooms) : 0;

        // 更新房间号列表
        const roomNumbers = rooms.map(room => room.roomNumber);

        this.setData({
          rooms: rooms,
          totalRooms: totalRooms,
          totalUsage: totalUsage,
          averageUsage: averageUsage,
          roomNumbers: roomNumbers
        });

        wx.hideLoading();
      },
      fail: (err) => {
        console.error('加载房间数据失败:', err);
        wx.hideLoading();
        wx.showToast({
          title: '加载失败',
          icon: 'none',
          duration: 2000
        });
      }
    });
  },

  // 加载佐证图片
  loadEvidenceImages: function() {
    const evidenceImages = [
      {
        id: 1,
        url: '/images/mycenterbg.png',
        title: '电表读数记录',
        date: '2024-01-15'
      },
      {
        id: 2,
        url: '/images/mycenterbg.png',
        title: '用电统计表',
        date: '2024-01-10'
      },
      {
        id: 3,
        url: '/images/mycenterbg.png',
        title: '电费账单',
        date: '2024-01-05'
      }
    ];
    
    this.setData({
      evidenceImages: evidenceImages
    });
  },

  // 格式化日期（只显示月份）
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

  // 跳转到房间详情页面
  goToRoomDetail: function(e) {
    const room = e.currentTarget.dataset.room;
    wx.navigateTo({
      url: `/pages/roomDetail/roomDetail?roomId=${room._id}&roomNumber=${room.roomNumber}&roomName=${room.roomName}`
    });
  },

  // 删除房间
  deleteRoom: function(e) {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '权限不足，仅管理员可操作',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    const room = e.currentTarget.dataset.room;
    const index = e.currentTarget.dataset.index;
    
    wx.showModal({
      title: '确认删除',
      content: `确定要删除房间 ${room.roomNumber} 吗？\n删除后将无法恢复所有用电记录。`,
      confirmText: '删除',
      confirmColor: '#ff6b6b',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.performDeleteRoom(room._id, index);
        }
      }
    });
  },

  // 执行删除房间
  performDeleteRoom: function(roomId, index) {
    wx.showLoading({
      title: '删除中...',
      mask: true
    });

    db.collection('electricity_rooms').doc(roomId).remove({
      success: (res) => {
        wx.hideLoading();
        wx.showToast({
          title: '删除成功',
          icon: 'success',
          duration: 2000
        });
        
        // 重新加载房间列表
        this.loadRooms();
      },
      fail: (err) => {
        console.error('删除房间失败:', err);
        wx.hideLoading();
        wx.showToast({
          title: '删除失败',
          icon: 'none',
          duration: 2000
        });
      }
    });
  },

  // 显示添加房间表单
  showAddRoomForm: function() {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '权限不足，仅管理员可操作',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    this.setData({
      showAddRoomModal: true,
      addRoomData: {
        roomNumber: '',
        roomName: ''
      }
    });
  },

  // 隐藏添加房间表单
  hideAddRoomForm: function() {
    this.setData({
      showAddRoomModal: false
    });
  },

  // 添加房间输入变化
  onAddRoomInputChange: function(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({
      [`addRoomData.${field}`]: value
    });
  },

  // 提交添加房间
  submitAddRoom: function() {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '权限不足，仅管理员可操作',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    const { roomNumber, roomName } = this.data.addRoomData;
    
    if (!roomNumber.trim()) {
      wx.showToast({
        title: '请输入房间号',
        icon: 'none',
        duration: 2000
      });
      return;
    }

    // 检查房间号是否已存在
    const existingRoom = this.data.rooms.find(room => room.roomNumber === roomNumber);
    if (existingRoom) {
      wx.showToast({
        title: '房间号已存在',
        icon: 'none',
        duration: 2000
      });
      return;
    }

    wx.showLoading({
      title: '添加中...',
      mask: true
    });

    // 创建新房间记录
    db.collection('electricity_rooms').add({
      data: {
        roomNumber: roomNumber,
        roomName: roomName || '',
        usageRecords: [],
        status: 'normal',
        createTime: new Date(),
        updateTime: new Date()
      },
      success: (res) => {
        wx.hideLoading();
        wx.showToast({
          title: '添加成功',
          icon: 'success',
          duration: 2000
        });
        
        this.hideAddRoomForm();
        this.loadRooms(); // 重新加载房间数据
      },
      fail: (err) => {
        console.error('添加房间失败:', err);
        wx.hideLoading();
        wx.showToast({
          title: '添加失败',
          icon: 'none',
          duration: 2000
        });
      }
    });
  },

  // 显示输入表单
  showInputForm: function() {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '权限不足，仅管理员可操作',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    if (this.data.rooms.length === 0) {
      wx.showToast({
        title: '请先添加房间',
        icon: 'none',
        duration: 2000
      });
      return;
    }

    this.setData({
      showInputModal: true,
      selectedRoomIndex: 0,
      selectedRoomNumber: this.data.roomNumbers[0] || '',
      inputData: {
        date: this.formatDateForPicker(new Date()),
        usage: '',
        remark: ''
      },
      uploadImages: []
    });
  },

  // 隐藏输入表单
  hideInputForm: function() {
    this.setData({
      showInputModal: false
    });
  },

  // 阻止事件冒泡
  stopPropagation: function() {
    // 阻止事件冒泡
  },

  // 房间选择变化
  onRoomChange: function(e) {
    const index = e.detail.value;
    this.setData({
      selectedRoomIndex: index,
      selectedRoomNumber: this.data.roomNumbers[index]
    });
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

  // 提交输入数据
  submitInputData: function() {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '权限不足，仅管理员可操作',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    const { inputData, selectedRoomNumber, uploadImages } = this.data;
    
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

    // 查找房间记录
    const room = this.data.rooms.find(r => r.roomNumber === selectedRoomNumber);
    if (!room) {
      wx.hideLoading();
      wx.showToast({
        title: '房间不存在',
        icon: 'none',
        duration: 2000
      });
      return;
    }

    // 上传图片到云存储
    const uploadPromises = uploadImages.map(filePath => {
      return wx.cloud.uploadFile({
        cloudPath: `electricity/${selectedRoomNumber}/${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`,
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
      db.collection('electricity_rooms').doc(room._id).update({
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
          
          this.hideInputForm();
          this.loadRooms(); // 重新加载房间数据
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

  // 格式化日期为picker格式
  formatDateForPicker: function(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  // 导出数据
  exportData: function() {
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
      content: '确定要导出所有房间的电费数据吗？',
      confirmText: '导出',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.performExportData();
        }
      }
    });
  },

  // 执行导出数据
  performExportData: function() {
    wx.showLoading({
      title: '导出中...',
      mask: true
    });

    wx.cloud.callFunction({
      name: 'exportElectricityData',
      data: {
        type: 'all'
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
      type: '电费数据'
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

  // 刷新数据
  refreshData: function() {
    wx.showLoading({
      title: '刷新中...',
      mask: true
    });
    
    setTimeout(() => {
      this.loadRooms();
      wx.hideLoading();
      wx.showToast({
        title: '刷新成功',
        icon: 'success',
        duration: 1500
      });
    }, 1000);
  },

  // 预览图片
  previewImage: function(e) {
    const url = e.currentTarget.dataset.url;
    wx.previewImage({
      current: url,
      urls: this.data.evidenceImages.map(img => img.url)
    });
  },

  // 页面显示
  onShow: function() {
    // 页面显示时重新加载数据
    this.loadRooms();
  },

  // 页面隐藏
  onHide: function() {
    // 页面隐藏时的逻辑
  }
}); 