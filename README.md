# Study 2 · 潮汐方舟 v4.0.1

本分支 `study2-demo` 的新版入口在仓库根目录。Windows 用户先完整拉取仓库，再按用途双击一个文件。

| 想做什么 | 双击哪个文件 | 注意事项 |
| --- | --- | --- |
| 直接试玩两组 | `00_双击预览游戏_无需启动服务.html` | 浏览器打开，能切组、跳段。无问卷，不保存记录。 |
| 走完整流程 | `00_双击启动Study2演练.cmd` | 需要 Node.js 24，打开本机 4324。只填虚构信息，保留启动窗口。 |
| 主持正式场次 | `00_双击启动Study2正式场次.cmd` | 仅研究负责人使用。首次打开本机 4326 配置页，核验后进入 4325。保留窗口。 |

新电脑可在 PowerShell 运行下面的命令。安装 Node.js 24 后即可运行两种启动脚本，无需安装 npm 依赖。已有本分支的副本可在工作区干净时执行 `git pull --ff-only`。

```powershell
git clone --branch study2-demo --single-branch https://github.com/dpoasit/ECIG_RIASEC.git
cd ECIG_RIASEC
node study2/v4/server.mjs --fingerprint
```

**正式使用前**　确认上面的程序指纹以 `5abaa1636762` 开头。正式材料、数据库、密钥和随机分配进度只保存在各自的电脑上，拉取代码不会同步这些内容。同一批次使用一台指定电脑，别在第二台机器另起同一批的随机分配。换机接续前需要由保管人核对迁移和恢复。

首次配置由负责人按获准材料填写同意及说明、30 题问卷、版本和累计分配上限。数据目录选已存在的本机受控文件夹，须在仓库的上一级文件夹之外。例如仓库放在 `D:\Projects\ECIG_RIASEC`，受控数据可选另行批准的 `D:\StudyStorage`。演练材料仅供试填。勿将正式配置、密钥、作答、录音或导出放入 Git。

### 继续开发

在单独的开发副本中改 `study2/v4/`。三个任务共用 `config.json`，各活动内容见 `tech.json`、`craft.json`、`social.json`。两组共用 `play.js`、`stations.js` 和对应工作台。流程、表单和导出分别见 `engine.mjs`、`forms.js` 和 `export.mjs`。保持两组的任务、决策、反馈和结果一致，区分观察与亲自操作。

```powershell
node study2/v4/test-branches.mjs
node study2/v4/test-engine.mjs
node study2/v4/build-offline.mjs
```

上述命令分别检查分支、模拟场次和重建根目录离线预览。浏览器回归测试另需 Chrome 和 `npm ci`，再逐个运行 `node study2/v4/test-ui.mjs`、`node study2/v4/test-pairs.mjs`、`node study2/v4/test-setup.mjs`。请在没有正式场次运行的开发机进行测试。不要在正在使用的实验副本上切分支、改源文件或更新版本。

---

## 原版游戏 · 未定之径 ECIG RIASEC

基于 RIASEC 六类职业兴趣的 2D 横屏探索游戏。仓库包含游戏源码、24 个职业活动空间、兴趣反馈与报告、测试以及 Windows 桌面封装源码。

### 原版游戏的本地运行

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
