var SECTIONS = [
  { title: "快速开始", subtitle: "开机、触控与网络", items: [
    { heading: "启动与关闭", body: "接通设备电源后等待 Kalos 启动页结束，再进行触控操作。关机或重启请使用设置中的电源菜单，避免直接断电造成文件系统损坏。" },
    { heading: "连接网络", body: "在设置 > 网络中选择 Wi-Fi 并输入密码。网络状态、信号强度和 MAC 地址均以系统实时读取结果为准。" },
    { heading: "触控无响应", body: "先等待启动模型加载完成；仍无响应时重新插拔触摸屏 USB，并在设置或系统状态中确认输入设备已识别。" }
  ]},
  { title: "日常保养", subtitle: "上车前与每月检查", items: [
    { heading: "每次使用前", body: "检查供电、线束和外接模块是否牢固，确认屏幕、声音、制动和转向控制正常。测试运动功能时先确保周围安全。" },
    { heading: "每月检查", body: "清理散热口和接口灰尘，检查电源线、USB、UART 及音频接线是否松动；备份重要设置与本地数据。" },
    { heading: "软件维护", body: "升级前保持稳定供电并备份配置。更新后逐项验证触控、网络、声音、语音和车辆通信，不以安装成功代替功能验收。" }
  ]},
  { title: "语音与声音", subtitle: "麦克风、扬声器与模型", items: [
    { heading: "语音启动", body: "语音功能需要 KWS、VAD、ASR 和 TTS 模型初始化完成。启动页结束前仅显示启动界面，初始化失败时查看系统日志中的首个错误。" },
    { heading: "声音设备", body: "设置中的输出设备应对应实际 ALSA 设备。切换 USB 或板载音频后先播放测试音，再调整音量，避免把录音增益当作播放音量。" },
    { heading: "麦克风过小", body: "确认选择了正确的输入设备，再检查采样格式和硬件增益。不要用软件无限放大噪声；优先排查供电、接地和接线。" }
  ]},
  { title: "安全说明", subtitle: "车辆与电气安全", items: [
    { heading: "行车中使用", body: "驾驶过程中不要操作小游戏、复杂设置或长文本。路线结果只用于行程规划，不替代合规地图、实时路况和驾驶判断。" },
    { heading: "外接硬件", body: "接线前先断电，核对电压、电平和公共地。UART 必须 TX 接 RX、RX 接 TX；首次发送运动指令前应让车轮离地。" },
    { heading: "适用范围", body: "本指南用于 Kalos 软硬件操作，不替代车辆制造商的法定用户手册、保养周期和安全要求。" }
  ]}
];

function tabs(selected) {
  var result = [];
  for (var i = 0; i < SECTIONS.length; i++) result.push({ index: i, title: SECTIONS[i].title, subtitle: SECTIONS[i].subtitle, activeClass: i === selected ? "active" : "" });
  return result;
}

Page({
  data: { selected: 0, tabs: tabs(0), section: SECTIONS[0] },
  selectSection: function(e) {
    var index = Number(e.currentTarget.dataset["data-index"]);
    this.setData({ selected: index, tabs: tabs(index), section: SECTIONS[index] });
  }
});
