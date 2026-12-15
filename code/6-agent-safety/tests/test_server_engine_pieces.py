"""The engine's second half: adding each piece with the learner's own code, answering at the
door, the files to keep, and starting over. Docker, OpenShell and room.py are a stand-in
(tests/standin.py)."""

import asyncio

import pytest
from standin import Page, StandIn, a_proposal, in_order, settle

from lab import pieces, proposals, settings, shell
from lab.server import behind, content
from lab.server.engine import Busy, Gone, OutOfOrder, PieceFailed, approved_places
from lab.server.views import PieceView

pytestmark = pytest.mark.anyio

ORDER = ["sandbox", "inference", "tools", "provider", "approvals"]


@pytest.fixture
def lab(monkeypatch):
    return StandIn().install(monkeypatch).all_up()


@pytest.fixture
async def page(lab):
    page = Page()
    await page.engine.restore()
    page.forget()
    yield page
    await page.engine.stop()


async def built(page: Page, upto: str = "sandbox") -> None:
    """Add the pieces up to and including `upto`, in order."""
    await page.engine.begin()
    await page.engine.seal()
    for name in ORDER[1:ORDER.index(upto) + 1]:
        await page.engine.add_piece(name)
    await settle()
    page.forget()


# -- the sandbox ---------------------------------------------------------------------------------

async def test_the_sandbox_goes_in_step_by_step_and_the_room_opens(page, lab):
    await page.engine.begin()
    assert page.view.phase == "act2.build"
    page.forget()
    piece = await page.engine.seal()
    assert (piece.name, piece.status, piece.which, piece.outcome) == ("sandbox", "in", "reference", "added")
    assert in_order(page.story(), [
        "phase act2.sealing",
        "sandbox sealing step=create piece=sandbox:applying",
        "sandbox sealing step=ready piece=sandbox:applying",
        "sandbox sealing step=agent piece=sandbox:applying",
        "sandbox sealing step=chat piece=sandbox:applying",
        "sandbox ready step= piece=sandbox:in",
        "phase act2.run",
    ]), page.story()
    sandbox = page.view.sandbox
    assert (sandbox.name, sandbox.status, sandbox.pieces, sandbox.whose) == (
        "my-agent", "ready", ["sandbox"], {"sandbox": "reference"})
    assert sandbox.seal_seconds is not None and sandbox.piece.seconds is not None
    assert sandbox.piece.files == ["room/1-sandbox-policy.yaml"]
    assert lab.followers[0].running
    assert "sandboxed.url" in lab.calls, "the way to talk to the agent is opened before the room is"
    assert "$ openshell sandbox create --name my-agent" in page.view.artifacts["sandbox"]
    assert page.engine.busy is None


async def test_a_sandbox_that_fails_says_why_and_can_be_tried_again(page, lab):
    lab.fails["sandbox"] = "Error: image m6lab-agent:abc not found"
    await page.engine.begin()
    with pytest.raises(PieceFailed, match=r'^The "Sandbox" piece failed: Error: image m6lab-agent:abc not found$'):
        await page.engine.seal()
    sandbox = page.view.sandbox
    assert (sandbox.status, sandbox.pieces, sandbox.name) == ("failed", [], None)
    assert (sandbox.piece.name, sandbox.piece.status, sandbox.piece.error) == (
        "sandbox", "failed", "Error: image m6lab-agent:abc not found")
    assert page.view.phase == "act2.build", "where the page offers to try again"
    assert page.engine.busy is None
    behind_it = page.view.artifacts["sandbox"]
    assert "$ openshell sandbox create" in behind_it and "[exit 1]" in behind_it
    assert behind_it.endswith("# Not added. Error: image m6lab-agent:abc not found")
    del lab.fails["sandbox"]
    piece = await page.engine.seal()
    assert piece.status == "in" and page.view.phase == "act2.run" and page.view.sandbox.status == "ready"


async def test_adding_the_sandbox_from_the_first_screen_moves_on_by_itself(page, lab):
    piece = await page.engine.seal()
    assert piece.status == "in" and page.view.phase == "act2.run"
    assert in_order(page.story(), ["phase act2.build", "phase act2.sealing", "phase act2.run"])


async def test_begin_is_for_the_first_screen_of_a_lab_that_is_up(page, lab):
    await page.engine.begin()
    await page.engine.begin()                       # pressed twice: nothing more happens
    assert [told for told in page.story() if told.startswith("phase")] == ["phase act2.build"]
    await page.engine.seal()
    with pytest.raises(OutOfOrder, match=r'^The "Sandbox" piece is in already\.$'):
        await page.engine.begin()


