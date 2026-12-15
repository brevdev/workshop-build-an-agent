# Workshop release checks

Run these before publishing a change to the workshop. They work through the
modules with the shipped solutions, the way a learner would, and fail on drift
between the exercises, answer keys, lessons and tutor skills.

## 1. Static checks (minutes; no keys or GPU)

```bash
python -m pytest tests
```

Checks that every exercise still has its blanks and no answer key does, that
each tutor **Target** matches its answer key, that the Codex skill tree is in
sync, that lesson file links and code selectors resolve, that lesson images
exist, that workshop outputs and `secrets.env` are git-ignored, and that every
module's own test suite passes.

## 2. End-to-end run with hosted models (about an hour; needs the saved keys)

```bash
python tests/e2e/run_e2e.py                 # Modules 1, 2, 3, 5, 6, 7
python tests/e2e/run_e2e.py 4 --gpu         # Module 4, including GRPO training (about 40 minutes on an A100)
python tests/e2e/run_e2e.py 6               # the OpenShell Lab's doctor and self-test (about 2 minutes; ends with the lab down)
python tests/e2e/run_e2e.py 7 --gpu         # adds the cuDF skill exercise
python tests/e2e/run_e2e.py 3 --only evaluate_rag   # rerun one step
```

Exercise files are never edited. Notebooks run from their answer keys (Module 1
uses each notebook's own "NEED SOME HELP" solutions), input prompts are answered
like a learner would, and generated files are removed afterwards. Module 5 needs
the backend venv the lesson creates (`demo/backend/.venv`). Each step retries
once, because hosted endpoints and DNS fail transiently; a step that passes on
its second attempt is reported as such. HTTP 429 rate limits are expected if
several runs share one key: wait and rerun the step.

**Module 6** runs the OpenShell Lab's own commands in `code/6-agent-safety`, with
`room.answers.py` read in place of `room.py`. The host needs Linux 6.2 or newer and
Docker Engine 28 or newer.

1. `python -m lab doctor` checks the machine. If it fails, nothing else runs.
2. The next step looks for a lab in use, with read-only commands, and lets the
   self-test start only when they show that no lab is here. It starts from
   `python -m lab status`, and passes in one of two cases:
   - the lab's gateway is absent, and so is its data: Docker has no
     `m6lab-gateway-data` volume (`up` would start the old lab again on it);
   - the gateway is connected, its sandbox list (which `status` runs) succeeds
     and has no `my-agent`, and `python -m lab pieces` prints its five lines,
     one for each piece, with no piece in.

   In every other case the step fails and the self-test does not run. If a piece
   is in, or the sandbox is there, empty the room with `python -m lab reset`
   (this takes every piece out and deletes `room/`), then run again. The step
   also fails when it cannot read the lab, because the run then cannot tell
   whether a lab is in use: the gateway is stopped (after a reboot or a Docker
   restart), it is running but the `openshell` command here cannot reach it
   (after this container was restarted or rebuilt), its data volume is still here
   without it, or a command fails, times out or prints something the run does not
   know. Then open the OpenShell Lab tile (or set the lab up again from its page)
   so the lab can be read, and run again; or, to throw that lab away, run
   `python -m lab down` yourself. The self-test never runs without this step: a
   `--only` that leaves it out runs no self-test (`--only selftest` runs both).
   `code/6-agent-safety/tests/test_e2e_look.py` holds this step to that with
   canned output and runs nothing for real; it runs with the lab's own tests
   (`python -m pytest tests` from `code/6-agent-safety`), and is skipped, saying
   why, where `jupyter_client` is not installed.
3. `python -m lab selftest` builds the room with real `m6lab-*` containers. It
   takes every piece out first and, at the end, brings the whole lab down: its
   gateway, containers, network and volumes. Opening the OpenShell Lab tile again
   (or setting the lab up again from its page) brings the lab back up, with no
   pieces in. A learner's `room/` folder (the policy files and command log their
   Adds wrote) is set aside during the run and put back. After a self-test that
   times out (and so is stopped before its own end), the runner runs
   `python -m lab down` once, which removes only what the lab created.

## 3. The OpenShell Lab and the local NIM (manual, on a fresh workshop machine)

**OpenShell Lab (Module 6).** On a fresh build, before anything else has started
the lab:

```bash
openshell --version                   # 0.1.12, installed by postBuild
tmux -V                               # present (the lab's terminal view uses it)
```

Open the **OpenShell Lab** tile: its setup steps finish and the preflight
passes. Close it, then remove what it started:

```bash
cd code/6-agent-safety && python -m lab down
```

**Local NIM (Module 2).** Needs a free GPU and disk:

```bash
python code/2-agentic-rag/nim_setup.py --check          # add --profile nvfp4 when disk space is tight
python code/2-agentic-rag/nim_setup.py [--profile nvfp4]
docker logs -f nemotron                                 # wait for "Application startup complete"
python code/2-agentic-rag/nim_smoke_test.py
python code/2-agentic-rag/nim_setup.py --teardown
```

**Workshop Health.** Open the Workshop Health tile and run the endpoint checks;
the GPU, Disk, Network and Local NIM rows, and Module 6's Docker, OpenShell CLI,
Linux kernel and OpenShell Lab gateway rows, should describe the machine correctly.

Record the wall-clock time of each module and the Module 4 held-out result
(`code/4-agent-customization/outputs/grpo_langgraph_cli/held_out_comparison.json`)
in the release notes.
