#!/usr/bin/env python3
import hashlib,json,os,platform,shlex,shutil,subprocess,sys,tempfile,urllib.request
from pathlib import Path
IMAGE="ubuntu@sha256:9a04f13b3f80ef056361e30868593b1cfd2279fe19e4081cb93a90bf56819d6a"
REF="9ee3204f0d0cfa19ca2c6a7b0fcf5a2b353954ae"
URL=f"https://raw.githubusercontent.com/moby/profiles/{REF}/seccomp/default.json"
PROFILE_SHA="3320527d4568265ac97a077609b1bfd4cfd0d789eeb9239b7e094b1526675406"
CHROME_VERSION="160.0.8195.19"
CHROME_URL=f"https://storage.googleapis.com/chrome-for-testing-public/{CHROME_VERSION}/linux64/chrome-linux64.zip"
CHROME_SHA="eee6647fcd39aee31cbc3e343fc9bf36193baf72d7d984bd6cbf4d131711fcf9"
CLONE_NEWUSER=0x10000000
NS_MASK=0x7E020000
CONTAINER="pool-pass283-chrome"
TAG="pool-pass283-chrome:latest"
def run(args,check=True,timeout=180):
 p=subprocess.run(args,text=True,capture_output=True,check=False,timeout=timeout)
 if check and p.returncode: raise RuntimeError(f"{shlex.join(args)} failed: {p.stderr[-2500:]}")
 return p
