"""The lint that holds Module 6's lesson pages to the workshop's rules.

Module 6's seven lesson pages and its landing page live in .devx/6-agent-safety/. Each rule below is a
small function that takes a page's text and returns what breaks the rule, as (line, what to fix)
pairs. Each rule is tried first on tiny made-up pages, one that breaks it and one that keeps it, and
then on the real pages, one test per page. The rules come from the plan for these pages and from the
style guide their writers work to (.superpowers/sdd/plan-3-study/style-guide.md).

Run it from code/6-agent-safety:

    python -m pytest -q -p no:cacheprovider tests/test_lesson_pages.py

and pick out one page with -k and its file name, for example `-k why_agents`. A page that has not
been written yet fails every rule held to it, and says so; that is expected until the page lands.
"""

import posixpath
import re
from pathlib import Path
from urllib.parse import unquote

import pytest

REPO = Path(__file__).resolve().parents[3]
LESSONS = REPO / ".devx" / "6-agent-safety"
WHERE = ".devx/6-agent-safety"

if not LESSONS.is_dir():
    pytest.skip(f"the lesson pages are not beside this code ({LESSONS} is missing), so there is nothing to lint",
                allow_module_level=True)

SIDEBAR = [  # the sidebar's entries, in order: (title, page)
    ("Setting up Secrets", "secrets.md"),
    ("Why Agents Need a Room", "why_agents_need_a_room.md"),
    ("How OpenShell Works", "how_openshell_works.md"),
    ("Policies, Keys and Approvals", "policies_keys_approvals.md"),
    ("Lab: Meet Your Agent", "lab_meet_your_agent.md"),
    ("Lab: Build the Room", "lab_build_the_room.md"),
    ("Wrapping Up", "wrapping_up.md"),
]
PAGES = [page for _, page in SIDEBAR] + ["README.md"]
CONCEPT_PAGES = ["why_agents_need_a_room.md", "how_openshell_works.md", "policies_keys_approvals.md", "wrapping_up.md"]
LAB_PAGES = ["lab_meet_your_agent.md", "lab_build_the_room.md"]
OPERATOR_PAGE = "why_agents_need_a_room.md"  # the one page that defines "operator"
EXERCISE_PAGE = "lab_build_the_room.md"
LONG_PAGES = [page for page in PAGES if page not in ("secrets.md", "README.md")]
MIN_LINES = 150
PIECES = ["Sandbox", "Model access", "Tool rules", "Keys stay outside", "You at the door"]  # as the lab names them

# The old NemoClaw pages and images are deleted once nothing links to them. Until then a link to one is
# a link to something about to vanish, so it fails even while the file is still there. Each old page
# names the new page that took its place.
RETIRED = {
    "intro_agent_safety.md": "why_agents_need_a_room.md",
    "setup_openclaw.md": "lab_meet_your_agent.md",
    "why_nemoclaw.md": "how_openshell_works.md or policies_keys_approvals.md",
    "setup_nemoclaw.md": "lab_meet_your_agent.md",
    "using_nemoclaw.md": "lab_build_the_room.md",
    "evaluating_safety.md": "wrapping_up.md",
}
RETIRED_IMAGES = {f"img/{name}" for name in (
    "credential_flow_dark.svg", "nemoclaw_architecture_dark.svg", "nemoclaw_deployment_dark.svg",
    "safety_pipeline_dark.svg", "defense_layers_comparison.mmd", "enforcement_spectrum.mmd", "nemoclaw_stack.mmd",
    "openshell_architecture.mmd", "privacy_router_flow.mmd")}

# Words that would bring the old framing, or internal names, back: matched in any case, anywhere on a
# page, code included. NemoClaw on its own is allowed (the pages name it as a concept).
OLD_FRAMING = [
    (r"nemoclaw\s+onboard", ("nobody installs or runs NemoClaw here; name it only as the packaged reference stack "
                             "built on OpenShell")),
    (r"install-nemoclaw", "an install step from the old NemoClaw pages; nobody installs NemoClaw here"),
    (r"openclaw", "OpenClaw is not part of this module; the agent is Module 5's deep agent"),
    (r"privacy\s+router", ("OpenShell 0.1.12 has no Privacy Router: model access is a provider the operator "
                           "attaches, and nothing in OpenShell reads or classifies content")),
    (r"inspects\s+your\s+prompt", "nothing in OpenShell reads, inspects or classifies content"),
    (r"inference\.local", "removed in OpenShell 0.1.0: the agent calls its model's own address, through a provider"),
    (r"\binference\s+set\b", "the openshell inference commands were removed in OpenShell 0.1.0"),
    (r"inference-api", "an internal address; the public pages name none"),
    (r"inference\s+hub", "an internal-only name; the public pages name none"),
    (r"gitlab", "internal links and hosts do not belong in the public repository"),
    (r"nemo[\s-]+evaluator", "NeMo Gym is the workshop's pointer for evaluation, not NeMo Evaluator"),
    (r"\bai-?q\b", "AI-Q left the workshop and is not brought back"),
    (r"nemo\s+agent\s+toolkit", "the NeMo Agent Toolkit (NAT) left the workshop and is not brought back"),
]


