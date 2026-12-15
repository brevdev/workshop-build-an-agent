"""The lab's command runner: every command is real, recorded, and never shows a key."""

import pytest

from lab import settings, shell


def test_run_returns_output_and_exit_code_and_records_the_command():
    before = len(shell.ledger())
    ran = shell.run(["sh", "-c", "echo hi; echo no >&2; exit 3"])
    assert (ran.code, ran.out, ran.err, ran.ok) == (3, "hi\n", "no\n", False)
    assert shell.ledger()[before:] == [ran]


def test_check_raises_and_carries_the_run():
    with pytest.raises(shell.CommandFailed) as caught:
        shell.run(["sh", "-c", "echo broke >&2; exit 2"], check=True)
    assert caught.value.ran.code == 2
    assert "broke" in str(caught.value)


def test_a_registered_secret_is_masked_in_text_output_and_the_shown_command():
    shell.register_secret("s3cr3t-value")
    assert shell.mask("x s3cr3t-value y") == "x •••• y"
    ran = shell.run(["echo", "token=s3cr3t-value"])
    assert ran.shown() == "echo token=••••"
    assert ran.out == "token=••••\n"


def test_short_values_are_not_treated_as_secrets():
    shell.register_secret("true")
    assert shell.mask("it is true") == "it is true"


def test_stdin_is_closed_so_a_command_that_reads_it_returns_at_once():
    ran = shell.run(["cat"], timeout=5)
    assert ran.code == 0 and ran.seconds < 2


def test_a_timeout_returns_124_and_says_so():
    ran = shell.run(["sleep", "5"], timeout=0.2)
    assert ran.code == 124
    assert "timed out" in ran.err


def test_a_missing_program_returns_127_instead_of_raising():
    ran = shell.run(["m6lab-no-such-program"])
    assert ran.code == 127
    assert "m6lab-no-such-program" in ran.err


def test_record_false_keeps_a_command_out_of_the_ledger():
    before = len(shell.ledger())
    shell.run(["true"], record=False)
    assert len(shell.ledger()) == before


def test_on_run_is_called_with_each_recorded_command():
    seen = []
    shell.on_run(seen.append)
    ran = shell.run(["echo", "watched"])
    assert seen == [ran]


def test_stream_gives_lines_as_they_come_and_is_recorded_as_background():
    before = len(shell.ledger())
    proc = shell.stream(["sh", "-c", "echo one; echo two"])
    assert [line.strip() for line in proc.stdout] == ["one", "two"]
    assert proc.wait(timeout=5) == 0
    (started,) = shell.ledger()[before:]
    assert started.background and started.argv[0] == "sh"


def test_base_env_points_openshell_at_the_lab_and_loads_keys(tmp_path, monkeypatch):
    secrets = tmp_path / "secrets.env"
    secrets.write_text("NVIDIA_API_KEY=nvapi-test-0123456789\nEMPTY_KEY=\n")
    monkeypatch.setattr(settings, "SECRETS_FILE", secrets)
    monkeypatch.delenv("NVIDIA_API_KEY", raising=False)
    env = shell.base_env()
    assert env["OPENSHELL_GATEWAY"] == settings.GATEWAY == "m6lab"
    assert env["OPENSHELL_TELEMETRY_ENABLED"] == "false"
    assert env["OPENSHELL_COLOR"] == "never"
    assert env["NVIDIA_API_KEY"] == "nvapi-test-0123456789"
    assert "EMPTY_KEY" not in env
    assert shell.mask("key nvapi-test-0123456789") == "key ••••"


def test_the_environment_wins_over_the_secrets_file(tmp_path, monkeypatch):
    secrets = tmp_path / "secrets.env"
    secrets.write_text("NVIDIA_API_KEY=nvapi-from-file-000000\n")
    monkeypatch.setattr(settings, "SECRETS_FILE", secrets)
    monkeypatch.setenv("NVIDIA_API_KEY", "nvapi-from-env-1111111")
    assert shell.base_env()["NVIDIA_API_KEY"] == "nvapi-from-env-1111111"
    assert shell.mask("nvapi-from-env-1111111") == "••••"


def test_a_listener_that_fails_does_not_break_the_command_or_the_other_listeners():
    seen = []

    def broken(ran):
        raise RuntimeError("a listener with a mistake in it")

    shell.on_run(broken)
    shell.on_run(seen.append)
    try:
        ran = shell.run(["echo", "still runs"])
    finally:
        shell._listeners.remove(broken)
        shell._listeners.remove(seen.append)
    assert ran.ok and seen == [ran]


def test_a_quiet_stream_has_no_pipe_that_could_fill_up():
    proc = shell.stream(["sh", "-c", "yes | head -c 300000"], quiet=True)
    assert proc.stdout is None
    assert proc.wait(timeout=10) == 0       # into a pipe nobody reads, this would never finish


def test_a_listener_that_stops_listening_hears_no_more():
    heard = []
    shell.on_run(heard.append)
    shell.run(["true"])
    shell.off_run(heard.append)
    shell.off_run(heard.append)             # twice is not an error
    shell.run(["true"])
    assert [ran.argv for ran in heard] == [("true",)]


# -- a program that is there but cannot be run (final review, Minor 8) ------------------------------
# For example a wrong-architecture openshell in the state folder's bin/. The lab says so in its own
# words, as it does for a missing program, instead of a raw errno reaching the page.

CANNOT_RUN = {
    # kind: (the file's text, its mode, what the lab's words say)
    "not allowed to run": ("#!/bin/sh\necho hi\n", 0o644, "Permission denied"),
    "made for another machine": ("\x00\x01\x02 no #! line, and nothing this processor can load\n", 0o755,
                                 "it is not a program this machine can run"),
}


def _cannot_run(tmp_path, kind):
    """A file where the lab's openshell command would be, which this machine cannot run."""
    text, mode, _ = CANNOT_RUN[kind]
    program = tmp_path / "bin" / "openshell"
    program.parent.mkdir()
    program.write_bytes(text.encode("latin-1"))
    program.chmod(mode)
    return program


@pytest.mark.parametrize("kind", sorted(CANNOT_RUN))
def test_a_program_that_cannot_be_run_returns_126_with_the_labs_words_instead_of_raising(tmp_path, kind):
    program = _cannot_run(tmp_path, kind)
    ran = shell.run([str(program), "--version"])
    assert (ran.code, ran.ok) == (126, False)
    assert ran.err.startswith(f"cannot run {program}: ") and CANNOT_RUN[kind][2] in ran.err


@pytest.mark.parametrize("kind", sorted(CANNOT_RUN))
def test_a_stream_of_a_program_that_cannot_be_run_ends_at_once_with_the_labs_words(tmp_path, kind):
    """As a command that fails at once would: the lab's log followers read its one line, find it
    ended, and stop it without an error."""
    program = _cannot_run(tmp_path, kind)
    before = len(shell.ledger())
    proc = shell.stream([str(program), "logs", "my-agent", "--tail"])
    assert proc.poll() == proc.wait(timeout=1) == 126
    (said,) = list(proc.stdout)
    assert said.startswith(f"cannot run {program}: ") and CANNOT_RUN[kind][2] in said
    proc.terminate()
    proc.kill()
    (recorded,) = shell.ledger()[before:]
    assert (recorded.code, recorded.err, recorded.background) == (126, said.strip(), False)


def test_a_stream_of_a_missing_program_ends_at_once_too():
    proc = shell.stream(["m6lab-no-such-program"], quiet=True)
    assert proc.stdout is None, "a quiet stream has no output to read, as before"
    assert proc.poll() == 127