def main():
 report={"probe":"pass283-docker-chromium-sandbox","base_image":IMAGE,"chrome_version":CHROME_VERSION,"chrome_sha256":CHROME_SHA,"final_state":"BLOCKED","container_network":"none","task_code_executed":False}
 with tempfile.TemporaryDirectory(prefix="pass283-") as td:
  root=Path(td); profile_path=root/"seccomp.json"
  try:
   if platform.machine() not in ("x86_64","amd64"): raise RuntimeError("profile reviewed for x86_64 only")
   req=urllib.request.Request(URL,headers={"User-Agent":"Cloud-Pool-Pass283/1"})
   with urllib.request.urlopen(req,timeout=30) as response: raw=response.read(524289)
   if len(raw)>524288 or hashlib.sha256(raw).hexdigest()!=PROFILE_SHA: raise RuntimeError("Moby profile integrity mismatch")
   obj=json.loads(raw)
   if obj.get("defaultAction")!="SCMP_ACT_ERRNO": raise RuntimeError("Moby profile is not fail-closed")
   rules=obj.get("syscalls",[])
   if not any("unshare" in x.get("names",[]) and "CAP_SYS_ADMIN" in x.get("includes",{}).get("caps",[]) for x in rules): raise RuntimeError("Moby base namespace guard missing")
   for syscall in ("clone","unshare"):
    rules.append({"names":[syscall],"action":"SCMP_ACT_ALLOW","args":[{"index":0,"value":NS_MASK,"valueTwo":CLONE_NEWUSER,"op":"SCMP_CMP_MASKED_EQ"}],"comment":f"Pass283: {syscall} only CLONE_NEWUSER namespace flag","includes":{"arches":["SCMP_ARCH_X86_64"]},"excludes":{}})
   profile_path.write_text(json.dumps(obj,indent=2)+"\n")
   report["seccomp_source"]={"commit":REF,"sha256":PROFILE_SHA,"rules":["clone(CLONE_NEWUSER only)","unshare(CLONE_NEWUSER only)"],"setns_added":False,"sys_admin_added":False}
   verify=Path(__file__).with_name("pass283-verify-chromium.py")
   if not verify.is_file(): raise RuntimeError("Chromium verifier source missing")
   shutil.copyfile(verify,root/"verify.py")
   packages="ca-certificates curl unzip python3 libasound2t64 libatk1.0-0t64 libatk-bridge2.0-0t64 libatspi2.0-0t64 libcairo2 libcups2t64 libdbus-1-3 libdrm2 libexpat1 libfontconfig1 libfreetype6 libgbm1 libglib2.0-0t64 libgtk-3-0t64 libnspr4 libnss3 libpango-1.0-0 libpangocairo-1.0-0 libx11-6 libx11-xcb1 libxcb1 libxcomposite1 libxdamage1 libxext6 libxfixes3 libxkbcommon0 libxrandr2 libxrender1 libxshmfence1 libxtst6 libvulkan1 fonts-liberation fonts-noto-color-emoji"
   dockerfile="\n".join([
    f"FROM {IMAGE}",
    "ENV DEBIAN_FRONTEND=noninteractive",
    f"RUN apt-get update && apt-get install -y --no-install-recommends {packages} && rm -rf /var/lib/apt/lists/*",
    "RUN mkdir -p /opt/chrome",
    f"RUN curl --fail --silent --show-error --location --proto '=https' --tlsv1.2 {CHROME_URL} -o /tmp/chrome.zip && unzip -q /tmp/chrome.zip -d /opt/chrome && echo CFT_ARCHIVE_EXTRACTED",
    f"RUN actual=\$(sha256sum /opt/chrome/chrome-linux64/chrome | awk '{{print \$1}}'); echo CFT_BINARY_SHA256=\$actual; test \"\$actual\" = \"{CHROME_SHA}\"",
    f"RUN version=\$(/opt/chrome/chrome-linux64/chrome --version | sed 's/[[:space:]]*\\$//'); echo CFT_BROWSER_VERSION=\$version; test \"\$version\" = \"Google Chrome for Testing {CHROME_VERSION}\"",
    "RUN test ! -e /opt/chrome/chrome-linux64/chrome-sandbox && echo CFT_SUID_HELPER_ABSENT",
    "RUN ldd /opt/chrome/chrome-linux64/chrome > /tmp/chrome-ldd.txt 2>&1 || true; cat /tmp/chrome-ldd.txt; ! grep -q 'not found' /tmp/chrome-ldd.txt",
    "RUN rm -f /tmp/chrome.zip",
    "COPY verify.py /opt/verify.py",
    "RUN chmod 0555 /opt/verify.py"
   ])
   (root/"Dockerfile").write_text(dockerfile+"\n")
   run(["docker","build","--pull","--no-cache","-t",TAG,"-f",str(root/"Dockerfile"),str(root)],timeout=900)
   info=json.loads(run(["docker","info","--format","{{json .}}"]).stdout)
   report["docker_security_options"]=info.get("SecurityOptions",[])
   create=["docker","create","--name",CONTAINER,"--network","none","--read-only","--cap-drop","ALL","--security-opt","no-new-privileges=true","--security-opt",f"seccomp={profile_path}","--pids-limit","128","--memory","1073741824","--cpus","1.0","--shm-size","64m","--user","65532:65532","--tmpfs","/tmp:rw,noexec,nosuid,nodev,size=256m","--env","HOME=/tmp","--entrypoint","python3",TAG,"/opt/verify.py"]
   run(create)
   inspect=json.loads(run(["docker","inspect",CONTAINER]).stdout)[0]
   h=inspect["HostConfig"]; c=inspect["Config"]; mounts=inspect.get("Mounts",[])
   checks={"network_none":h.get("NetworkMode")=="none","readonly_rootfs":h.get("ReadonlyRootfs") is True,"cap_drop_all":"ALL" in (h.get("CapDrop") or []),"no_new_privileges":any("no-new-privileges=true" in str(x) for x in (h.get("SecurityOpt") or [])),"custom_seccomp":any(str(x).startswith("seccomp=") for x in (h.get("SecurityOpt") or [])),"tmpfs_tmp":"/tmp" in (h.get("Tmpfs") or {}),"pids_limit":h.get("PidsLimit")==128,"memory_limit":h.get("Memory")==1073741824,"cpu_limit":h.get("NanoCpus")==1000000000,"non_root_user":c.get("User")=="65532:65532","not_privileged":h.get("Privileged") is False,"no_host_mounts":not any(x.get("Type") in ("bind","volume") for x in mounts)}
   report["container_config_checks"]=checks
   if not all(checks.values()): raise RuntimeError("container security assertion failed")
   run(["docker","start",CONTAINER])
   code=int(run(["docker","wait",CONTAINER]).stdout.strip())
   logs=run(["docker","logs",CONTAINER],check=False)
   output=(logs.stdout+logs.stderr)[-12000:]
   report["container_exit_code"]=code; report["container_output"]=output
   if code!=0:
    report["final_state"]="CHROMIUM_SANDBOX_FAILED"
    raise RuntimeError("Chromium sandbox proof failed in constrained container")
   if '"final_state": "CHROMIUM_USERNS_AND_SECCOMP_SANDBOX_VERIFIED"' not in output: raise RuntimeError("positive Chromium sandbox state missing")
   report["final_state"]="CHROMIUM_USERNS_AND_SECCOMP_SANDBOX_VERIFIED"
  except Exception as error:
   report["error"]=str(error)
   if report["final_state"]=="BLOCKED": report["final_state"]="BLOCKED_INFRA_OR_IMAGE"
  finally:
   for args in (["docker","rm","-f",CONTAINER],["docker","image","rm","-f",TAG]):
    try: run(args,check=False)
    except OSError: pass
 print(json.dumps(report,sort_keys=True))
 summary=os.environ.get("GITHUB_STEP_SUMMARY")
 if summary:
  with open(summary,"a") as stream: stream.write("## Pass 283 Chromium sandbox proof\n\n"+json.dumps(report,indent=2,sort_keys=True)+"\n")
 return 0 if report["final_state"]=="CHROMIUM_USERNS_AND_SECCOMP_SANDBOX_VERIFIED" else 1
if __name__=="__main__": sys.exit(main())