# ---------------------------------------------------------------------------------------------------------------
# Reading a page as the browser does.

FENCE = re.compile(r"^[ \t]*(`{3,}|~{3,})")
TAG = re.compile(r"<([a-zA-Z][\w-]*)\b([^>]*)>")
CLASS = re.compile(r"""\bclass\s*=\s*(["'])(.*?)\1""", re.S)


def masked(text):
    """The page with its code (fenced and inline) and its HTML comments blanked out, line for line.

    What is left is what the browser takes for markup and prose: a <details> or a link shown as an
    example in a code block is not a real one. Line numbers still match the file.
    """
    lines, fence = [], None
    for line in text.split("\n"):
        opening = FENCE.match(line)
        if fence:
            closing = line.strip()
            if closing and set(closing) == {fence[0]} and len(closing) >= len(fence):
                fence = None
            lines.append("")
        elif opening:
            fence = opening.group(1)
            lines.append("")
        else:
            lines.append(line)
    body = re.sub(r"<!--.*?-->", lambda m: re.sub(r"[^\n]", " ", m.group(0)), "\n".join(lines), flags=re.S)
    return re.sub(r"`[^`\n]+`", lambda m: " " * len(m.group(0)), body)


def line_of(text, offset):
    return text.count("\n", 0, offset) + 1


def tags(body, name=None):
    """Each opening tag (of one kind, if named): its line, the match, and its set of classes."""
    for tag in TAG.finditer(body):
        if name is None or tag.group(1).lower() == name:
            classes = CLASS.search(tag.group(2))
            yield line_of(body, tag.start()), tag, set(classes.group(2).split()) if classes else set()


# ---------------------------------------------------------------------------------------------------------------
# The rules. Each returns a list of (line, what to fix); line is None when the problem is the page as a whole.

ENTRY = re.compile(r"[ \t]*[*+-][ \t]+\[([^\]]*)\]\([ \t]*([^)\s]+)[ \t]*\)[ \t]*")


def sidebar_problems(text):
    """The sidebar lists exactly the seven pages, in order, under the titles the plan gives them."""
    problems, entries = [], []
    for number, line in enumerate(text.split("\n"), 1):
        if line.strip():
            entry = ENTRY.fullmatch(line)
            if entry:
                entries.append((number, entry.group(1).strip(), entry.group(2)))
            else:
                problems.append((number, f"not a sidebar entry: {line.strip()!r}; each line is * [Title](page.md)"))
    for index in range(max(len(SIDEBAR), len(entries))):
        want = f"* [{SIDEBAR[index][0]}]({SIDEBAR[index][1]})" if index < len(SIDEBAR) else None
        if index >= len(entries):
            problems.append((None, f"entry {index + 1} is missing: it should be {want}"))
            continue
        number, title, page = entries[index]
        if want is None:
            problems.append((number, (f"* [{title}]({page}) is an entry too many: the sidebar lists the seven "
                                      "pages only")))
        elif (title, page) != SIDEBAR[index]:
            problems.append((number, f"entry {index + 1} is * [{title}]({page}); it should be {want}"))
    return problems


MD_LINK = re.compile(r"\]\([ \t]*<?([^)\s>]+)")
HTML_LINK = re.compile(r"""\b(?:href|src)\s*=\s*(["'])(.*?)\1""", re.S)
SCHEME = re.compile(r"^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|//)")


def page_path(target):
    """Where a link lands, as a path from the lessons folder; None for another site or this same page."""
    path = unquote(re.split(r"[?#]", target, maxsplit=1)[0]).strip()
    if not path or SCHEME.match(path):
        return None
    if path.endswith("/"):
        path += "README.md"
    return posixpath.normpath(path.lstrip("/"))


