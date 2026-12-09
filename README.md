# 未定之径 ECIG RIASEC

基于 RIASEC 六类职业兴趣的 2D 横屏探索游戏。仓库包含游戏源码、24 个职业活动空间、兴趣反馈与报告、测试以及 Windows 桌面封装源码。

## 本地运行

需要 Node.js 20 或更新版本。

```powershell
npm ci
npm run dev
```

浏览器打开 `http://127.0.0.1:5173/`。也可以在 Windows 上双击仓库根目录的 `双击启动游戏.cmd`。构建使用 `npm run build`，单元测试使用 `npm test`。

## Windows 桌面版

`desktop/` 包含 Electron 启动代码；先构建主游戏，再按 `desktop/HOW_TO_PLAY.md` 了解桌面版操作。打包后的 EXE 和 ZIP 不在本仓库中。

## 数据

实验参与者的原始记录、导出文件和用户测试结果未上传。启动本地实验服务时，记录保存在使用者电脑本地；不要将含个人数据的目录提交到公开仓库。
