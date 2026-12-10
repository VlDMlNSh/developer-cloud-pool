#!/usr/bin/env python3
import hashlib,json,os,subprocess,time
from pathlib import Path
from html.parser import HTMLParser
CHROME="/opt/chrome/chrome-linux64/chrome"
VERSION="Google Chrome for Testing 160.0.8195.19"
SHA="eee6647fcd39aee31cbc3e343fc9bf36193baf72d7d984bd6cbf4d131711fcf9"
FIX=Path("/tmp/pass283-fixture.html")
PROFILE=Path("/tmp/pass283-profile")
class Text(HTMLParser):
 def __init__(self): super().__init__(); self.parts=[]
 def handle_data(self,d):
  if d.strip(): self.parts.append(d.strip())
def status(pid):
 out={}
 for line in Path(f"/proc/{pid}/status").read_text().splitlines():
  if ":" in line:
   k,v=line.split(":",1); out[k]=v.strip()
 return out
def cmd(pid):
 return Path(f"/proc/{pid}/cmdline").read_bytes().replace(bytes([0]),b" ").decode("utf-8","replace")
def renderers():
 found=[]
 for p in Path("/proc").iterdir():
  if p.name.isdigit():
   try:
    c=cmd(int(p.name))
    if CHROME in c and "--type=renderer" in c: found.append(int(p.name))
   except (FileNotFoundError,ProcessLookupError,PermissionError): pass
 return found
