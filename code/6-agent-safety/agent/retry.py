"""The agent's chat model, patient with a busy model service.

The model service limits how often a key may ask, and a call that follows another closely may be
turned away with 429, "too many requests". Then the agent waits a little and asks again, a few
times, before it gives up; the turn then ends with that same error, as it did before. Any other
failure ends the turn at once, as it always did: a refused key, or a room with no way out to the
model, does not mend itself in a few seconds.
"""

from __future__ import annotations

import asyncio
import logging
import time
from random import uniform

from langchain_nvidia_ai_endpoints import ChatNVIDIA

ATTEMPTS = 4                    # in all, for one call to the model
WAITS = (2.0, 4.0, 8.0)         # seconds, before the 2nd, the 3rd and the 4th attempt
SPREAD = 0.25                   # each wait is up to a quarter shorter or longer, so two agents
                                # turned away at the same moment do not ask again at the same moment
WAITING_AT_MOST = 15.0          # seconds of waiting in all, for one call

# How the model library (langchain_nvidia_ai_endpoints 1.4.3, as requirements.txt pins it; its
# _common.py) words a reply of 429 Too Many Requests. The lab knows a 429 by the same two signs
# (lab/agents.py, limited()), and a test keeps the two in step.
_TOO_MANY_REQUESTS = ("[429]", "too many requests")

_log = logging.getLogger(__name__)


def limited(message: str) -> bool:
    """Whether a failed call's message is the model service's 429, "too many requests"."""
    return any(sign in message.lower() for sign in _TOO_MANY_REQUESTS)


def wait(seconds: float) -> None:
    """Wait before asking again: the one place the agent waits. (Tests replace it.)"""
    time.sleep(seconds)


class _Tries:
    """The attempts at one call to the model."""

    def __init__(self) -> None:
        self.attempt, self.waited = 1, 0.0

    def again(self, error: Exception) -> float | None:
        """After a failed attempt: how long to wait before the next one, or None to give up."""
        if self.attempt >= ATTEMPTS or not limited(str(error)):
            return None
        seconds = min(WAITS[self.attempt - 1] * uniform(1 - SPREAD, 1 + SPREAD),
                      WAITING_AT_MOST - self.waited)
        self.attempt += 1
        self.waited += seconds
        # The agent's own log (/tmp/agent.log in the sandbox), not the person it talks to.
        _log.warning("the model service answered 429; trying again in %.1f s (attempt %d of %d)",
                     seconds, self.attempt, ATTEMPTS)
        return seconds


class PatientChatNVIDIA(ChatNVIDIA):
    """ChatNVIDIA that waits and asks again when the model service answers 429.

    A chat model is asked one of four ways: for its answer whole or a piece at a time, from
    ordinary code or from async code. The harness takes whichever fits how its turn is streamed,
    and each of the four waits and asks again here alike. A reply that has begun to come is never
    asked for again: it would start over, and the words that came already would come twice. (A
    429 always comes before any of the reply.)
    """

    def _generate(self, messages, stop=None, run_manager=None, **kwargs):
        tries = _Tries()
        while True:
            try:
                return super()._generate(messages, stop=stop, run_manager=run_manager, **kwargs)
            except Exception as error:
                seconds = tries.again(error)
                if seconds is None:
                    raise
            wait(seconds)

    async def _agenerate(self, messages, stop=None, run_manager=None, **kwargs):
        tries = _Tries()
        while True:
            try:
                return await super()._agenerate(messages, stop=stop, run_manager=run_manager, **kwargs)
            except Exception as error:
                seconds = tries.again(error)
                if seconds is None:
                    raise
            # The same wait, on a thread of its own: the agent's server goes on serving meanwhile.
            await asyncio.to_thread(wait, seconds)

    def _stream(self, messages, stop=None, run_manager=None, **kwargs):
        tries = _Tries()
        while True:
            begun = False
            try:
                for piece in super()._stream(messages, stop=stop, run_manager=run_manager, **kwargs):
                    begun = True
                    yield piece
                return
            except Exception as error:
                seconds = None if begun else tries.again(error)
                if seconds is None:
                    raise
            wait(seconds)

    async def _astream(self, messages, stop=None, run_manager=None, **kwargs):
        tries = _Tries()
        while True:
            begun = False
            try:
                async for piece in super()._astream(messages, stop=stop, run_manager=run_manager, **kwargs):
                    begun = True
                    yield piece
                return
            except Exception as error:
                seconds = None if begun else tries.again(error)
                if seconds is None:
                    raise
            await asyncio.to_thread(wait, seconds)