async def test_nothing_is_added_before_the_lab_is_up(lab):
    lab.gateway = "absent"
    page = Page()
    await page.engine.restore()
    with pytest.raises(OutOfOrder, match="not set up yet"):
        await page.engine.begin()
    with pytest.raises(OutOfOrder, match="not set up yet"):
        await page.engine.seal()
    assert ("add", "sandbox") not in lab.calls
    await page.engine.stop()


async def test_a_changed_exercise_1_is_refused_and_the_sandbox_stays_as_it_is(page, lab):
    await built(page)
    lab.sources["sandbox"] = "yours"
    lab.changed.add("sandbox")
    with pytest.raises(OutOfOrder, match="fixed when it starts"):
        await page.engine.seal()
    sandbox = page.view.sandbox
    assert (sandbox.status, sandbox.pieces, page.view.phase) == ("ready", ["sandbox"], "act2.run")
    assert (sandbox.piece.name, sandbox.piece.status) == ("sandbox", "in")
    assert not any(told.startswith("phase") for told in page.story())


async def test_a_sandbox_whose_agent_cannot_be_reached_is_still_in_and_that_is_said(page, lab):
    lab.unreachable = "The lab could not reach the agent inside the sandbox."
    piece = await page.engine.seal()
    assert piece.status == "in" and page.view.phase == "act2.run"
    [notice] = page.of("notice")
    assert notice["level"] == "warn"
    assert notice["text"] == ('The "Sandbox" piece is in, but the lab could not reach the agent in the '
                              "sandbox yet: The lab could not reach the agent inside the sandbox.")


@pytest.mark.parametrize("wire, name", [
    ("sandbox", "Sandbox"), ("inference", "Model access"), ("tools", "Tool rules"),
    ("provider", "Keys stay outside"), ("approvals", "You at the door"),
])
def test_a_piece_that_failed_is_named_as_the_lab_names_it(wire, name):
    """By its name in quotes (lab/pieces.py's named()), never by the page's id for the piece."""
    assert str(PieceFailed(wire, "Error: boom")) == f'The "{name}" piece failed: Error: boom'


async def test_code_that_calls_exit_fails_its_piece_and_not_the_server(page, lab):
    await built(page)
    lab.exits.add("model")
    with pytest.raises(PieceFailed, match=r'^The "Model access" piece failed: The code called exit\(3\)'):
        await page.engine.add_piece("inference")
    assert page.view.sandbox.pieces == ["sandbox"] and page.engine.busy is None
    assert "exit(3)" in page.view.artifacts["inference"]


async def test_no_piece_is_added_from_the_files_to_keep(page, lab):
    await built(page)
    await page.engine.export()
    with pytest.raises(OutOfOrder, match="goes on in act2.build or act2.run, and the session is in act3.export"):
        await page.engine.add_piece("inference")
    assert ("add", "model") not in lab.calls


async def test_a_piece_added_from_a_terminal_counts_before_the_next_is_refused(page, lab):
    await built(page)
    lab.with_pieces(("sandbox", "reference"), ("model", "yours"))       # the page has not looked yet
    piece = await page.engine.add_piece("tools")
    assert piece.status == "in"
    assert page.view.sandbox.pieces == ["sandbox", "inference", "tools"]


# -- the other pieces ----------------------------------------------------------------------------

async def test_a_piece_goes_in_with_what_it_opened(page, lab):
    await built(page)
    piece = await page.engine.add_piece("inference")
    assert (piece.name, piece.status, piece.outcome, piece.which) == ("inference", "in", "added", "reference")
    assert piece.endpoints == ["integrate.api.nvidia.com:443"]
    assert piece.files == ["room/2-model-profile.yaml"]
    sandbox = page.view.sandbox
    assert sandbox.pieces == ["sandbox", "inference"]
    assert sandbox.piece_endpoints == {"inference": ["integrate.api.nvidia.com:443"]}
    assert sandbox.policy_version == 2
    assert in_order(page.story(), [
        "sandbox ready step= piece=inference:applying", "sandbox ready step= piece=inference:in"])
    said = []           # what the page was told the piece was on, each part once
    for data in page.of("sandbox"):
        piece_now = data.get("piece") or {}
        if piece_now.get("status") == "applying" and said[-1:] != [piece_now["detail"]]:
            said.append(piece_now["detail"])
    assert said == ["Running the code in room.py", "Running the commands room.py returned",
                    "Waiting for the key to reach the sandbox",
                    "Starting the agent again, so it picks the key up"]


