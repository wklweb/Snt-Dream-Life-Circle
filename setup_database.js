// 数据库集合设置脚本
// 请在微信开发者工具中运行此脚本，或者手动在云开发控制台创建以下集合

const collections = [
  {
    name: 'c_config',
    description: '系统设置',
    data: [
      {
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
    ]
  },
  {
    name: 'c_sms',
    description: '短信设置',
    data: [
      {
        "_id": "ca780ad562f9bd7b11227ba906de8c4d",
        "admin_remindText": "有新的维修订单，请您尽快查看并处理该订单！祝您维修顺利~",
        "isopen": true,
        "sms_url": "h5/jump-mp.html",
        "user_orderText": "您上报的维修工单已被工程师接单了，请您耐心等待~",
        "user_remindText": "您上报故障已维修完成，如有问题联系工程师，祝您生活愉快！",
        "_createTime": 1660534139100,
        "_updateTime": 1660619359275
      }
    ]
  },
  {
    name: 'c_apply',
    description: '报修库',
    data: []
  },
  {
    name: 'c_role',
    description: '管理员们',
    data: []
  },
  {
    name: 's_info',
    description: '资讯管理',
    data: []
  },
  {
    name: 's_comment',
    description: '评论留言',
    data: []
  },
  {
    name: 's_group',
    description: '标签分类',
    data: []
  },
  {
    name: 'delivery_orders',
    description: '送货单管理',
    data: []
  }
];

console.log('需要在微信云开发控制台创建以下数据库集合：');
console.log('=====================================');

collections.forEach(collection => {
  console.log(`集合名称: ${collection.name}`);
  console.log(`描述: ${collection.description}`);
  console.log('---');
});

console.log('\n操作步骤：');
console.log('1. 打开微信开发者工具');
console.log('2. 进入云开发控制台');
console.log('3. 选择数据库');
console.log('4. 点击"添加集合"');
console.log('5. 依次创建上述集合');
console.log('6. 对于 c_config 和 c_sms 集合，可以导入上述示例数据');

console.log('\n示例数据（c_config）：');
console.log(JSON.stringify(collections[0].data[0], null, 2));

console.log('\n示例数据（c_sms）：');
console.log(JSON.stringify(collections[1].data[0], null, 2)); 