def link_problems(text, exists):
    """Every relative link and image lands on a file that `exists` (a path from the lessons folder) says is there.

    A docsify link may leave out .md. A link to one of the module's own pages that is not written yet is
    left to that page's tests, which already fail. A link to an old page or image that this rebuild deletes
    fails even while the file is still there.
    """
    body = masked(text)
    found = [(line_of(body, m.start()), m.group(1)) for m in MD_LINK.finditer(body)]
    found += [(line_of(body, m.start()), m.group(2)) for m in HTML_LINK.finditer(body)]
    problems = []
    for line, target in sorted(found):
        path = page_path(target)
        if path is None:
            continue
        candidates = [path + ".md", path] if not posixpath.splitext(path)[1] else [path]
        name = candidates[0]
        if name in RETIRED:
            problems.append((line, f"{target} is an old page that this rebuild deletes; link {RETIRED[name]} instead"))
        elif name in RETIRED_IMAGES:
            problems.append((line, (f"{target} is an old image that this rebuild deletes; draw a new one as "
                                    "img/<page number>_<what>_dark.svg")))
        elif name not in PAGES and not any(exists(candidate) for candidate in candidates):
            problems.append((line, f"{target} points at {posixpath.normpath(f'{WHERE}/{name}')}, which does not exist"))
    return problems


def hero_problems(text):
    """One dx-hero, with a title, on the page's first line: it draws the page's only top heading."""
    heroes = [(line, tag) for line, tag, classes in tags(masked(text)) if "dx-hero" in classes]
    if not heroes:
        return [(1, ('no dx-hero: line 1 must be the hero, <div class="dx-hero" data-eyebrow="MODULE 06 / ..." '
                     'data-title="..." data-meta="..."></div>'))]
    problems = []
    line, tag = heroes[0]
    if line != 1:
        problems.append((line, "the dx-hero must be the page's first line, with nothing above it"))
    if not re.search(r"""\bdata-title\s*=\s*(?:"[^"]*\S[^"]*"|'[^']*\S[^']*')""", tag.group(2)):
        problems.append((line, "the dx-hero has no data-title, so the theme draws nothing"))
    problems += [(later, "a second dx-hero: a page has one, on its first line") for later, _ in heroes[1:]]
    return problems


def quiz_problems(text):
    """A concept page checks understanding with at least one dx-quiz island."""
    if any("dx-quiz" in classes for _, _, classes in tags(masked(text))):
        return []
    return [(None, ('no dx-quiz: a concept page ends with at least one quiz island, '
                    '<div class="dx-island dx-quiz dx-reveal"> (style guide 2.8)'))]


MD_IMAGE = re.compile(r"!\[[^\]]*\]\([ \t]*<?([^)\s>]+)")
IMG_SRC = re.compile(r"""<img\b[^>]*?\bsrc\s*=\s*(["'])(.*?)\1""", re.S)


def diagram_problems(text):
    """A concept page shows at least one SVG from the module's img/ folder."""
    body = masked(text)
    images = [m.group(1) for m in MD_IMAGE.finditer(body)] + [m.group(2) for m in IMG_SRC.finditer(body)]
    if any(re.fullmatch(r"img/[^/]+\.svg", page_path(image) or "", re.I) for image in images):
        return []
    return [(None, ("no diagram: a concept page embeds at least one hand-drawn SVG from img/, as "
                    "![Short Title](img/<page number>_<what>_dark.svg) on a line of its own"))]


def details_problems(text):
    """No bare <details>: each one is a dx-peek, or a dx-def inside a dx-defs grid."""
    return [(line, (f"{tag.group(0)} is not a workshop widget: write <details class=\"dx-peek\"> (is-solution for "
                    "an answer), or <details class=\"dx-def\"> inside a dx-defs grid"))
            for line, tag, classes in tags(masked(text), "details") if not classes & {"dx-peek", "dx-def"}]


MERMAID = re.compile(r"^[ \t]*(?:`{3,}|~{3,})[ \t]*mermaid\b", re.I | re.M)


def mermaid_problems(text):
    """No live mermaid: a folded section hides it before it can draw."""
    return [(line_of(text, m.start()), ("a mermaid fence: draw the diagram as a dark SVG in img/ and embed it as "
                                        "![Title](img/<page number>_<what>_dark.svg)"))
            for m in MERMAID.finditer(text)]


def framing_problems(text):
    """None of the words that would bring the old framing, or an internal name, back."""
    problems = [(line_of(text, m.start()), f"{m.group(0)!r}: {why}")
                for pattern, why in OLD_FRAMING for m in re.finditer(pattern, text, re.I)]
    return sorted(problems)


# A term is marked as defined by bolding it where it is defined (style guide 4.4, 4.5).
BOLD_OPERATOR = re.compile(r"\*\*operators?\*\*|__operators?__|<(b|strong)>\s*operators?\s*</\1\s*>", re.I)