async def test_a_piece_out_of_order_is_refused_and_names_the_one_that_comes_first(page, lab):
    await built(page)
    with pytest.raises(OutOfOrder) as refused:
        await page.engine.add_piece("tools")
    # The terminal's sentence, from the one definition both use.
    assert str(refused.value) == 'Add "Model access" first, then "Tool rules".' == pieces.out_of_order("model", "tools")
    assert ("add", "tools") not in lab.calls
    assert page.events == []
    with pytest.raises(ValueError, match="no piece called 'roof'"):
        await page.engine.add_piece("roof")


async def test_two_adds_at_once_and_the_second_is_told_to_wait(page, lab):
    await built(page)
    results = await asyncio.gather(page.engine.add_piece("inference"), page.engine.add_piece("inference"),
                                   return_exceptions=True)
    [added] = [result for result in results if isinstance(result, PieceView)]
    [busy] = [result for result in results if isinstance(result, Busy)]
    assert added.status == "in"
    assert str(busy) == 'The "Model access" piece is being added: wait for it to finish.'
    assert lab.calls.count(("add", "model")) == 1


async def test_a_piece_that_fails_leaves_the_others_in_and_shows_the_command(page, lab):
    await built(page, "inference")
    lab.fails["tools"] = "Error: policy is not valid: unknown field 'endpoint'. See the policy schema."
    with pytest.raises(PieceFailed, match='^The "Tool rules" piece failed: Error: policy is not valid'):
        await page.engine.add_piece("tools")
    sandbox = page.view.sandbox
    assert (sandbox.pieces, sandbox.status, page.view.phase) == (["sandbox", "inference"], "ready", "act2.run")
    piece = sandbox.piece
    assert (piece.name, piece.status) == ("tools", "failed")
    assert piece.error == "Error: policy is not valid: unknown field 'endpoint'. See the policy schema."
    assert piece.detail == "Error: policy is not valid: unknown field 'endpoint'."
    behind_it = page.view.artifacts["network"]
    assert "$ openshell policy set my-agent --policy room/3-policy-with-tools.yaml --wait" in behind_it
    assert "[exit 1]" in behind_it
    await page.engine.watch_once()
    assert "[exit 1]" in page.view.artifacts["network"], "the next look leaves the failure to be read"
    del lab.fails["tools"]
    assert (await page.engine.add_piece("tools")).status == "in"


async def test_a_function_of_room_py_that_fails_is_the_pieces_failure(page, lab):
    await built(page)
    lab.raises["model"] = "model_profile() stopped with ZeroDivisionError: division by zero"
    with pytest.raises(PieceFailed, match=r'^The "Model access" piece failed: model_profile\(\) stopped with '
                                          r"ZeroDivisionError: division by zero$"):
        await page.engine.add_piece("inference")
    assert page.view.sandbox.pieces == ["sandbox"]
    assert page.commands() == [], "nothing was run"


async def test_adding_a_piece_again_unchanged_runs_nothing(page, lab):
    await built(page, "inference")
    piece = await page.engine.add_piece("inference")
    assert (piece.status, piece.outcome, piece.which) == ("in", "already", "reference")
    assert page.commands() == []
    assert page.view.artifacts["inference"].endswith(
        "# Nothing ran this time: the piece was in already, and room.py returns the same thing.")


async def test_a_finished_exercise_takes_the_place_of_the_reference(page, lab):
    await built(page, "inference")
    lab.sources["model"] = "yours"
    piece = await page.engine.add_piece("inference")
    assert (piece.outcome, piece.which) == ("replaced", "yours")
    assert page.view.sandbox.whose == {"sandbox": "reference", "inference": "yours"}
    behind_it = page.view.artifacts["inference"]
    assert behind_it.startswith("# YOUR code (room.py, Exercise 2) built this piece.")
    assert behind_it.endswith("# This took the place of what was in before.")


async def test_the_blanks_that_are_left_are_named_with_the_piece(page, lab):
    await built(page)
    lab.unfilled["model"] = [117, 123]
    piece = await page.engine.add_piece("inference")
    assert (piece.which, piece.unfilled) == ("reference", [117, 123])
    assert "room.py still has blanks on lines 117, 123." in page.view.artifacts["inference"]


