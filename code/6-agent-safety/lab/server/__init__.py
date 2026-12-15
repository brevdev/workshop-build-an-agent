"""The lab's server: one process that the launcher tile starts, serving the page and its API.

It listens on 127.0.0.1 only; the launcher's proxy is the way in. Everything it shows comes from
the real lab underneath (lab.runtime, lab.pieces, lab.agents, lab.proposals, lab.oslog): it keeps
a view for the page, and it can always rebuild that view from the real world.
"""