def operator_problems(text, page):
    """"Operator" is defined once, on page 2, as **operator**; every other page writes the word plain."""
    body = masked(text)
    bolds = [(line_of(body, m.start()), m.group(0)) for m in BOLD_OPERATOR.finditer(body)]
    if page != OPERATOR_PAGE:
        return [(line, (f"{form} marks operator as defined here, but it is defined on {OPERATOR_PAGE} only: "
                        "write the word plain")) for line, form in bolds]
    if not bolds:
        return [(None, ("operator is defined on this page: bold it once, as **operator**, in the sentence that "
                        "defines it"))]
    problems = [(line, f"{form}: write the definition as **operator** (lower case, singular)")
                for line, form in bolds if form != "**operator**"]
    if len(bolds) > 1:
        where = ", ".join(str(line) for line, _ in bolds)
        problems.append((bolds[1][0], (f"operator is bolded {len(bolds)} times (lines {where}): bold it once, "
                                       "where it is defined")))
    return problems


def room_problems(text):
    """A lab page points the learner at the file they fill in."""
    if re.search(r"\broom\.py\b", text):
        return []
    return [(None, "never names room.py: point the learner at the file they fill in, code/6-agent-safety/room.py")]


HEADING = re.compile(r"^(#{1,6})[ \t]+(.*?)[ \t]*#*[ \t]*$")
EXERCISE = re.compile(r"^\W*Exercise\s+(\d+)(?!\w)", re.I)
LETTERED = re.compile(r"^\W*(?:Exercise\s+)?\d+[a-z]\b", re.I)  # a blank's own heading, such as "### 1a — ..."


def exercise_problems(text):
    """Page 6 has five exercise headings, one per piece in order, and an is-solution peek under each.

    An exercise runs from its heading to the next exercise, or to the next heading at its own level or
    above that is not one of its lettered blanks (so a later section's peek does not count for it).
    """
    lines = masked(text).split("\n")
    headings = [(index, len(h.group(1)), h.group(2)) for index, line in enumerate(lines) if (h := HEADING.match(line))]
    exercises = [(position, int(m.group(1))) for position, (_, _, title) in enumerate(headings)
                 if (m := EXERCISE.match(title))]
    problems = []
    if [number for _, number in exercises] != list(range(1, len(PIECES) + 1)):
        found = ", ".join(f"Exercise {number} (line {headings[position][0] + 1})" for position, number in exercises)
        want = "; ".join(f"## Exercise {n} — {piece}" for n, piece in enumerate(PIECES, 1))
        problems.append((None, (f"exercise headings found: {found or 'none'}; the page needs five, in this "
                                f"order: {want}")))
    for position, number in exercises:
        index, level, title = headings[position]
        if 1 <= number <= len(PIECES) and PIECES[number - 1].lower() not in title.lower():
            problems.append((index + 1, (f"Exercise {number}'s heading does not name its piece as the lab does: "
                                         f"## Exercise {number} — {PIECES[number - 1]}")))
        end = next((later for later, later_level, later_title in headings[position + 1:]
                    if EXERCISE.match(later_title) or (later_level <= level and not LETTERED.match(later_title))),
                   len(lines))
        section = "\n".join(lines[index:end])
        if not any({"dx-peek", "is-solution"} <= classes for _, _, classes in tags(section, "details")):
            problems.append((index + 1, (f"Exercise {number} has no <details class=\"dx-peek is-solution\"> before "
                                         "the next exercise or section: put its solution under it")))
    return problems


def length_problems(text):
    """A lesson page runs at least 150 lines, as Module 5's do (150 to 400)."""
    count = len(text.splitlines())
    if count >= MIN_LINES:
        return []
    return [(None, f"{count} lines: a lesson page runs at least {MIN_LINES} (Module 5's run 150 to 400)")]


# ---------------------------------------------------------------------------------------------------------------
# Each rule, tried on tiny made-up pages: one that breaks it (the rule must say so) and one that keeps it
# (the rule must say nothing).

HERO = ('<div class="dx-hero" data-eyebrow="MODULE 06 / 01 - TEST" data-title="A Made-up Page" '
        'data-meta="READ::1 min"></div>')


def lines_of(problems):
    return [line for line, _ in problems]


SIDEBAR_TEXT = "".join(f"* [{title}]({page})\n" for title, page in SIDEBAR) + "\n"
OLD_SIDEBAR = """\
* [Setting up Secrets](secrets.md)
* [The Autonomous Agent Problem](intro_agent_safety.md)
* [Set Up Your OpenClaw Agent](setup_openclaw.md)
* [Security Principles and Layers](why_nemoclaw.md)
* [Set Up NemoClaw](setup_nemoclaw.md)
* [Working in the Sandbox](using_nemoclaw.md)
* [Evaluating Agent Safety](evaluating_safety.md)
"""


def test_sidebar_rule_passes_the_planned_sidebar():
    assert sidebar_problems(SIDEBAR_TEXT) == []


def test_sidebar_rule_reports_the_old_sidebar_entry_by_entry():
    problems = sidebar_problems(OLD_SIDEBAR)
    assert lines_of(problems) == [2, 3, 4, 5, 6, 7]
    assert "it should be * [Why Agents Need a Room](why_agents_need_a_room.md)" in problems[0][1]