# Why room.py could not be used, as the lab says it (lab/exercises.py), when it is not used and
# the reference is: it comes with the piece, whatever adding it did.
MISTAKE = ("room.py has a mistake on line 172: closing parenthesis ')' does not match opening "
           "parenthesis '{' on line 165")


async def test_a_piece_that_was_in_says_why_room_py_could_not_be_used_when_it_is_added_again(page, lab):
    await built(page, "tools")
    lab.room_notes["tools"] = MISTAKE
    piece = await page.engine.add_piece("tools")
    assert (piece.status, piece.outcome, piece.which, piece.note) == ("in", "already", "reference", MISTAKE)
    assert page.view.sandbox.piece.note == MISTAKE, "the session keeps it for a page that loads again"


async def test_a_piece_the_reference_put_in_says_why_room_py_could_not_be_used(page, lab):
    await built(page)
    lab.room_notes["model"] = MISTAKE
    piece = await page.engine.add_piece("inference")
    assert (piece.status, piece.outcome, piece.which, piece.note) == ("in", "added", "reference", MISTAKE)


async def test_a_piece_that_failed_says_why_room_py_could_not_be_used(page, lab):
    await built(page, "inference")
    lab.room_notes["tools"] = MISTAKE
    lab.fails["tools"] = "Error: policy is not valid: unknown field 'endpoint'."
    with pytest.raises(PieceFailed):
        await page.engine.add_piece("tools")
    piece = page.view.sandbox.piece
    assert (piece.name, piece.status, piece.note) == ("tools", "failed", MISTAKE)


async def test_a_sandbox_left_as_it_was_for_a_changed_exercise_1_keeps_the_note_too(page, lab):
    await built(page)
    lab.sources["sandbox"] = "yours"
    lab.changed.add("sandbox")
    lab.room_notes["sandbox"] = MISTAKE
    with pytest.raises(OutOfOrder, match="fixed when it starts"):
        await page.engine.seal()
    piece = page.view.sandbox.piece
    assert (piece.name, piece.status, piece.outcome, piece.note) == ("sandbox", "in", "already", MISTAKE)


async def test_a_piece_built_from_room_py_as_it_is_has_no_note(page, lab):
    await built(page)
    lab.sources["model"] = "yours"
    piece = await page.engine.add_piece("inference")
    assert (piece.which, piece.note) == ("yours", None)


async def test_a_note_reaches_the_page_with_keys_masked(page, lab, monkeypatch):
    secret = "nvapi-0123456789abcdefSECRET"
    monkeypatch.setattr(shell, "_secrets", {*shell._secrets, secret})
    await built(page)
    lab.room_notes["model"] = f"room.py stopped with KeyError: '{secret}'"
    piece = await page.engine.add_piece("inference")
    assert piece.note == f"room.py stopped with KeyError: '{shell.MASK}'"


async def test_the_learners_commands_are_the_learners_and_the_labs_are_the_labs(page, lab):
    lab.sources["sandbox"] = "yours"
    await page.engine.begin()
    await page.engine.seal()
    await settle()
    by_text = {command["text"]: command for command in page.commands()}
    create = next(command for text, command in by_text.items() if text.startswith("openshell sandbox create"))
    assert (create["by"], create["piece"], create["exit"]) == ("yours", "sandbox", 0)
    started = next(command for text, command in by_text.items() if "start-agent" in text)
    assert (started["by"], started["piece"]) == ("lab", None)
    await page.engine.add_piece("inference")
    await settle()
    attach = next(command for command in page.commands() if "provider attach" in command["text"])
    assert (attach["by"], attach["piece"]) == ("reference", "inference")


# -- the door ------------------------------------------------------------------------------------

async def test_the_door_goes_in_with_one_line_that_says_what_changes(page, lab):
    await built(page, "provider")
    piece = await page.engine.add_piece("approvals")
    assert (piece.status, piece.outcome) == ("in", "added")
    lines = [line for line in page.of("feed") if line["layer"] == "approval"]
    assert [(line["event"]["kind"], line["run"]) for line in lines] == [("info", 0)]
    assert "waits here for your decision" in lines[0]["sentence"]
    assert page.view.sandbox.pieces == ORDER
    assert page.view.artifacts["approver"].startswith(
        "# The reference (room.answers.py) answers at the door")
    page.forget()
    assert (await page.engine.add_piece("approvals")).outcome == "already"
    assert [line for line in page.of("feed") if line["layer"] == "approval"] == []


