#!/usr/bin/env bash
# preflight.sh — read-only environment readiness check for a LOCAL
# Build-an-Agent workshop install. Makes NO changes. Prints PASS/WARN/FAIL
# per check and a verdict. Exit 0 when no blocking (FAIL) issues, else 1.
#
# FAIL  = will block setup; fix before proceeding.
# WARN  = expected on a fresh box, or non-fatal; setup handles most of these.
set -uo pipefail

pass=0; warn=0; fail=0
P(){ printf '  \033[32mPASS\033[0m  %s\n' "$1"; pass=$((pass+1)); }
W(){ printf '  \033[33mWARN\033[0m  %s\n' "$1"; warn=$((warn+1)); }
F(){ printf '  \033[31mFAIL\033[0m  %s\n' "$1"; fail=$((fail+1)); }

echo "== Build-an-Agent workshop — local preflight =="

# --- OS / arch (hard requirements) ---
[ "$(uname -s)" = "Linux" ] && P "OS is Linux" || F "OS is $(uname -s); NVIDIA AI Workbench targets Linux"
arch="$(uname -m)"
case "$arch" in
  x86_64|aarch64|arm64) P "CPU architecture: $arch (supported)";;
  *) F "CPU architecture: $arch (unsupported; need x86_64 or aarch64)";;
esac

# --- GPU (strong WARN: M4's RL training needs a local GPU; the other modules use hosted models) ---
if command -v nvidia-smi >/dev/null 2>&1; then
  gpu="$(nvidia-smi --query-gpu=name --format=csv,noheader 2>/dev/null | head -1)"
  [ -n "$gpu" ] && P "NVIDIA GPU: $gpu" \
    || W "nvidia-smi present but reports no GPU — M4 (RL training) will not run"
else
  W "No nvidia-smi / NVIDIA GPU — the hosted-model modules work, but M4's training needs a local GPU; 'nvwb start' may require --no-gpus"
fi

# --- Disk (CUDA toolkit + torch + container images are large) ---
avail_gb=$(( $(df -Pk / | awk 'NR==2{print $4}') / 1024 / 1024 ))
if   [ "$avail_gb" -ge 60 ]; then P "Disk free on /: ${avail_gb} GB"
elif [ "$avail_gb" -ge 40 ]; then W "Disk free on /: ${avail_gb} GB (tight; build wants ~40-60 GB)"
else F "Disk free on /: ${avail_gb} GB (need ~40 GB+; CUDA 12.8 + torch + images)"; fi

# --- RAM (source compiles of mamba-ssm/causal-conv1d are memory-hungry) ---
mem_gb=$(( $(awk '/MemTotal/{print $2}' /proc/meminfo) / 1024 / 1024 ))
[ "$mem_gb" -ge 16 ] && P "RAM: ${mem_gb} GB" || W "RAM: ${mem_gb} GB (16 GB+ recommended)"

# --- sudo (first-time Workbench/driver/docker install + CDI need it) ---
if sudo -n true 2>/dev/null; then P "Passwordless sudo available"
elif sudo -v 2>/dev/null;  then W "sudo works but may prompt — run 'sudo -v' just before BACKGROUND setup (it cannot answer a prompt)"
else F "No non-interactive sudo — run 'sudo -v' first (or configure passwordless sudo); BACKGROUND setup cannot answer a password prompt"; fi

# --- docker ---
if command -v docker >/dev/null 2>&1; then
  docker info >/dev/null 2>&1 && P "Docker reachable as this user" \
    || W "Docker installed but not reachable (daemon down or group not joined); setup tries 'sudo systemctl start docker'"
else
  W "Docker not installed — 'nvwb install --docker' installs it on first run (needs sudo + network)"
fi

# --- Module 6 (the OpenShell Lab): Linux 6.2+ with Landlock and Docker Engine 28+ on this host ---
# WARN, not FAIL: only Module 6's lab needs them. A container shares the host's kernel, so only
# a newer machine image fixes an older kernel; an older Docker Engine can be updated.
kver="$(uname -r)"; kmaj="${kver%%.*}"; krest="${kver#*.}"; kmin="${krest%%[!0-9]*}"
if [ "${kmaj:-0}" -gt 6 ] 2>/dev/null || { [ "${kmaj:-0}" -eq 6 ] && [ "${kmin:-0}" -ge 2 ]; } 2>/dev/null; then
  if [ -r /sys/kernel/security/lsm ] && ! grep -qw landlock /sys/kernel/security/lsm; then
    W "Linux $kver, but Landlock is not switched on — Module 6's OpenShell Lab needs it (Ubuntu 24.04 or later has it on)"
  else
    P "Linux $kver (Module 6's OpenShell Lab needs 6.2 or newer, with Landlock)"
  fi
else
  W "Linux $kver — Module 6's OpenShell Lab needs Linux 6.2 or newer (Landlock); only a newer machine image fixes that (Ubuntu 24.04 or later)"
fi
if command -v docker >/dev/null 2>&1; then
  dver="$(docker version --format '{{.Server.Version}}' 2>/dev/null)"
  if [ -n "$dver" ]; then
    [ "${dver%%.*}" -ge 28 ] 2>/dev/null && P "Docker Engine $dver (Module 6's OpenShell Lab needs 28 or newer)" \
      || W "Docker Engine $dver — Module 6's OpenShell Lab needs Docker Engine 28 or newer; update Docker"
  fi
fi

# --- nvidia-ctk (writes the GPU device spec behind the project's /run/cdi mount) ---
command -v nvidia-ctk >/dev/null 2>&1 && P "nvidia-ctk present (CDI/GPU mount ready)" \
  || W "nvidia-ctk missing — installed with 'nvwb install --drivers'; it writes /run/cdi/nvidia.yaml, the GPU device spec behind the project's /run/cdi mount"

# --- Workbench already installed? ---
[ -x "$HOME/.nvwb/bin/nvwb-cli" ] && P "NVIDIA AI Workbench already installed" \
  || W "NVIDIA AI Workbench not installed — setup downloads + installs it (first run)"

# --- Network reachability (WARN, not FAIL: corporate proxies/IPv6 cause false negatives; setup fails loudly if truly blocked) ---
R(){ curl -fsSL --max-time 12 -o /dev/null "$1" 2>/dev/null && P "Reachable: $2" || W "Unreachable: $2 — required on a FRESH box ($1)"; }
R "https://github.com"                                                  "github.com (clone + source builds)"
R "https://workbench.download.nvidia.com/stable/workbench-cli/LATEST"   "workbench.download.nvidia.com (Workbench CLI)"
R "https://build.nvidia.com"                                            "build.nvidia.com (NIM endpoints + API keys)"

echo
echo "== Summary: ${pass} pass, ${warn} warn, ${fail} fail =="
if [ "$fail" -gt 0 ]; then echo "Blocking issues present — resolve FAILs before running setup.sh."; exit 1; fi
echo "No blocking issues. Ready for setup.sh."; exit 0
