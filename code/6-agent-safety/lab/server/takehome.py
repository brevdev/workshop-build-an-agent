"""The files to keep, and the room summed up from what is really there."""

from __future__ import annotations

from collections.abc import Iterable, Mapping

import yaml

from .. import settings
from . import content
from .views import MODEL_SEAT, WIRE_OF, Decision, FeedItem, Recap, RecapModel


def files() -> list[str]:
    """Every file in room/, as a path from the module's folder, in order."""
    room = settings.ROOM_DIR
    if not room.is_dir():
        return []
    return sorted(str(path.relative_to(settings.MODULE_DIR)) for path in room.rglob("*") if path.is_file())


def read_only_paths(policy: str | None) -> int:
    """How many paths the sandbox's own policy lets the agent read and not write."""
    try:
        data = yaml.safe_load(policy or "")
    except yaml.YAMLError:
        return 0
    rules = data.get("filesystem_policy") if isinstance(data, dict) else None
    listed = rules.get("read_only") if isinstance(rules, dict) else None
    return len(listed) if isinstance(listed, list) else 0


def recap(present: list[str], texts: Mapping[str, str | None], listed: list[dict],
          decisions: Iterable[Decision], feed: Iterable[FeedItem]) -> Recap:
    """The room as it stands: `present` are the pieces that are in (the lab's names), `texts`
    the files they wrote, `listed` every proposal OpenShell holds. The counts of what was
    decided come from this session's decisions; everything else is read, not remembered."""
    decisions = list(decisions)
    opened = {at for ats in content.piece_endpoints(texts).values() for at in ats}
    standing = {f"{proposal['host']}:{proposal['port']}" for proposal in listed
                if proposal.get("status") == "approved" and proposal.get("host")}
    model = content.model()
    calls = sum(1 for item in feed if item.layer == "inference" and item.event.kind == "allowed")
    return Recap(
        pieces=[WIRE_OF[piece] for piece in present],
        models=[RecapModel(id=MODEL_SEAT, label=model.label, seat="efficient", steps=calls)]
        if "model" in present else [],
        tools=[content.TOOL_LABELS[tool] for tool in content.TOOLS] if "tools" in present else [],
        allowed_hosts=len(opened | standing),
        read_only_paths=read_only_paths(texts.get("sandbox")),
        approved=sum(1 for decision in decisions if decision.decision == "approved"),
        rejected=sum(1 for decision in decisions if decision.decision == "rejected"),
        revoked=sum(1 for decision in decisions if decision.decision == "revoked"),
        standing=len(standing),
    )