def test_sidebar_rule_reports_a_stray_line_a_wrong_title_a_swap_and_a_missing_entry():
    entries = SIDEBAR_TEXT.splitlines()
    text = "\n".join(["# Module 6", entries[0], entries[1].replace("Need a Room", "Need A Room"), entries[3],
                      entries[2], entries[4], entries[5]])
    problems = sidebar_problems(text)
    assert lines_of(problems) == [1, 3, 4, 5, None]
    assert "not a sidebar entry" in problems[0][1]
    assert "Need A Room" in problems[1][1] and "Need a Room" in problems[1][1]
    assert "entry 7 is missing" in problems[4][1] and "[Wrapping Up](wrapping_up.md)" in problems[4][1]


def test_sidebar_rule_reports_an_entry_too_many():
    problems = sidebar_problems(SIDEBAR_TEXT.rstrip() + "\n* [Extra](extra.md)\n")
    assert lines_of(problems) == [8] and "too many" in problems[0][1]


ON_DISK = {"secrets.md", "intro_agent_safety.md", "img/2_room_dark.svg", "img/credential_flow_dark.svg",
           "_static/robots/supervisor.png", "../5-deep-agents/sandboxing_security.md"}


def on_disk(path):
    return path in ON_DISK


def test_link_rule_passes_links_that_land_and_pages_still_being_written():
    text = """\
Start with [Setting up Secrets](secrets), then read [How OpenShell Works](how_openshell_works.md) (planned).

![The Room](img/2_room_dark.svg)

<img src="_static/robots/supervisor.png" alt="Robot" style="float:right;max-width:300px;margin:25px;" />

Module 5 ended in [Sandboxing and Security](../5-deep-agents/sandboxing_security).
See [the docs](https://docs.nvidia.com/openshell/latest/), [this part](?id=the-room) and [that one](#the-room).

In a bento: <a href="secrets.md">Setting up Secrets</a> and <a href="./wrapping_up.md">Wrapping Up</a>.

```markdown
[an example, not a link](nowhere.md)
```

Inline code is not a link either: `[x](nowhere.md)`. <!-- nor is a comment: [x](nowhere.md) -->
"""
    assert link_problems(text, on_disk) == []


def test_link_rule_reports_links_that_miss_and_links_to_what_is_being_deleted():
    text = """\
Read [How OpenShell Works](how_openshell_work) next.
![Gone](img/2_rooom_dark.svg)
<img src="img/missing.png" alt="x" />
Old: [The Autonomous Agent Problem](intro_agent_safety) and ![Flow](img/credential_flow_dark.svg).
In a bento: <a href="nowhere.md">Nowhere</a>.
"""
    problems = link_problems(text, on_disk)
    assert lines_of(problems) == [1, 2, 3, 4, 4, 5]
    assert "how_openshell_work.md, which does not exist" in problems[0][1]
    assert "img/2_rooom_dark.svg, which does not exist" in problems[1][1]
    assert "img/missing.png, which does not exist" in problems[2][1]
    assert "old image" in problems[3][1] and "credential_flow_dark.svg" in problems[3][1]
    assert "old page" in problems[4][1] and "why_agents_need_a_room.md instead" in problems[4][1]
    assert "nowhere.md, which does not exist" in problems[5][1]


def test_hero_rule_passes_a_page_that_opens_with_its_hero():
    assert hero_problems(HERO + "\n\nSome words.\n") == []


def test_hero_rule_passes_a_second_hero_shown_only_as_code():
    assert hero_problems(HERO + "\n\nThe hero looks like this:\n\n```html\n" + HERO + "\n```\n") == []


def test_hero_rule_reports_a_page_without_a_hero():
    problems = hero_problems("# A Heading\n\nSome words.\n")
    assert lines_of(problems) == [1] and "no dx-hero" in problems[0][1]


def test_hero_rule_reports_a_hero_below_the_first_line_and_a_second_hero():
    problems = hero_problems("# A Heading\n\n" + HERO + "\n\nWords.\n\n" + HERO + "\n")
    assert lines_of(problems) == [3, 7]
    assert "first line" in problems[0][1] and "second dx-hero" in problems[1][1]


def test_hero_rule_reports_a_hero_without_a_title():
    problems = hero_problems(HERO.replace(' data-title="A Made-up Page"', "") + "\n")
    assert lines_of(problems) == [1] and "data-title" in problems[0][1]


QUIZ = """\
<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">Which control still holds when the model is fooled?</p>
  <button class="dx-quiz-opt" data-right data-fb="Right. It sits outside the agent.">The room</button>
</div>"""