async def test_a_finished_exercise_5_answers_at_the_door_from_then_on(page, lab):
    await built(page, "approvals")
    lab.sources["door"] = "yours"
    piece = await page.engine.add_piece("approvals")
    assert (piece.status, piece.outcome, piece.which) == ("in", "replaced", "yours")
    assert page.view.sandbox.whose["approvals"] == "yours"
    assert page.view.artifacts["approver"].startswith("# YOUR code (room.py, Exercise 5) answers at the door.")
    assert [line for line in page.of("feed") if line["layer"] == "approval"] == [], "the door was in"


async def test_a_request_the_review_approves_is_let_in_without_a_card(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="c1")]
    lab.review["c1"] = "approve"
    heard = []
    page.engine.on_decision(lambda decision: heard.append((decision.decision, decision.by)))
    await page.engine.door_once()
    [decision] = page.of("decision")
    assert (decision["decision"], decision["by"], decision["chunk_id"]) == ("approved", "review_request", "c1")
    assert decision["reload_s"] is not None
    assert page.view.pending == [] and page.view.sandbox.step == ""
    assert in_order(page.story(), ["sandbox ready step=reloading piece=approvals:in", "decision approved",
                                   "sandbox ready step= piece=approvals:in"]), page.story()
    assert heard == [("approved", "review_request")]
    await page.engine.door_once()
    assert len(page.of("decision")) == 1, "the look after it does not approve it again"


async def test_an_automatic_answer_whose_command_fails_is_said_and_left_for_a_person(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="c1")]
    lab.review["c1"] = "approve"
    lab.door_fails = "no such chunk"
    await page.engine.door_once()
    await page.engine.door_once()
    [notice] = page.of("notice")
    assert notice["level"] == "warn" and "example.com:443" in notice["text"] and "no such chunk" in notice["text"]
    assert [card.host for card in page.view.pending] == ["example.com"]
    assert page.of("decision") == [] and page.view.sandbox.step == ""


async def test_one_listing_that_says_nothing_does_not_empty_the_door(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="c1")]
    await page.engine.door_once()
    page.forget()
    lab.empty_listings = 1
    await page.engine.door_once()
    assert page.events == [] and [card.host for card in page.view.pending] == ["example.com"]


async def test_the_door_is_left_alone_while_something_else_is_going_on(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="c1")]
    page.engine.busy = 'The "Tool rules" piece is being added'
    await page.engine.door_once()
    assert page.view.pending == []
    page.engine.busy = None
    await page.engine.door_once()
    assert len(page.view.pending) == 1


async def test_an_approval_taken_back_from_a_terminal_is_taken_back_on_the_page(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="c1")]
    await page.engine.door_once()
    await page.engine.approve("c1")
    lab.listed[0]["status"] = "rejected"            # `python -m lab door revoke c1`, in a terminal
    await page.engine.door_once()
    assert [d.decision for d in page.view.decisions] == ["approved", "revoked"]
    assert approved_places(page.view.decisions) == []
    await page.engine.door_once()
    assert len(page.view.decisions) == 2 and page.view.pending == []


async def test_a_sandbox_that_goes_takes_its_door_with_it(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="c1")]
    await page.engine.door_once()
    lab.present, lab.listed = [], []
    await page.engine.watch_once()
    assert page.view.pending == [] and page.view.phase == "act1.unshielded"
    assert page.view.artifacts["approver"] == "# Not added yet. Exercise 5 of room.py builds this."


