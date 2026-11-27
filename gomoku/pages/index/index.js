var SIZE = 15;

function buildBoard(values, lastRow, lastCol) {
  var rows = [];
  for (var r = 0; r < SIZE; r++) {
    var cells = [];
    for (var c = 0; c < SIZE; c++) {
      var value = values[r][c];
      cells.push({ row: r, col: c, stone: value === 1 ? "●" : (value === 2 ? "●" : ""), stoneClass: value === 1 ? "black" : (value === 2 ? "white" : "empty"), lastClass: r === lastRow && c === lastCol ? "last" : "" });
    }
    rows.push({ index: r, cells: cells });
  }
  return rows;
}

function emptyValues() {
  var values = [];
  for (var r = 0; r < SIZE; r++) { values[r] = []; for (var c = 0; c < SIZE; c++) values[r][c] = 0; }
  return values;
}

function hasFive(values, row, col, player) {
  var directions = [[1,0],[0,1],[1,1],[1,-1]];
  for (var i = 0; i < directions.length; i++) {
    var count = 1;
    for (var sign = -1; sign <= 1; sign += 2) {
      var r = row + directions[i][0] * sign;
      var c = col + directions[i][1] * sign;
      while (r >= 0 && r < SIZE && c >= 0 && c < SIZE && values[r][c] === player) { count++; r += directions[i][0] * sign; c += directions[i][1] * sign; }
    }
    if (count >= 5) return true;
  }
  return false;
}

Page({
  data: { rows: [], turn: 1, turnText: "点击开始", winner: 0, winnerText: "", moves: 0, started: false, actionText: "开始" },
  onLoad: function() { this.resetBoard(false); },
  resetBoard: function(started) {
    this.values = emptyValues();
    this.setData({ rows: buildBoard(this.values), turn: 1, turnText: started ? "黑方落子" : "点击开始", winner: 0, winnerText: "", moves: 0, started: started, actionText: started ? "重新开始" : "开始" });
  },
  restart: function() {
    this.resetBoard(true);
  },
  placeStone: function(e) {
    if (!this.data.started || this.data.winner) return;
    var row = Number(e.currentTarget.dataset["data-row"]);
    var col = Number(e.currentTarget.dataset["data-col"]);
    if (this.values[row][col] !== 0) return;
    var player = this.data.turn;
    this.values[row][col] = player;
    var win = hasFive(this.values, row, col, player);
    var draw = !win && this.data.moves + 1 === SIZE * SIZE;
    var next = player === 1 ? 2 : 1;
    this.setData({
      rows: buildBoard(this.values, row, col),
      turn: win || draw ? player : next,
      turnText: win || draw ? "本局结束" : (next === 1 ? "黑方落子" : "白方落子"),
      winner: win ? player : (draw ? 3 : 0),
      winnerText: win ? (player === 1 ? "黑方胜出" : "白方胜出") : (draw ? "本局和棋" : ""),
      moves: this.data.moves + 1
    });
  }
});
