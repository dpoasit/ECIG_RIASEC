import { execFile, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

// The kiosk keeps its original build and database. Never start a second copy
// or send the user to an unrelated service on this port.
const url = "http://127.0.0.1:4324/";
process.env.S2_PORT = "4324";
process.env.S2_TEST = "0";
delete process.env.S2_RELEASE;
delete process.env.S2_PREVIEW;
const serverFile = fileURLToPath(new URL("./server.mjs", import.meta.url));
let expectedBuild;
async function running() {
  let response;
  try {
    response = await fetch(url + "status", {
      method: "POST", headers: { "content-type": "application/json" },
      body: "{}", signal: AbortSignal.timeout(2500), redirect: "error",
    });
  } catch (error) {
    if (error.cause?.code === "ECONNREFUSED") return false;
    throw Error("本机 4324 没有正常响应。请检查原来的演练窗口，稍后再双击演练启动文件。");
  }
  const status = await response.json().catch(() => null);
  if (!response.ok || status?.version !== 4 || status?.source !== "SYNTHETIC" || !status.single ||
      !/^[a-f0-9]{64}$/.test(status.build)) {
    throw Error("4324 端口被其他程序占用，请先核对正在运行的程序。");
  }
  if (status.build !== expectedBuild)
    throw Error("正在运行的演练版本与文件夹中的版本不同。请先在原版结束演练，再关闭原来的演练窗口并重新启动。");
  return true;
}

try {
  expectedBuild = execFileSync(process.execPath, [serverFile, "--fingerprint"],
    { windowsHide: true, encoding: "utf8", timeout: 10000 }).trim();
  const reuse = await running();
  if (reuse) {
    console.log("已连接演练平台。请保留原来的演练窗口。");
  } else {
    await import("./server.mjs");
    for (let attempt = 0; !(await running()); attempt++) {
      if (attempt >= 20) throw Error("未能连接演练平台，请重新启动。");
      await delay(150);
    }
    console.log("\n【潮汐方舟 · 演练】请最小化此窗口，关闭会停止服务。");
    console.log("误关后，重新双击「00_双击启动Study2演练.cmd」即可打开。");
  }
  console.log("如果网页没有自动打开，请在浏览器中访问 " + url);
  if (process.argv.includes("--managed") && process.send) {
    process.send({ type: "ready", url, reuse });
  } else if (process.env.S2_SKIP_OPEN !== "1") {
    execFile("cmd.exe", ["/d", "/c", "start", "", url], { windowsHide: true },
      (error) => { if (error) console.warn("请手动打开 " + url); });
  }
} catch (error) {
  console.error("启动失败。", error.message);
  process.exit(1);
}