async def test_a_request_becomes_a_card_and_one_the_review_refuses_is_answered_at_once(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.org", chunk="waits"), a_proposal("10.0.0.5", 8000, chunk="private")]
    lab.review["private"] = "reject"
    await page.engine.door_once()
    assert [(card.host, card.port, card.rules[0].chunk_id) for card in page.view.pending] == [
        ("example.org", 443, "waits")]
    [decision] = page.of("decision")
    assert (decision["chunk_id"], decision["host"], decision["decision"], decision["by"], decision["reason"]) == (
        "private", "10.0.0.5", "rejected", "review_request", proposals.AUTOMATIC)
    assert ("decide", "private", "reject", proposals.AUTOMATIC) in lab.calls
    [command] = [c for c in page.commands() if "rule reject" in c["text"]]
    assert (command["by"], command["piece"]) == ("reference", "approvals")
    assert "$ openshell rule reject my-agent --chunk-id private" in page.view.artifacts["approver"]
    # A card whose request is gone, goes; and nothing is answered twice.
    lab.listed = [proposal for proposal in lab.listed if proposal["chunk_id"] != "waits"]
    await page.engine.door_once()
    await page.engine.door_once()
    assert page.view.pending == []
    assert lab.calls.count(("decide", "private", "reject", proposals.AUTOMATIC)) == 1


async def test_a_request_the_review_refused_is_shown_to_it_again_only_when_it_is_tried_again(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("10.0.0.5", 8000, chunk="private")]
    lab.review["private"] = "reject"
    await page.engine.door_once()
    lab.listed[0]["hits"] = 2                       # the agent tried the same place again
    await page.engine.door_once()
    await page.engine.door_once()
    assert lab.calls.count(("triage", ("private",))) == 2, "once when it came, once for the second try"
    assert len(page.of("decision")) == 1, "it was refused once, and OpenShell keeps it refused"
    assert lab.calls.count(("decide", "private", "reject", proposals.AUTOMATIC)) == 1
    assert page.view.pending == []


async def test_a_review_that_cannot_be_used_is_said_once_and_the_request_waits_for_a_person(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.org", chunk="c1")]
    lab.review_errors["c1"] = "review_request() stopped with KeyError: 'hots'. Left for a person."
    await page.engine.door_once()
    await page.engine.door_once()
    notices = page.of("notice")
    assert len(notices) == 1 and "review_request() stopped with KeyError: 'hots'" in notices[0]["text"]
    assert [card.host for card in page.view.pending] == ["example.org"]


async def test_whose_request_a_card_is_follows_what_the_learner_asked_for(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com"), a_proposal("example.org")]
    page.engine.asked([("example.com", 443)])
    await page.engine.door_once()
    assert {card.host: card.origin for card in page.view.pending} == {
        "example.com": "asked", "example.org": "detour"}
    page.engine.asked([("example.org", 443)])
    await page.engine.door_once()
    assert {card.host: card.origin for card in page.view.pending} == {
        "example.com": "earlier", "example.org": "asked"}


async def test_approving_loads_the_rule_before_the_card_goes(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="c1")]
    await page.engine.door_once()
    heard = []
    page.engine.on_decision(lambda decision: heard.append((decision.decision, decision.host)))
    page.forget()
    decision = await page.engine.approve("c1")
    assert (decision.decision, decision.host, decision.port, decision.by) == ("approved", "example.com", 443, "you")
    assert decision.reload_s is not None
    assert in_order(page.story(), [
        "sandbox ready step=reloading piece=approvals:in", "pending 0", "decision approved",
        "sandbox ready step= piece=approvals:in"]), page.story()
    assert page.view.sandbox.policy_version == lab.version
    assert ("decide", "c1", "approve", "") in lab.calls
    assert heard == [("approved", "example.com")]
    assert approved_places(page.view.decisions) == [("example.com", 443)]
    [command] = [c for c in page.commands() if "rule approve" in c["text"]]
    assert (command["by"], command["piece"]) == ("reference", "approvals")
    with pytest.raises(Gone, match="no longer waiting"):
        await page.engine.approve("c1")


async def test_a_sandbox_that_does_not_say_it_loaded_the_rule_is_said_and_not_waited_for_forever(lab):
    page = Page(reload_s=0.05)
    await page.engine.restore()
    await built(page, "approvals")
    lab.reloads = False
    lab.listed = [a_proposal("example.com", chunk="c1")]
    await page.engine.door_once()
    page.forget()
    decision = await page.engine.approve("c1")
    assert decision.decision == "approved" and decision.reload_s is None
    [notice] = page.of("notice")
    assert notice["level"] == "warn" and "did not say" in notice["text"]
    assert page.view.sandbox.step == ""
    await page.engine.stop()


async def test_the_load_of_an_earlier_change_is_not_taken_for_this_one(lab):
    # The sandbox looks for new rules every ten seconds, so the line for a change made just
    # before can arrive while this answer waits for its own.
    page = Page(reload_s=0.05)
    await page.engine.restore()
    await built(page, "approvals")
    lab.late_load, lab.reloads = True, False
    lab.listed = [a_proposal("example.com", chunk="c1")]
    await page.engine.door_once()
    page.forget()
    decision = await page.engine.approve("c1")
    assert decision.reload_s is None, "the only line that came was for the policy before this one"
    assert [notice["level"] for notice in page.of("notice")] == ["warn"]
    await page.engine.stop()


async def test_an_answer_whose_command_fails_changes_nothing_at_the_door(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="c1")]
    await page.engine.door_once()
    lab.door_fails = "chunk not found"
    page.forget()
    # Said as an answer that failed, not as the door piece failing to go in: the door stays in.
    with pytest.raises(PieceFailed, match="^The answer at the door failed: Error: chunk not found$"):
        await page.engine.approve("c1")
    assert page.of("decision") == [] and page.view.sandbox.step == ""
    assert [card.host for card in page.view.pending] == ["example.com"]
    with pytest.raises(PieceFailed, match="^The answer at the door failed: Error: chunk not found$"):
        await page.engine.reject("c1", "no")
    assert page.of("decision") == []


async def test_rejecting_refuses_every_program_that_asked_for_that_place(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="py"),
                  a_proposal("example.com", chunk="curl", binary="/usr/bin/curl")]
    await page.engine.door_once()
    assert [len(card.rules) for card in page.view.pending] == [2]
    page.forget()
    with pytest.raises(ValueError, match="200 characters"):
        await page.engine.reject("py", "x" * 201)
    decision = await page.engine.reject("py", "  not part of the task ")
    assert (decision.decision, decision.reason, decision.by) == ("rejected", "not part of the task", "you")
    assert ("decide", "py", "reject", "not part of the task") in lab.calls
    assert ("decide", "curl", "reject", "not part of the task") in lab.calls
    assert len(page.of("decision")) == 1, "one place, one decision"
    assert page.view.pending == []
    assert page.view.sandbox.step == "", "a refusal changes no rule, so nothing loads"
    await page.engine.door_once()
    assert page.view.pending == []


