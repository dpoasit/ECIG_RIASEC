// Local GUI entry point. The Node supervisor owns the server and the browser link.
using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Windows.Forms;

internal static class DesktopStart
{
    private static int Failure(string message)
    {
        MessageBox.Show(message, "潮汐方舟", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        return 1;
    }

    // Avoid displaying raw Node diagnostics, local paths or private URLs.
    private static string Explain(string error)
    {
        if (error.Contains("版本") || error.Contains("指纹"))
            return "平台版本不一致。请保留原页面和数据，联系负责人核对原来的版本。";
        if (error.Contains("浏览器"))
            return "请检查 Windows 默认浏览器是否可以打开网页，再双击桌面快捷方式。";
        if (error.Contains("目录") || error.Contains("存储"))
            return "请检查原来的数据目录和访问权限。不要新建另一份实验。";
        if (error.Contains("端口"))
            return "本机实验端口不可用。请保留原页面，联系负责人检查已运行的程序。";
        return "暂时打不开实验平台。请保留已有页面，稍后重新双击快捷方式。";
    }

    [STAThread]
    private static int Main(string[] args)
    {
        try
        {
            if (args.Length != 3 || args[2] != "desktop" ||
                !Path.IsPathRooted(args[0]) || !Path.IsPathRooted(args[1]) ||
                !String.Equals(Path.GetFileName(args[0]), "node.exe", StringComparison.OrdinalIgnoreCase) ||
                !String.Equals(Path.GetFileName(args[1]), "desk.mjs", StringComparison.OrdinalIgnoreCase) ||
                !File.Exists(args[0]) || !File.Exists(args[1]))
                return Failure("没有找到启动程序。请确认 Node.js 和实验平台文件夹都在原处，或重新安装快捷方式。");

            var start = new ProcessStartInfo(args[0], "\"" + args[1] + "\" desktop") {
                WorkingDirectory = Path.GetDirectoryName(args[1]),
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                StandardErrorEncoding = Encoding.UTF8
            };
            using (var child = Process.Start(start))
            {
                child.BeginOutputReadLine();
                var error = child.StandardError.ReadToEnd();
                child.WaitForExit();
                return child.ExitCode == 0 ? 0 : Failure(Explain(error));
            }
        }
        catch (Exception)
        {
            return Failure("无法运行本机启动程序。请检查 Node.js 安装和实验平台文件夹。");
        }
    }
}
