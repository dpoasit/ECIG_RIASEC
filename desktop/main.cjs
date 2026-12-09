const {app, BrowserWindow, Menu, shell, dialog} = require('electron');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const PORT = 35841;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const TYPES = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json; charset=utf-8','.mp3':'audio/mpeg','.wav':'audio/wav'};
let server;

async function launch() {
  const {experimentRepository} = await import('./local-experiment.mjs');
  const dataDir = path.join(app.getPath('documents'), '寻光实验数据');
  const repo = experimentRepository(dataDir);
  const dist = path.resolve(__dirname, 'dist');
  server = http.createServer(async (req, res) => {
    try {
      if (req.url.startsWith('/__experiment/')) {
        res.setHeader('Content-Type','application/json; charset=utf-8');
        res.setHeader('Cache-Control','no-store');
        if (req.method !== 'POST' || req.headers.origin !== ORIGIN || req.headers.host !== `127.0.0.1:${PORT}` || req.socket.remoteAddress !== '127.0.0.1' || !req.headers['content-type']?.startsWith('application/json')) {
          res.writeHead(403); res.end(JSON.stringify({error:'仅允许本机游戏保存实验记录'})); return;
        }
        let raw = '';
        for await (const chunk of req) { raw += chunk; if (Buffer.byteLength(raw) > 8_000_000) throw new Error('数据超过保存上限'); }
        const body = JSON.parse(raw);
        const result = req.url === '/__experiment/register' ? repo.register(body.username, body.sessionId) : req.url === '/__experiment/save' ? repo.save(body) : null;
        res.writeHead(result ? 200 : 404); res.end(JSON.stringify(result)); return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
      const pathname = decodeURIComponent(new URL(req.url, ORIGIN).pathname);
      const file = path.resolve(dist, '.' + pathname, pathname.endsWith('/') ? 'index.html' : '');
      if (!file.startsWith(dist + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, {'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'X-Content-Type-Options':'nosniff'});
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(file).pipe(res);
    } catch (error) {
      res.writeHead(error.status || 400, {'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify({error:error.message}));
    }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(PORT, '127.0.0.1', resolve); });
  const win = new BrowserWindow({width:1440,height:900,minWidth:1000,minHeight:650,backgroundColor:'#05080a',autoHideMenuBar:true,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true}});
  Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'游戏',submenu:[{label:'打开实验数据文件夹',click:()=>shell.openPath(dataDir)},{role:'togglefullscreen',label:'全屏 / 退出全屏'},{role:'quit',label:'退出'}]}]));
  win.loadURL(ORIGIN);
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
}

app.whenReady().then(launch).catch(error => { dialog.showErrorBox('未定之径启动失败', String(error.message || error)); app.quit(); });
app.on('window-all-closed',()=>app.quit());
app.on('before-quit',()=>server?.close());
