var CACHE_KEY = "somafm_channels";
function body(data) { return typeof data === "string" ? JSON.parse(data) : data; }

Page({
  data: { loading: false, error: "", channels: [], playingId: "", nowPlaying: "请选择电台", currentTitle: "在线音乐" },
  onLoad: function() {
    this.audio = wx.createInnerAudioContext(); var self = this;
    this.audio.onPlay(function() {
      if (self.pendingChannel) self.updatePlaying(self.pendingChannel.id, self.pendingChannel);
      self.pendingChannel = null;
    });
    this.audio.onError(function() {
      self.pendingChannel = null;
      self.updatePlaying("");
      self.setData({ error: "播放器不可用，请确认已安装 mpg123" });
    });
    var cached = wx.getStorageSync(CACHE_KEY);
    if (cached) {
      for (var i = 0; i < cached.length; i++) cached[i].displayIndex = i < 9 ? "0" + (i + 1) : "10";
      this.setData({ channels: cached });
    }
    this.refresh();
  },
  onUnload: function() { if (this.audio) this.audio.destroy(); },
  refresh: function() {
    this.setData({ loading: true, error: "" }); var self = this;
    setTimeout(function() {
      wx.request({
        url: "https://somafm.com/channels.json", timeout: 15000,
        success: function(res) {
          try {
            var data = body(res.data), list = [];
            for (var i = 0; i < data.channels.length && list.length < 10; i++) {
              var ch = data.channels[i], playlist = "";
              for (var j = 0; j < ch.playlists.length; j++) if (ch.playlists[j].format === "mp3") { playlist = ch.playlists[j].url; break; }
              if (playlist) list.push({ id: ch.id, displayIndex: list.length < 9 ? "0" + (list.length + 1) : "10", title: ch.title, genre: ch.genre || "music", description: ch.description, listeners: ch.listeners + " 人收听", nowPlaying: ch.lastPlaying || "Live", playlist: playlist, playLabel: "播放", activeClass: "" });
            }
            self.setData({ loading: false, channels: list, error: "" }); wx.setStorageSync(CACHE_KEY, list);
          } catch (e) { self.setData({ loading: false, error: "电台数据解析失败" }); }
        },
        fail: function() { self.setData({ loading: false, error: "网络不可用，保留已缓存电台" }); }
      });
    }, 20);
  },
  toggle: function(e) {
    var index = Number(e.currentTarget.dataset["data-index"]), channel = this.data.channels[index]; if (!channel) return;
    if (this.data.playingId === channel.id) { this.audio.stop(); this.updatePlaying(""); return; }
    var self = this; this.setData({ loading: true, error: "" });
    setTimeout(function() {
      wx.request({
        url: channel.playlist, timeout: 12000,
        success: function(res) {
          var match = /File1=(https?:.*?)(?:Title1=|Length1=|File2=|Version=|$)/i.exec(String(res.data));
          if (!match) { self.setData({ loading: false, error: "未解析到电台播放地址" }); return; }
          self.audio.stop(); self.audio.src = match[1].replace(/^\s+|\s+$/g, ""); self.pendingChannel = channel; self.audio.play();
        },
        fail: function() { self.setData({ loading: false, error: "电台连接失败" }); }
      });
    }, 20);
  },
  updatePlaying: function(id, channel) {
    var list = this.data.channels.slice(0);
    for (var i = 0; i < list.length; i++) { list[i].activeClass = list[i].id === id ? "active" : ""; list[i].playLabel = list[i].id === id ? "停止" : "播放"; }
    this.setData({ channels: list, playingId: id, loading: false, currentTitle: channel ? channel.title : "在线音乐", nowPlaying: channel ? channel.nowPlaying : "请选择电台" });
  }
});
