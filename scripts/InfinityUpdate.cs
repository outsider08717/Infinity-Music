using System;
using System.IO;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Threading;
using System.Windows.Forms;

// Runs outside both the NSIS temporary extraction folder and the installed app.
internal static class InfinityUpdate {
    static void Verify(FileStream stream, string digest, long size){
        using(var sha=SHA256.Create()){
            if(stream.Length!=size || !String.Equals(BitConverter.ToString(sha.ComputeHash(stream)).Replace("-",""),digest,StringComparison.OrdinalIgnoreCase))
                throw new InvalidDataException();
        }
        stream.Position=0;
    }
    static void Launch(string file,string args,string digest,long size){
        // Keep the verified image locked against writers/deletion until CreateProcess returns.
        using(var locked=new FileStream(file,FileMode.Open,FileAccess.Read,FileShare.Read)){
            Verify(locked,digest,size);
            var info=new ProcessStartInfo(file,args);
            info.UseShellExecute=false;
            info.WorkingDirectory=Path.GetDirectoryName(file);
            using(var child=Process.Start(info)){
                if(child==null)throw new IOException();
            }
        }
    }
    static void Replace(string file,string target,string digest,long size){
        string suffix=Guid.NewGuid().ToString("N");
        string stage=target+"."+suffix+".new";
        string backup=target+"."+suffix+".bak";
        bool swapped=false;
        try {
            using(var input=new FileStream(file,FileMode.Open,FileAccess.Read,FileShare.Read))
            using(var output=new FileStream(stage,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                Verify(input,digest,size);
                input.CopyTo(output);
                output.Flush(true);
            }
            for(int i=0;i<80;i++){
                try{
                    File.Replace(stage,target,backup);
                    swapped=true;
                    break;
                }catch(IOException){if(i==79||!File.Exists(stage))throw;}
                 catch(UnauthorizedAccessException){if(i==79)throw;}
                Thread.Sleep(250);
            }
            Launch(target,"",digest,size);
        }catch{
            if(File.Exists(backup)){
                if(!File.Exists(target))File.Move(backup,target);
                else if(swapped)File.Replace(backup,target,null);
            }
            throw;
        }finally{if(File.Exists(stage))File.Delete(stage);}
    }
    [STAThread]
    static int Main(string[] args){
        if(args.Length!=6||!(args[1]=="setup"||args[1]=="portable"))return 2;
        string file=Path.GetFullPath(args[2]),target=Path.GetFullPath(args[3]);
        if(!file.EndsWith(".exe",StringComparison.OrdinalIgnoreCase)||!target.EndsWith(".exe",StringComparison.OrdinalIgnoreCase)||file==target)return 2;
        try {
            int pid=Int32.Parse(args[0]);
            long size=Int64.Parse(args[5]);
            try{
                using(var parent=Process.GetProcessById(pid)){
                    if(!parent.WaitForExit(30000))throw new TimeoutException();
                }
            }catch(ArgumentException){} // parent has already exited
            if(args[1]=="portable")Replace(file,target,args[4],size);
            else Launch(file,"--updated --force-run /S /D="+Path.GetDirectoryName(target),args[4],size);
            return 0;
        }catch{
            bool zh=System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName=="zh";
            MessageBox.Show(zh?"未完成自动更新。请在下载目录检查文件并手动更新。":"Update could not finish. Check the download folder and update manually.","Infinity Music",MessageBoxButtons.OK,MessageBoxIcon.Warning);
            Process.Start(new ProcessStartInfo("explorer.exe","/select,\""+file+"\""){UseShellExecute=false});
            return 1;
        }
    }
}