def test_quiz_rule_passes_a_page_with_a_quiz_island():
    assert quiz_problems(HERO + "\n\n" + QUIZ + "\n") == []


def test_quiz_rule_reports_a_page_with_no_quiz_island():
    loose = HERO + '\n\n<p class="dx-quiz-q">A question</p>\n<button class="dx-quiz-opt">An answer</button>\n'
    as_code = HERO + "\n\n```html\n" + QUIZ + "\n```\n"
    for text in (HERO + "\n", loose, as_code):
        problems = quiz_problems(text)
        assert lines_of(problems) == [None] and "dx-quiz" in problems[0][1]


def test_diagram_rule_passes_a_page_with_an_svg_from_img():
    assert diagram_problems(HERO + "\n\n![The Three Layers](img/2_three_layers_dark.svg)\n") == []
    assert diagram_problems(HERO + '\n\n<img src="./img/2_room_dark.svg" alt="The Room" />\n') == []


def test_diagram_rule_reports_a_page_with_no_svg_from_img():
    text = HERO + "\n\n" + "\n".join([
        "![A Screenshot](img/lab_stage.png)",           # a picture, not a diagram
        "[A link to a diagram](img/2_room_dark.svg)",  # a link, not an embedded image
        "![Elsewhere](https://example.com/room.svg)",  # not from the module's img/
        "![A Mascot](_static/robots/supervisor.svg)",
        "```markdown", "![Shown as code](img/2_room_dark.svg)", "```",
    ]) + "\n"
    problems = diagram_problems(text)
    assert lines_of(problems) == [None] and "img/" in problems[0][1]


def test_details_rule_passes_peeks_defs_and_a_details_shown_as_code():
    text = "\n".join([
        '<details class="dx-peek">', "<summary>1. A Step</summary>", "", "Words.", "", "</details>", "",
        '<details class="dx-peek is-solution">', "<summary>Need some help?</summary>", "", "Words.", "", "</details>",
        "", '<div class="dx-defs">', '<details class="dx-def is-wide">', "<summary>Term</summary>", "", "Words.", "",
        "</details>", "</div>", "", "```html", "<details>", "```", "", "Never write a bare `<details>`.", "",
    ])
    assert details_problems(text) == []


def test_details_rule_reports_each_details_that_is_not_a_peek_or_a_def():
    text = "\n".join([
        "Words.", "", "<details>", "<summary>Bare</summary>", "", "Words.", "", "</details>", "",
        "<details open>", "<summary>Open</summary>", "</details>", "",
        '<details class="dx-choose">', "<summary>Another widget</summary>", "</details>",
    ])
    problems = details_problems(text)
    assert lines_of(problems) == [3, 10, 14] and "dx-peek" in problems[0][1]


def test_mermaid_rule_passes_other_fences_and_the_word_itself():
    text = "We draw by hand, not with mermaid.\n\n```python\nprint('mermaid')\n```\n\n```text\nmermaid\n```\n"
    assert mermaid_problems(text) == []


def test_mermaid_rule_reports_each_mermaid_fence():
    text = "Words.\n\n```mermaid\ngraph LR\n```\n\n~~~ Mermaid\nA-->B\n~~~\n"
    problems = mermaid_problems(text)
    assert lines_of(problems) == [3, 7] and "SVG" in problems[0][1]


def test_framing_rule_passes_what_the_pages_must_say():
    text = "\n".join([
        "NemoClaw is NVIDIA's packaged reference stack built on OpenShell; you won't install NemoClaw here.",
        "Nothing in OpenShell reads or classifies content: model access is the operator's choice of backend.",
        "The agent calls its model at the model's own address; the inference settings live in the provider.",
        "NeMo Gym scores task completion. Docker's NAT is not a sandbox.",
        "A privacy policy and a router are different things; GitHub hosts OpenShell.",
    ])
    assert framing_problems(text) == []


def test_framing_rule_reports_each_old_phrase_in_any_case():
    text = "\n".join([
        "Run `nemoclaw onboard` first.",
        "bash code/6-agent-safety/scripts/install-nemoclaw.sh",
        "Set up your OpenClaw agent.",
        "The Privacy Router classifies each prompt.",
        "The gateway inspects your prompts.",
        "Call https://inference.local/v1 for the model.",
        "openshell inference set --provider nvidia",
        "See inference-api.example.com.",
        "Models come from the Inference Hub.",
        "Clone it from GitLab.",
        "Score it with NeMo Evaluator.",
        "Try the AI-Q blueprint.",
        "Or the NeMo Agent Toolkit.",
    ])
    problems = framing_problems(text)
    assert lines_of(problems) == list(range(1, 14))
    assert "'OpenClaw'" in problems[2][1] and "'GitLab'" in problems[9][1]