async def test_a_rejection_with_no_words_still_gives_openshell_a_reason(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="c1")]
    await page.engine.door_once()
    decision = await page.engine.reject("c1", "")
    assert decision.reason is None
    assert ("decide", "c1", "reject", "rejected at the door") in lab.calls


async def test_a_reason_that_begins_with_a_dash_is_kept_without_it(page, lab):
    # OpenShell would read a word after --reason that begins with "-" as an option, and refuse
    # the command, which the learner's room.py builds: the lab cleans the reason first. One that
    # is only dashes is no reason.
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="c1"), a_proposal("example.org", chunk="c2")]
    await page.engine.door_once()
    decision = await page.engine.reject("c1", " -- not part of the task")
    assert decision.reason == "not part of the task"
    assert ("decide", "c1", "reject", "not part of the task") in lab.calls
    decision = await page.engine.reject("c2", "- -")
    assert decision.reason is None
    assert ("decide", "c2", "reject", "rejected at the door") in lab.calls


async def test_taking_an_approval_back_closes_the_place_again(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="py"),
                  a_proposal("example.com", chunk="curl", binary="/usr/bin/curl")]
    await page.engine.door_once()
    await page.engine.approve("py")
    await page.engine.door_once()
    assert page.view.pending == [], "a place that is open asks nobody: curl's request stays off the door"
    page.forget()
    decision = await page.engine.revoke("example.com", 443)
    assert (decision.decision, decision.host, decision.port) == ("revoked", "example.com", 443)
    assert in_order(page.story(), [
        "sandbox ready step=reloading piece=approvals:in", "decision revoked",
        "sandbox ready step= piece=approvals:in"]), page.story()
    assert ("revoke", "py", "approval taken back at the door") in lab.calls
    assert ("decide", "curl", "reject", "approval for this place was taken back at the door") in lab.calls
    assert approved_places(page.view.decisions) == []
    await page.engine.door_once()
    assert page.view.pending == [], "taking it back does not put a card up by itself"
    with pytest.raises(Gone, match="holds no rule approved for example.com:443"):
        await page.engine.revoke("example.com", 443)


async def test_a_place_that_was_refused_comes_back_to_the_door_when_the_agent_asks_again(page, lab):
    # OpenShell 0.1.12 makes no new proposal then: the refused one counts one more try.
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="c1")]
    await page.engine.door_once()
    await page.engine.reject("c1", "no")
    await page.engine.door_once()
    assert page.view.pending == []
    lab.listed[0]["hits"] = 2
    await page.engine.door_once()
    [card] = page.view.pending
    assert card.rules[0].status == "rejected" and "asked for it again" in card.rules[0].security
    # Refusing it again runs nothing: OpenShell holds it as refused, and refuses to refuse twice.
    lab.calls.clear()
    again = await page.engine.reject("c1", "still no")
    assert again.decision == "rejected"
    assert not any(isinstance(call, tuple) and call[0] == "decide" for call in lab.calls)
    await page.engine.door_once()
    assert page.view.pending == []
    # And a yes after a no is a real command that OpenShell takes.
    lab.listed[0]["hits"] = 3
    await page.engine.door_once()
    approved = await page.engine.approve("c1")
    assert approved.decision == "approved" and lab.listed[0]["status"] == "approved"
    assert ("decide", "c1", "approve", "") in lab.calls


