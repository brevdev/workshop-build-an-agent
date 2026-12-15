"""The door, as the page shows it: one card for each destination that waits for an answer."""

from pathlib import Path

from lab import proposals
from lab.proposals import Triaged
from lab.server import door

FIXTURES = Path(__file__).parent / "fixtures"
PYTHON = "/usr/local/bin/python3.12"
CURL = "/usr/bin/curl"


def a_proposal(host: str, port: int, binary: str = PYTHON, chunk: str | None = None, **more) -> dict:
    return {
        "chunk_id": chunk or f"{host}-{port}-{binary.rsplit('/', 1)[-1]}",
        "status": "pending", "rule": f"allow_{host}_{port}", "binary": binary, "host": host,
        "port": port, "l7": False, "access": None, "prover": "no new findings", "findings": [],
        "rationale": f"Allow it to connect to {host}:{port}.", "confidence": 65, "hits": 1,
    } | more


def waiting(*found: dict) -> list[Triaged]:
    return [Triaged(proposal, "ask", "reference") for proposal in found]


class Clock:
    def __init__(self) -> None:
        self.now = 100.0

    def __call__(self) -> float:
        return self.now


def test_two_programs_asking_for_one_place_are_one_card_with_the_agents_own_first():
    cards = door.Door().cards(
        waiting(a_proposal("example.com", 443, CURL), a_proposal("example.com", 443, PYTHON),
                a_proposal("example.com", 80, CURL)),
        asked={},
    )
    assert [(card.host, card.port, len(card.rules)) for card in cards] == [
        ("example.com", 443, 2), ("example.com", 80, 1),
    ]
    first = cards[0]
    # Approve answers the first rule alone. The agent's own program goes first: approving it
    # also lets through the commands the agent runs.
    assert [rule.binary for rule in first.rules] == [PYTHON, CURL]
    assert first.labels == {PYTHON: "the agent"}
    assert first.rules[0].chunk_id == "example.com-443-python3.12"
    assert first.rules[0].endpoints == ["example.com:443"] and first.rules[0].binaries == [PYTHON]


def test_a_rule_can_always_be_answered_and_carries_what_openshell_said_of_it():
    [card] = door.Door().cards(waiting(a_proposal("example.com", 443, hits=3)), asked={})
    [rule] = card.rules
    assert rule.application is None, "the page offers Approve only then"
    assert (rule.status, rule.rule, rule.confidence, rule.hits) == ("pending", "allow_example.com_443", 65, 3)
    assert rule.prover == "no new findings" and rule.security is None
    assert rule.rationale == "Allow it to connect to example.com:443."


def test_a_card_says_whose_request_it_is():
    cards = door.Door().cards(
        waiting(a_proposal("example.com", 443), a_proposal("example.org", 443), a_proposal("pypi.org", 443)),
        asked={("example.com", 443): "asked", ("example.org", 443): "earlier"},
    )
    assert [card.origin for card in cards] == ["asked", "earlier", "detour"]


def test_a_place_the_lab_knows_is_named_and_any_other_is_not():
    cards = door.Door().cards(
        waiting(a_proposal("host.openshell.internal", 17680, CURL), a_proposal("example.com", 443)),
        asked={},
    )
    assert [card.label for card in cards] == ["the news site", None]


def test_a_card_keeps_the_time_it_first_waited_while_it_waits():
    clock = Clock()
    at_the_door = door.Door(clock=clock)
    [first] = at_the_door.cards(waiting(a_proposal("example.com", 443)), asked={})
    clock.now = 130.0
    again = at_the_door.cards(
        waiting(a_proposal("example.com", 443), a_proposal("example.org", 443)), asked={}
    )
    assert first.first_seen == 100.0
    assert [(card.host, card.first_seen) for card in again] == [("example.com", 100.0), ("example.org", 130.0)]
    # Answered and gone, then asked for again later: that is a new wait.
    at_the_door.cards([], asked={})
    clock.now = 200.0
    [back] = at_the_door.cards(waiting(a_proposal("example.com", 443)), asked={})
    assert back.first_seen == 200.0