def test_operator_rule_passes_one_definition_on_page_two_and_plain_use_elsewhere():
    page_two = "The **operator** is the person outside who decides what the guard allows. The operator sets it."
    assert operator_problems(page_two, OPERATOR_PAGE) == []
    elsewhere = "The operator approves it. Written as code, `**operator**` is not bold. **Operators decide.**"
    assert operator_problems(elsewhere, "how_openshell_works.md") == []


def test_operator_rule_reports_operator_defined_off_page_two():
    text = "Words.\n\nThe **Operator** decides. So does the <b>operator</b>, and so do __operators__.\n"
    problems = operator_problems(text, "policies_keys_approvals.md")
    assert lines_of(problems) == [3, 3, 3]
    assert "**Operator**" in problems[0][1] and f"defined on {OPERATOR_PAGE} only" in problems[0][1]
    assert lines_of(operator_problems("The **operator** decides.\n", "README.md")) == [1]


def test_operator_rule_reports_page_two_without_its_definition_or_with_two():
    problems = operator_problems("The operator decides.\n", OPERATOR_PAGE)
    assert lines_of(problems) == [None] and "**operator**" in problems[0][1]
    twice = operator_problems("The **operator** decides.\n\nAgain, the **operator**.\n", OPERATOR_PAGE)
    assert lines_of(twice) == [3] and "bolded 2 times (lines 1, 3)" in twice[0][1]
    capital = operator_problems("The **Operator** decides.\n", OPERATOR_PAGE)
    assert lines_of(capital) == [1] and "lower case" in capital[0][1]


def test_room_rule_passes_a_lab_page_that_names_the_learners_file():
    button = ("<button onclick=\"openOrCreateFileInJupyterLab('code/6-agent-safety/room.py');\">"
              "<i class=\"fa-brands fa-python\"></i> code/6-agent-safety/room.py</button>")
    assert room_problems(HERO + "\n\n" + button + "\n") == []


def test_room_rule_reports_a_lab_page_that_never_names_it():
    for text in ("Open the lab and press Add.", "Compare with room.answers.py, or with myroom.py."):
        problems = room_problems(text)
        assert lines_of(problems) == [None] and "code/6-agent-safety/room.py" in problems[0][1]


def exercise(number, piece, solution=True, level="##", blank_heading="### {blank} — The first blank"):
    """One made-up exercise in the style guide's form: heading, why, blank, hint, solution, Test it."""
    blank = f"{number}a"
    solved = ['<details class="dx-peek is-solution">', "<summary>🆘 Need some help?</summary>", "", "```python",
              "...", "```", "", "</details>", ""]
    return "\n".join([
        f"{level} Exercise {number} — {piece}", "", "Why this piece matters.", "",
        blank_heading.format(blank=blank), "",
        (f"<button onclick=\"goToLineAndSelect('code/6-agent-safety/room.py', '# TODO: Exercise {blank}');\">"
         f"<i class=\"fas fa-code\"></i> # TODO: Exercise {blank}</button>"), "",
        '<details class="dx-peek">', "<summary>💡 Hint 1</summary>", "", "Reread the page.", "", "</details>", "",
        *(solved if solution else []),
        "### Test it", "", "Press Add, then Test it.", "",
        "<!-- fold:break -->", "",
    ])


def exercise_page(*exercises):
    """A made-up page 6 that ends in a troubleshooting peek styled as a solution (it belongs to no exercise)."""
    return "\n".join([HERO, "", "## Overview", "", "Five pieces.", "", *exercises, "## Troubleshooting", "",
                      '<details class="dx-peek is-solution">', "<summary>Still stuck?</summary>", "",
                      "| Problem | Fix |", "|---|---|", "| It hangs | Wait |", "", "</details>", ""])


def heading_line(text, heading):
    return text.split("\n").index(heading) + 1


def test_exercise_rule_passes_five_exercises_each_with_a_solution():
    assert exercise_problems(exercise_page(*(exercise(n, p) for n, p in enumerate(PIECES, 1)))) == []
    worded = exercise_page(*(exercise(n, p, blank_heading="### Exercise {blank} — The first blank")
                             for n, p in enumerate(PIECES, 1)))
    assert exercise_problems(worded) == []
    under_one_heading = exercise_page(*(exercise(n, p, level="###") for n, p in enumerate(PIECES, 1)))
    assert exercise_problems(under_one_heading) == []


def test_exercise_rule_reports_an_exercise_without_a_solution():
    text = exercise_page(*(exercise(n, p, solution=n != 3) for n, p in enumerate(PIECES, 1)))
    problems = exercise_problems(text)
    assert lines_of(problems) == [heading_line(text, "## Exercise 3 — Tool rules")]
    assert "Exercise 3 has no" in problems[0][1] and "is-solution" in problems[0][1]