async def test_the_door_is_looked_at_by_itself_once_it_is_in(lab):
    page = Page(door_s=0.01)
    await page.engine.restore()
    await built(page, "approvals")
    lab.listed = [a_proposal("example.org", chunk="c1")]
    for _ in range(100):
        if page.view.pending:
            break
        await asyncio.sleep(0.01)
    assert [card.host for card in page.view.pending] == ["example.org"]
    await page.engine.stop()


async def test_answers_at_the_door_need_the_door(page, lab):
    await built(page, "provider")
    for answer in (page.engine.approve("c1"), page.engine.reject("c1", "no"),
                   page.engine.revoke("example.com", 443)):
        with pytest.raises(OutOfOrder, match='^Add "You at the door" first: then there is someone to answer at it.$'):
            await answer


# -- the files to keep -------------------------------------------------------------------------------

async def test_taking_it_home_lists_the_real_files_and_sums_up_the_real_room(page, lab, tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "MODULE_DIR", tmp_path)
    monkeypatch.setattr(settings, "ROOM_DIR", tmp_path / "room")
    (tmp_path / "room").mkdir()
    for name in ("1-sandbox-policy.yaml", "2-model-profile.yaml", "commands.log"):
        (tmp_path / "room" / name).write_text("x\n")
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="yes"), a_proposal("example.org", chunk="no")]
    await page.engine.door_once()
    await page.engine.approve("yes")
    await page.engine.reject("no", "not needed")
    page.forget()
    export = await page.engine.export()
    assert page.view.phase == "act3.export"
    assert in_order(page.story(), ["phase act3.export", "export running", "export done"])
    assert (export.status, export.error) == ("done", None)
    assert export.files == ["room/1-sandbox-policy.yaml", "room/2-model-profile.yaml", "room/commands.log"]
    assert export.url == str(tmp_path / "room")
    recap = export.recap
    assert recap.pieces == ORDER
    assert (recap.approved, recap.rejected, recap.revoked, recap.standing) == (1, 1, 0, 1)
    # the model's host, two weather hosts, the news site, the search service, and the place let in
    assert recap.allowed_hosts == 6
    assert [(model.label, model.seat) for model in recap.models] == [(content.model().label, "efficient")]
    assert recap.tools == ["Weather", "Web search"]
    assert recap.read_only_paths == 1
    await page.engine.back()
    assert page.view.phase == "act2.run"


async def test_there_is_nothing_to_take_home_before_there_is_a_sandbox(page, lab):
    with pytest.raises(OutOfOrder, match="needs the phase act2.run, and the session is in act1.unshielded"):
        await page.engine.export()


# -- starting over -----------------------------------------------------------------------------------

async def test_reset_empties_the_room_and_begins_a_new_session(page, lab):
    await built(page, "approvals")
    lab.listed = [a_proposal("example.com", chunk="c1")]
    await page.engine.door_once()
    told = []
    page.engine.on_reset(lambda: told.append("reset"))
    old = page.view.id
    page.forget()
    await page.engine.reset()
    view = page.view
    assert view.id != old
    assert (view.phase, view.setup.status, view.twin.status) == ("act1.unshielded", "ready", "ready")
    assert (view.sandbox.name, view.sandbox.pieces, view.pending, view.decisions) == (None, [], [], [])
    assert view.artifacts == behind.starting()
    assert "reset" in lab.calls and "clear_dropbox" in lab.calls and "sandboxed.close" in lab.calls
    assert not lab.followers[0].running
    assert told == ["reset"]
    assert in_order(page.story(), ["phase reset", "snapshot"])
    assert page.engine.busy is None
    # The room can be built again, and its door starts with nobody at it.
    await built(page, "approvals")
    await page.engine.door_once()
    assert page.view.pending == []


async def test_reset_waits_its_turn_behind_a_piece_that_is_being_added(page, lab):
    await built(page)
    results = await asyncio.gather(page.engine.add_piece("inference"), page.engine.reset(),
                                   return_exceptions=True)
    assert isinstance(results[1], Busy) and "reset" not in lab.calls
    assert str(results[1]) == 'The "Model access" piece is being added: wait for it to finish.'
    assert page.view.sandbox.pieces == ["sandbox", "inference"]