def main():
 version=subprocess.run([CHROME,"--version"],text=True,capture_output=True,check=True).stdout.strip()
 digest=hashlib.sha256(Path(CHROME).read_bytes()).hexdigest()
 if version!=VERSION or digest!=SHA: raise RuntimeError("Chrome pin mismatch: "+version+" "+digest)
 if Path("/opt/chrome/chrome-linux64/chrome-sandbox").exists(): raise RuntimeError("unexpected SUID helper")
 # Probe each user-namespace primitive independently, inside the same exact container policy.
 clone_code = (
  "import ctypes,os,signal\n"
  "libc=ctypes.CDLL(None,use_errno=True)\n"
  "pid=libc.syscall(ctypes.c_long(56),ctypes.c_ulong(0x10000000|signal.SIGCHLD),ctypes.c_void_p(0),ctypes.c_void_p(0),ctypes.c_void_p(0),ctypes.c_ulong(0))\n"
  "if pid < 0: print('CLONE_USERNS_FAIL errno='+str(ctypes.get_errno())); raise SystemExit(1)\n"
  "if pid == 0: os._exit(0)\n"
  "_,status=os.waitpid(pid,0)\n"
  "print('CLONE_USERNS_PASS child_status='+str(status))\n"
 )
 unshare_code = (
  "import ctypes\n"
  "libc=ctypes.CDLL(None,use_errno=True)\n"
  "result=libc.unshare(ctypes.c_int(0x10000000))\n"
  "if result != 0: print('UNSHARE_USERNS_FAIL errno='+str(ctypes.get_errno())); raise SystemExit(1)\n"
  "print('UNSHARE_USERNS_PASS')\n"
 )
 clone_probe=subprocess.run(["python3","-c",clone_code],text=True,capture_output=True,timeout=10,check=False)
 unshare_probe=subprocess.run(["python3","-c",unshare_code],text=True,capture_output=True,timeout=10,check=False)
 indicators={}
 for key,path in {
  "apparmor_current":"/proc/self/attr/current",
  "apparmor_restrict_unprivileged_userns":"/proc/sys/kernel/apparmor_restrict_unprivileged_userns",
  "unprivileged_userns_clone":"/proc/sys/kernel/unprivileged_userns_clone",
  "max_user_namespaces":"/proc/sys/user/max_user_namespaces",
  "apparmor_enabled":"/sys/module/apparmor/parameters/enabled"
 }.items():
  try: indicators[key]=Path(path).read_text().strip()[:500]
  except OSError as error: indicators[key]="UNAVAILABLE: "+str(error)
 namespace_diagnostics={
  "clone_userns_exit":clone_probe.returncode,
  "clone_userns_stdout":clone_probe.stdout.strip(),
  "clone_userns_stderr":clone_probe.stderr[-1200:],
  "unshare_userns_exit":unshare_probe.returncode,
  "unshare_userns_stdout":unshare_probe.stdout.strip(),
  "unshare_userns_stderr":unshare_probe.stderr[-1200:],
  "kernel_security_indicators":indicators
 }
 if clone_probe.returncode != 0 or unshare_probe.returncode != 0:
  raise RuntimeError("user-namespace preflight blocked under current host/container policy: "+json.dumps(namespace_diagnostics,sort_keys=True))
 FIX.write_text("<!doctype html><title>PASS283</title><body>PASS283_LOCAL_FIXTURE<script>setInterval(()=>document.body.dataset.t=Date.now(),500)</script></body>",encoding="utf-8")
 args=[CHROME,"--headless=new","--disable-gpu","--disable-dev-shm-usage","--no-first-run","--no-default-browser-check","--disable-background-networking","--disable-component-update"]
 if any("no-sandbox" in a.lower() for a in args): raise RuntimeError("sandbox bypass flag present")
 # Test ordinary local fixture first; capture both beginning and end of diagnostics.
 dump=subprocess.run(args+["--user-data-dir=/tmp/pass283-dump","--dump-dom",FIX.as_uri()],text=True,capture_output=True,timeout=45,check=False,env={**os.environ,"HOME":"/tmp"})
 diagnostics={"chrome_version":version,"chrome_sha256":digest,"fixture_exit":dump.returncode,"fixture_stdout_head":dump.stdout[:1600],"fixture_stderr_head":dump.stderr[:4500],"fixture_stderr_tail":dump.stderr[-2500:],"chrome_sandbox_helper_present":False}
 if dump.returncode!=0 or "PASS283_LOCAL_FIXTURE" not in dump.stdout:
  raise RuntimeError("local fixture render failed: "+json.dumps(diagnostics,sort_keys=True))
 # Then ask Chromium for its own sandbox status page.
 page=subprocess.run(args+["--user-data-dir=/tmp/pass283-status","--virtual-time-budget=3000","--dump-dom","chrome://sandbox"],text=True,capture_output=True,timeout=45,check=False,env={**os.environ,"HOME":"/tmp"})
 parser=Text(); parser.feed(page.stdout); pagetext=" ".join(parser.parts); lower=pagetext.lower()
 diagnostics.update({"sandbox_page_exit":page.returncode,"sandbox_page_stdout_head":page.stdout[:3000],"sandbox_page_text":pagetext[:3000],"sandbox_page_stderr_head":page.stderr[:4500],"sandbox_page_stderr_tail":page.stderr[-2500:]})
 if page.returncode!=0 or "sandbox" not in lower or "user namespace" not in lower or "seccomp" not in lower:
  raise RuntimeError("chrome://sandbox omitted expected status: "+json.dumps(diagnostics,sort_keys=True))
 PROFILE.mkdir(mode=0o700,parents=True,exist_ok=True)
 with open("/tmp/pass283-browser.log","w") as log:
  browser=subprocess.Popen(args+["--remote-debugging-address=127.0.0.1","--remote-debugging-port=0",f"--user-data-dir={PROFILE}",FIX.as_uri()],stdout=log,stderr=subprocess.STDOUT,env={**os.environ,"HOME":"/tmp"})
 renderer=None; end=time.monotonic()+30
 while time.monotonic()<end and browser.poll() is None:
  candidates=renderers()
  if candidates:
   renderer=candidates[0]
   try:
    if "Seccomp" in status(renderer): break
   except (FileNotFoundError,ProcessLookupError): renderer=None
  time.sleep(.25)
 try:
  if browser.poll() is not None: raise RuntimeError("Chrome exited before renderer state check")
  if renderer is None: raise RuntimeError("no renderer process found")
  bs=status(browser.pid); rs=status(renderer)
  bns=os.readlink(f"/proc/{browser.pid}/ns/user"); rns=os.readlink(f"/proc/{renderer}/ns/user")
  filters=int(rs.get("Seccomp_filters","0"))
  checks={"browser_seccomp_2":bs.get("Seccomp")=="2","browser_no_new_privs":bs.get("NoNewPrivs")=="1","renderer_seccomp_2":rs.get("Seccomp")=="2","renderer_seccomp_filters_gte_2":filters>=2,"renderer_no_new_privs":rs.get("NoNewPrivs")=="1","renderer_caps_zero":rs.get("CapEff","").lower()=="0000000000000000","renderer_userns_differs":rns!=bns,"renderer_nonroot":rs.get("Uid","").split()[0]!="0"}
  result={"probe":"pass283-chromium-sandbox","final_state":"CHROMIUM_USERNS_AND_SECCOMP_SANDBOX_VERIFIED" if all(checks.values()) else "FAILED","version":version,"sha256":digest,"chrome_sandbox_page":pagetext[:2500],"synthetic_local_page_rendered":True,"no_sandbox_flag_used":False,"browser_pid":browser.pid,"renderer_pid":renderer,"browser_userns":bns,"renderer_userns":rns,"renderer_seccomp_filters":filters,"renderer_status":{"NoNewPrivs":rs.get("NoNewPrivs"),"CapEff":rs.get("CapEff"),"Uid":rs.get("Uid")},"checks":checks}
  print(json.dumps(result,sort_keys=True))
  if not all(checks.values()): raise RuntimeError("renderer sandbox assertions failed")
 finally:
  browser.terminate()
  try: browser.wait(timeout=5)
  except subprocess.TimeoutExpired: browser.kill(); browser.wait(timeout=5)
if __name__=="__main__": main()