def test_exercise_rule_reports_the_last_exercise_without_a_solution_though_a_later_section_has_one():
    text = exercise_page(*(exercise(n, p, solution=n != 5) for n, p in enumerate(PIECES, 1)))
    assert lines_of(exercise_problems(text)) == [heading_line(text, "## Exercise 5 — You at the door")]


def test_exercise_rule_reports_a_solution_shown_only_as_code():
    shown = exercise(1, "Sandbox", solution=False).replace(
        "### Test it", "```markdown\n<details class=\"dx-peek is-solution\">\n```\n\n### Test it")
    text = exercise_page(shown, *(exercise(n, p) for n, p in enumerate(PIECES[1:], 2)))
    assert lines_of(exercise_problems(text)) == [heading_line(text, "## Exercise 1 — Sandbox")]


def test_exercise_rule_reports_four_exercises():
    problems = exercise_problems(exercise_page(*(exercise(n, p) for n, p in enumerate(PIECES[:4], 1))))
    assert lines_of(problems) == [None]
    assert "Exercise 1" in problems[0][1] and "needs five" in problems[0][1] and "You at the door" in problems[0][1]


def test_exercise_rule_reports_a_heading_that_does_not_name_its_piece():
    names = ["Sandbox", "Inference Policy", *PIECES[2:]]  # the demo's old name for Model access
    text = exercise_page(*(exercise(n, p) for n, p in enumerate(names, 1)))
    problems = exercise_problems(text)
    assert lines_of(problems) == [heading_line(text, "## Exercise 2 — Inference Policy")]
    assert "## Exercise 2 — Model access" in problems[0][1]


def test_length_rule_passes_a_page_of_150_lines():
    assert length_problems("line\n" * 150) == []


def test_length_rule_reports_a_page_of_149_lines():
    problems = length_problems("line\n" * 149)
    assert lines_of(problems) == [None] and "149 lines" in problems[0][1]


# ---------------------------------------------------------------------------------------------------------------
# The rules, run on the real pages. Each test's id is the page's file name, so -k why_agents picks out page 2.

def stem(page):
    return Path(page).stem


def page_text(page):
    path = LESSONS / page
    if not path.is_file():
        pytest.fail(f"{WHERE}/{page} has not been written yet", pytrace=False)
    return path.read_text(encoding="utf-8").replace("\r\n", "\n")


def holds(page, problems):
    if problems:
        pytest.fail("\n".join(f"{WHERE}/{page}:{line}: {what}" if line else f"{WHERE}/{page}: {what}"
                              for line, what in problems), pytrace=False)


def test_sidebar_lists_the_seven_pages_in_order():
    holds("_sidebar.md", sidebar_problems(page_text("_sidebar.md")))


@pytest.mark.parametrize("page", PAGES, ids=stem)
def test_page_links_and_images_resolve(page):
    holds(page, link_problems(page_text(page), lambda path: (LESSONS / path).exists()))


@pytest.mark.parametrize("page", PAGES, ids=stem)
def test_page_has_one_hero_on_its_first_line(page):
    holds(page, hero_problems(page_text(page)))


@pytest.mark.parametrize("page", CONCEPT_PAGES, ids=stem)
def test_concept_page_has_a_quiz(page):
    holds(page, quiz_problems(page_text(page)))


@pytest.mark.parametrize("page", CONCEPT_PAGES, ids=stem)
def test_concept_page_has_a_diagram(page):
    holds(page, diagram_problems(page_text(page)))


@pytest.mark.parametrize("page", PAGES, ids=stem)
def test_page_has_no_bare_details(page):
    holds(page, details_problems(page_text(page)))


@pytest.mark.parametrize("page", PAGES, ids=stem)
def test_page_has_no_mermaid(page):
    holds(page, mermaid_problems(page_text(page)))


@pytest.mark.parametrize("page", PAGES, ids=stem)
def test_page_keeps_the_old_framing_out(page):
    holds(page, framing_problems(page_text(page)))


@pytest.mark.parametrize("page", PAGES, ids=stem)
def test_operator_is_defined_on_page_two_only(page):
    holds(page, operator_problems(page_text(page), page))


@pytest.mark.parametrize("page", LAB_PAGES, ids=stem)
def test_lab_page_names_room_py(page):
    holds(page, room_problems(page_text(page)))


@pytest.mark.parametrize("page", [EXERCISE_PAGE], ids=stem)
def test_each_exercise_has_a_solution(page):
    holds(page, exercise_problems(page_text(page)))


@pytest.mark.parametrize("page", LONG_PAGES, ids=stem)
def test_page_is_long_enough(page):
    holds(page, length_problems(page_text(page)))