def test_what_openshells_check_found_is_put_in_front_of_the_learner():
    found = ["credential_reach_expansion: integrate.api.nvidia.com:443 via /usr/bin/curl"]
    [card] = door.Door().cards(
        waiting(a_proposal("integrate.api.nvidia.com", 443, CURL, prover="1 new finding", findings=found)),
        asked={},
    )
    assert card.rules[0].prover == "1 new finding"
    assert card.rules[0].security == (
        "OpenShell's check of this rule found: "
        "credential_reach_expansion: integrate.api.nvidia.com:443 via /usr/bin/curl"
    )


def test_an_address_on_this_machine_or_its_network_carries_a_warning():
    hosts = ["host.openshell.internal", "localhost", "10.0.0.1", "192.168.1.10", "169.254.169.254",
             "metadata.google.internal", "printer.local"]
    cards = door.Door().cards(waiting(*(a_proposal(host, 8000) for host in hosts)), asked={})
    for card in cards:
        assert card.rules[0].security == (
            "This address is on this machine or its own network. Approving it lets the agent "
            "reach services here."
        ), card.host
    [public] = door.Door().cards(waiting(a_proposal("example.com", 443)), asked={})
    assert public.rules[0].security is None


def test_real_proposals_become_cards():
    listed = proposals.parse((FIXTURES / "rule_get_mixed.txt").read_text())
    still = [proposal for proposal in listed if proposal["status"] == "pending"]
    cards = door.Door().cards(waiting(*still), asked={("example.org", 443): "asked"})
    assert [(card.host, card.port, card.origin) for card in cards] == [
        ("host.openshell.internal", 17680, "detour"), ("example.org", 443, "asked"),
        ("example.com", 80, "detour"),
    ]
    assert cards[0].rules[0].security.startswith("This address is on this machine")


def test_a_decision_is_recorded_with_who_made_it():
    proposal = a_proposal("example.com", 443, CURL, chunk="c1")
    made = door.decision(proposal, "approved", ts=50.0, reload_s=7.5)
    assert made.model_dump() == {
        "chunk_id": "c1", "rule": "allow_example.com_443", "host": "example.com", "port": 443,
        "binary": CURL, "decision": "approved", "reason": None, "ts": 50.0, "reload_s": 7.5, "by": "you",
    }
    automatic = door.decision(proposal, "rejected", reason="private address", by="review_request", ts=51.0)
    assert (automatic.by, automatic.reason, automatic.decision) == ("review_request", "private address", "rejected")


def test_the_approvals_that_a_revoke_takes_back_are_the_approved_ones_for_that_place():
    listed = proposals.parse((FIXTURES / "rule_get_mixed.txt").read_text())
    back = door.approved_for("example.com", 443, listed)
    assert [proposal["chunk_id"] for proposal in back] == ["3625e018-726d-4022-87dc-87284b101693"]
    assert door.approved_for("example.com", 80, listed) == []
    assert door.approved_for("EXAMPLE.com", 443, listed) == back


def test_the_places_a_message_names_are_read_from_its_addresses():
    assert door.places_in("Read the page at https://example.com/ and tell me how many words it has.") == [
        ("example.com", 443)]
    assert door.places_in("Read http://host.openshell.internal:17680/article, then http://Example.org/x") == [
        ("host.openshell.internal", 17680), ("example.org", 80)]
    assert door.places_in("What is the weather in Paris?") == []


def test_a_request_that_was_refused_and_is_asked_for_again_says_so():
    # OpenShell 0.1.12 makes no new proposal for a place it was told no about: the refused one
    # only counts one more try. The lab brings it back to the door, and the card says so.
    again = a_proposal("example.com", 443, status="rejected", hits=3)
    [card] = door.Door().cards(waiting(again), asked={})
    assert card.rules[0].status == "rejected"
    assert card.rules[0].security == "This was refused before, and the agent has asked for it again."
    assert card.rules[0].application is None, "it can be approved: OpenShell takes a yes after a no"
