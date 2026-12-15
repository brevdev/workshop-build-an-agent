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

import ast
import functools
import json
import posixpath
import re
import subprocess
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
    (r"openclaw", "OpenClaw is not part of this module: the lab brings its own agent, a deep agent like Module 5's"),
    (r"privacy\s+router", ("OpenShell 0.1.12 has no Privacy Router: model access is the operator's choice of "
                           "backend, with the key put in at the door, and nothing in OpenShell routes a prompt by what "
                           "it says or labels data as sensitive")),
    (r"inspects\s+your\s+prompt", ("in the room this lab builds, no rule reads what the agent sends, and nothing in "
                                   "OpenShell routes a prompt by what it says")),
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

# A fence opens with three or more backticks or tildes. After backticks, the rest of the line holds no
# backtick: "```mermaid``` is banned" is inline code, not a fence (CommonMark).
FENCE = re.compile(r"^[ \t]*(`{3,}(?=[^`]*$)|~{3,})")
TAG = re.compile(r"""<([a-zA-Z][\w-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>""")  # a > inside a quoted value is not the end
CLOSE_TAG = re.compile(r"</([a-zA-Z][\w-]*)\s*>")
CLASS = re.compile(r"""\bclass\s*=\s*(["'])(.*?)\1""", re.S)
ATTRIBUTE = re.compile(r"""([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>=`]+)))?""")


def masked(text, comments=True):
    """The page with its code (fenced and inline) and its HTML comments blanked out, line for line.

    What is left is what the browser takes for markup and prose: a <details> or a link shown as an
    example in a code block is not a real one. Line numbers still match the file. With comments=False
    the comments stay, for the rules that read them (the fold breaks).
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
    body = "\n".join(lines)
    if comments:
        body = re.sub(r"<!--.*?-->", lambda m: re.sub(r"[^\n]", " ", m.group(0)), body, flags=re.S)
    return re.sub(r"`[^`\n]+`", lambda m: " " * len(m.group(0)), body)


def line_of(text, offset):
    return text.count("\n", 0, offset) + 1


def tags(body, name=None):
    """Each opening tag (of one kind, if named): its line, the match, and its set of classes."""
    for tag in TAG.finditer(body):
        if name is None or tag.group(1).lower() == name:
            classes = CLASS.search(tag.group(2))
            yield line_of(body, tag.start()), tag, set(classes.group(2).split()) if classes else set()


def attributes(tag):
    """A tag's attributes, as {name: value}; one written without a value, such as data-right, has the value ''."""
    found = {}
    for m in ATTRIBUTE.finditer(tag.group(2)):
        found.setdefault(m.group(1).lower(), next((value for value in m.group(2, 3, 4) if value is not None), ""))
    return found


def element_end(body, tag):
    """Where the element that `tag` opens ends: just after its matching closing tag, or at the page's end."""
    same = re.compile(rf"""<(/?){re.escape(tag.group(1))}\b(?:[^>"']|"[^"]*"|'[^']*')*>""", re.I)
    depth = 1
    for m in same.finditer(body, tag.end()):
        if not m.group(0).endswith("/>"):
            depth += -1 if m.group(1) else 1
        if depth == 0:
            return m.end()
    return len(body)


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


MERMAID = re.compile(r"^[ \t]*(?:`{3,}[ \t]*mermaid\b[^`\n]*$|~{3,}[ \t]*mermaid\b)", re.I | re.M)  # as FENCE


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

    The exercises are the headings that start "Exercise N" at the level of the first Exercise 1, so a
    deeper "### Exercise 1, Checked by Hand" is a step inside Exercise 1, not an exercise of its own. An
    exercise runs from its heading to the next heading at its own level or above that is not one of its
    lettered blanks (so a later section's peek does not count for it).
    """
    lines = masked(text).split("\n")
    headings = [(index, len(h.group(1)), h.group(2)) for index, line in enumerate(lines) if (h := HEADING.match(line))]
    numbered = [(position, int(m.group(1))) for position, (_, _, title) in enumerate(headings)
                if (m := EXERCISE.match(title))]
    first = next((position for position, number in numbered if number == 1), numbered[0][0] if numbered else None)
    exercises = [(position, number) for position, number in numbered if headings[position][1] == headings[first][1]]
    problems = []
    if [number for _, number in exercises] != list(range(1, len(PIECES) + 1)):
        found = ", ".join(f"Exercise {number} (line {headings[position][0] + 1})" for position, number in exercises)
        counted = f" (counting the headings at the level of the first, {'#' * headings[first][1]})" if exercises else ""
        want = "; ".join(f"## Exercise {n} — {piece}" for n, piece in enumerate(PIECES, 1))
        problems.append((None, (f"exercise headings found: {found or 'none'}{counted}; the page needs five, in "
                                f"this order: {want}")))
    for position, number in exercises:
        index, level, title = headings[position]
        if 1 <= number <= len(PIECES) and PIECES[number - 1].lower() not in title.lower():
            problems.append((index + 1, (f"Exercise {number}'s heading does not name its piece as the lab does: "
                                         f"## Exercise {number} — {PIECES[number - 1]}")))
        end = next((later for later, later_level, later_title in headings[position + 1:]
                    if later_level <= level and not LETTERED.match(later_title)), len(lines))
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


def quiz_island_problems(text):
    """Each dx-quiz island asks one question, marks one option right, and gives every option its feedback.

    The theme draws one feedback line per island (style guide 0 #8, 2.8), so a second question shares it.
    """
    body = masked(text)
    found = list(tags(body))
    problems = []
    for line, island, classes in found:
        if "dx-quiz" not in classes:
            continue
        end = element_end(body, island)
        inside = [(at, tag, kinds) for at, tag, kinds in found if island.end() <= tag.start() < end]
        questions = sum("dx-quiz-q" in kinds for _, _, kinds in inside)
        options = [(at, attributes(tag)) for at, tag, kinds in inside if "dx-quiz-opt" in kinds]
        right = sum("data-right" in attrs for _, attrs in options)
        if questions != 1:
            problems.append((line, (f"this dx-quiz island asks {questions} questions (dx-quiz-q): an island asks "
                                    "one, so give each question an island of its own")))
        if right != 1:
            problems.append((line, (f"{right} options in this dx-quiz island are marked data-right: mark exactly "
                                    "one")))
        problems += [(at, ("this dx-quiz-opt has no data-fb: every option says why it is right or wrong, "
                           'data-fb="..."')) for at, attrs in options if not attrs.get("data-fb", "").strip()]
    return sorted(problems, key=lambda problem: problem[0])


CALL = re.compile(r"""([A-Za-z_$][\w$]*)\s*\(((?:'[^']*'|"[^"]*"|[^'"()])*)\)""")
OPENS_NOTHING = {
    "openOrCreateFileInJupyterLab": "so the button makes a new, empty file there",
    "goToLineAndSelect": "so the button makes a new, empty file there and selects nothing",
    "openExistingFileInJupyterLab": "and no step writes it (git does not ignore it), so the button opens nothing",
}
ROOM_DIR = "code/6-agent-safety/room/"  # where the lab writes the files it makes from the learner's room.py


def launch_section(title):
    """The catalog launch() looks in when given none (jupyter-link.js)."""
    return "Workshop Utilities" if title == "Secrets Manager" else "NVIDIA DevX Learning Path"


def button_problems(text, source, tiles, generated=lambda path: False, room_files=None):
    """Every JupyterLab button opens what it names (style guide 2.15).

    `source(path)` gives a repository file's text (a notebook's cells joined), or None if it is not there;
    `tiles` is the set of (title, catalog) in jp_app_launcher.yaml; `generated(path)` says whether git ignores
    the path, as it does the files a step writes (True or False, or None when git cannot say); `room_files`
    names the files the lab writes in room/. Checked: every code/ path in an onclick; a path in room/ must be a
    file the lab writes, opened with openExistingFileInJupyterLab (it is there only once its step has run); each
    goToLineAndSelect string must be on exactly one line of its file, since the button selects the first line
    that holds it; and each launch() must find its tile.
    """
    problems = []
    for line, tag, _ in tags(masked(text)):
        for call in CALL.finditer(attributes(tag).get("onclick", "")):
            name, args = call.group(1), re.findall(r"'([^']*)'", call.group(2))
            if name == "launch":
                title = args[0] if args else "Secrets Manager"
                section = args[1] if len(args) > 1 else launch_section(title)
                if (title, section) in tiles:
                    continue
                homes = sorted(catalog for tile, catalog in tiles if tile == title)
                if not homes:
                    problems.append((line, (f"{call.group(0)}: jp_app_launcher.yaml has no tile titled '{title}', "
                                            "so the button opens nothing")))
                else:
                    fix = (f"launch('{title}')" if homes[0] == launch_section(title)
                           else f"launch('{title}', '{homes[0]}')")
                    problems.append((line, (f"{call.group(0)} looks for '{title}' in '{section}', but the tile is in "
                                            f"'{homes[0]}': write {fix}")))
                continue
            for path in (arg for arg in args if arg.startswith("code/")):
                if room_files is not None and path.startswith(ROOM_DIR):
                    written = path[len(ROOM_DIR):]
                    if written not in room_files:
                        problems.append((line, (f"{call.group(0)}: the lab writes no {written} in room/; it writes "
                                                f"{', '.join(sorted(room_files))}")))
                    elif name != "openExistingFileInJupyterLab":
                        problems.append((line, (f"{call.group(0)}: the lab writes {written} only when its step runs, "
                                                "so open it with openExistingFileInJupyterLab, which says so rather "
                                                "than making an empty file")))
                    continue
                if source(path) is not None:
                    continue
                ignored = generated(path) if name == "openExistingFileInJupyterLab" else False
                if ignored is None:
                    problems.append((line, (f"{call.group(0)}: {path} is not in the repository, and git could not say "
                                            "whether a step writes it (is git installed, and is this a clone?)")))
                elif not ignored:
                    problems.append((line, (f"{call.group(0)}: {path} is not in the repository, "
                                            f"{OPENS_NOTHING.get(name, 'so the button opens nothing')}")))
            if name == "goToLineAndSelect" and len(args) > 1 and args[0].startswith("code/"):
                path, wanted, file_text = args[0], args[1], source(args[0])
                if file_text is None or (room_files is not None and path.startswith(ROOM_DIR)):
                    continue
                rows = file_text.split("\n")
                hits = [number for number, row in enumerate(rows, 1) if wanted in row]
                if not wanted.strip():
                    problems.append((line, (f"{call.group(0)}: an empty search string selects the file's first "
                                            "line; search for the line itself, such as '# TODO: Exercise 1a'")))
                elif not hits:
                    problems.append((line, (f"{call.group(0)}: no line of {path} contains '{wanted}', so the button "
                                            "selects nothing")))
                elif len(hits) > 1 and not path.endswith(".ipynb"):  # a notebook is searched cell by cell
                    where = ", ".join(str(number) for number in hits[:6]) + (", …" if len(hits) > 6 else "")
                    problems.append((line, (f"{call.group(0)}: '{wanted}' is on {len(hits)} lines of {path} "
                                            f"({where}), and the button selects the first, line {hits[0]}: "
                                            f"{rows[hits[0] - 1].strip()!r}; search for text only the line you "
                                            "mean holds")))
    return problems


FOLD = re.compile(r"<!--\s*fold:break\s*-->", re.I)  # what the unfold plugin cuts the page at
CONTAINERS = {"div", "details", "table", "ul", "ol", "dl", "blockquote", "aside", "section", "figure"}


def open_elements(body, before):
    """The elements (widgets, lists, tables) still open where line `before` starts, outermost first."""
    events = sorted([(m.start(), m, True) for m in TAG.finditer(body)] +
                    [(m.start(), m, False) for m in CLOSE_TAG.finditer(body)], key=lambda event: event[0])
    stack = []
    for offset, m, opening in events:
        if line_of(body, offset) >= before:
            break
        name = m.group(1).lower()
        if name not in CONTAINERS:
            continue
        if not opening:
            depth = next((depth for depth in range(len(stack) - 1, -1, -1) if stack[depth][0] == name), None)
            if depth is not None:
                del stack[depth:]
        elif not m.group(0).endswith("/>"):
            stack.append((name, line_of(body, offset), m.group(0)))
    return stack


def fold_problems(text):
    """Each fold break stands alone at the top level of the page (style guide 0 #1, 1.5).

    That is: on a line of its own, at the line's start, with a blank line above and below, and outside every
    widget, list and table. The unfold plugin cuts the page's HTML at each break, so a break inside an element
    cuts that element in two.
    """
    rows, shown, body = text.split("\n"), masked(text, comments=False), masked(text)
    shown_rows = shown.split("\n")
    problems = []
    for m in FOLD.finditer(shown):
        first, last = line_of(shown, m.start()), line_of(shown, m.end())
        line = "\n".join(shown_rows[first - 1:last])
        layout = []
        if line.strip() != m.group(0):
            layout.append("it shares its line with other text")
        elif line[:1] in (" ", "\t"):
            layout.append("it is indented, which puts it inside the list or block above")
        if first < 2 or rows[first - 2].strip():
            layout.append("no blank line above")
        if last >= len(rows) or rows[last].strip():
            layout.append("no blank line below")
        if layout:
            problems.append((first, (f"a fold break stands alone, on its own line with a blank line above and below "
                                     f"({'; '.join(layout)}): the page is cut there, and a cut in a paragraph, list "
                                     "or table breaks it")))
        enclosing = open_elements(body, first)
        if enclosing:
            name, opened, tag = enclosing[0]
            problems.append((first, (f"a fold break inside {tag[:80]} (line {opened}) cuts that {name} in two: move "
                                     "the break below its closing tag")))
    return problems


# Ruling R1. In the room this lab builds no rule reads content, and nothing in OpenShell routes a prompt by what it
# says or labels data as sensitive. But OpenShell's optional network middleware can inspect or redact traffic the
# rules allow, so "nothing in OpenShell reads content" is not true of OpenShell as a whole.
SEEING = r"(?:reads|inspects|classifies|examines|scans|sees|judges|parses|looks\s+(?:at|into))"
UNIVERSAL = re.compile(rf"\b(?:nothing\s+in|no\s+part\s+of)\s+OpenShell\s+(?:ever\s+)?{SEEING}\b"
                       rf"|\bOpenShell\s+never\s+{SEEING}\b", re.I)
ALLOWED_PURPOSE = re.compile(r"(?:\s+[\w'’-]+){0,4}?\s+(?:to\s+(?:decide|choose|pick|select|route)|as\s+sensitive)\b",
                             re.I)  # R1's own: "reads a prompt to decide where it goes", "labels data as sensitive"


def content_claim_problems(text):
    """No page says of all of OpenShell that it reads no content (ruling R1).

    Reported: "nothing in OpenShell reads …" and "OpenShell never inspects …", with reads, inspects, classifies,
    sees and the like. Passed: the room scoped ("in the room you build, no rule reads …"), and R1's two universals
    about purpose: nothing in OpenShell reads a prompt to decide where it goes, or labels data as sensitive.
    """
    body = masked(text)
    problems = []
    for m in UNIVERSAL.finditer(body):
        if ALLOWED_PURPOSE.match(body, m.end()):
            continue
        claim = re.sub(r"\s+", " ", m.group(0))
        problems.append((line_of(body, m.start()), (
            f"'{claim} …' says it of all of OpenShell, whose optional network middleware can inspect or redact the "
            "traffic its rules allow (this lab uses none): say it of the room you build, such as 'in the room you "
            "build, no rule reads what the agent writes' (ruling R1)")))
    return problems


KEY = re.compile(r"(?<![A-Za-z0-9_-])(nvapi-|tvly-|lsv2_)([A-Za-z0-9_-]{20,})")  # NVIDIA, Tavily and LangSmith keys


def random_looking(run):
    """12 or more characters mixing letters and digits, or upper and lower case, as a real key's random part does."""
    digits, lower, upper = (bool(re.search(kind, run)) for kind in (r"\d", "[a-z]", "[A-Z]"))
    return len(run) >= 12 and (digits and (lower or upper) or lower and upper)


def key_problems(text):
    """No page holds anything shaped like a real key, in prose or in code.

    Shaped like a key: the key's prefix, then 20 or more key characters that include an unbroken run of 12 or
    more that mixes letters and digits, or upper and lower case, as a real key's random part does. Stand-ins
    pass: nvapi-…, nvapi-xxxx, a decoy spelled in words (nvapi-DECOY-not-a-real-key-0000), and
    openshell:resolve:env:NVIDIA_API_KEY.
    """
    problems = []
    for m in KEY.finditer(text):
        runs = re.split(r"[-_]", m.group(2))
        if any(random_looking(run) for run in runs):
            problems.append((line_of(text, m.start()), (
                f"{m.group(1)}{m.group(2)[:4]}… is shaped like a real key, and a page never holds one: write a "
                f"stand-in, such as {m.group(1)}… or openshell:resolve:env:NVIDIA_API_KEY")))
    return problems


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


QUIZ_TWO_OPTIONS = """\
<div class='dx-island dx-quiz dx-reveal'>
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">Where does the guard sit?</p>
  <button class="dx-quiz-opt" data-fb="No. Inside -> the agent can be talked out of it.">Inside the agent</button>
  <button class="dx-quiz-opt" data-right data-fb="Right. Outside, where no prompt reaches.">Outside the agent</button>
</div>"""


def test_quiz_island_rule_passes_islands_that_each_ask_one_question():
    assert quiz_island_problems(HERO + "\n\n" + QUIZ + "\n\nWords.\n\n" + QUIZ_TWO_OPTIONS + "\n") == []
    assert quiz_island_problems(HERO + "\n\nA page with no quiz.\n") == []


def test_quiz_island_rule_reports_two_questions_a_wrong_count_of_right_answers_and_missing_feedback():
    islands = [
        QUIZ.replace("</button>", '</button>\n  <p class="dx-quiz-q">And a second question?</p>'),
        QUIZ.replace(" data-right", ""),
        QUIZ.replace("</div>", '  <button class="dx-quiz-opt" data-right data-fb="Also.">The door</button>\n</div>'),
        QUIZ.replace("</div>", '  <button class="dx-quiz-opt">The prompt</button>\n</div>'),
        QUIZ.replace("</div>", '  <button class="dx-quiz-opt" data-fb="">The prompt</button>\n</div>'),
    ]
    text = "\n\n".join([HERO, *islands]) + "\n"
    rows = text.split("\n")
    starts = [number for number, row in enumerate(rows, 1) if "dx-quiz dx-reveal" in row]
    unexplained = [number for number, row in enumerate(rows, 1) if ">The prompt</button>" in row]
    problems = quiz_island_problems(text)
    assert lines_of(problems) == [*starts[:3], *unexplained]
    assert "2 questions" in problems[0][1]
    assert "0 options" in problems[1][1] and "2 options" in problems[2][1] and "data-right" in problems[2][1]
    assert "data-fb" in problems[3][1] and "data-fb" in problems[4][1]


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


def test_details_rule_reports_a_bare_details_below_a_line_that_opens_with_inline_code():
    # Three backticks with more backticks after them on the line are inline code, not a fence (CommonMark), so
    # the rest of the page is still read as markup.
    text = "```mermaid``` fences are not drawn here.\n\n<details>\n<summary>Bare</summary>\n</details>\n"
    assert lines_of(details_problems(text)) == [3]


def test_mermaid_rule_passes_other_fences_and_the_word_itself():
    text = "We draw by hand, not with mermaid.\n\n```python\nprint('mermaid')\n```\n\n```text\nmermaid\n```\n"
    assert mermaid_problems(text) == []


def test_mermaid_rule_reports_each_mermaid_fence():
    text = "Words.\n\n```mermaid\ngraph LR\n```\n\n~~~ Mermaid\nA-->B\n~~~\n"
    problems = mermaid_problems(text)
    assert lines_of(problems) == [3, 7] and "SVG" in problems[0][1]


def test_mermaid_rule_passes_inline_code_at_the_start_of_a_line():
    assert mermaid_problems("```mermaid``` fences are not drawn here: draw an SVG.\n") == []


def test_framing_rule_passes_what_the_pages_must_say():
    text = "\n".join([
        "NemoClaw is NVIDIA's packaged reference stack built on OpenShell; you won't install NemoClaw here.",
        "In the room you build, no rule reads what the agent writes; model access is the operator's choice.",
        "Nothing in OpenShell reads a prompt to decide where it goes, or labels data as sensitive.",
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
    assert "its own agent, a deep agent like Module 5's" in problems[2][1]  # not Module 5's agent itself
    # Ruling R1: the messages scope what reads content, and none says it of all of OpenShell.
    assert "routes a prompt by what it says" in problems[3][1] and "the room this lab builds" in problems[4][1]
    assert all(content_claim_problems(what) == [] for _, what in problems)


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


SOLUTION = "\n".join(['<details class="dx-peek is-solution">', "<summary>🆘 Need some help?</summary>", "",
                      "```python", "...", "```", "", "</details>", ""])


def exercise(number, piece, solution=True, level="##", blank_heading="### {blank} — The first blank"):
    """One made-up exercise in the style guide's form: heading, why, blank, hint, solution, Test it."""
    blank = f"{number}a"
    return "\n".join([
        f"{level} Exercise {number} — {piece}", "", "Why this piece matters.", "",
        blank_heading.format(blank=blank), "",
        (f"<button onclick=\"goToLineAndSelect('code/6-agent-safety/room.py', '# TODO: Exercise {blank}');\">"
         f"<i class=\"fas fa-code\"></i> # TODO: Exercise {blank}</button>"), "",
        '<details class="dx-peek">', "<summary>💡 Hint 1</summary>", "", "Reread the page.", "", "</details>", "",
        *([SOLUTION] if solution else []),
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


def test_exercise_rule_passes_a_deeper_heading_that_starts_with_exercise():
    def checked_by_hand(number, piece):  # a step under the exercise, with the solution below it
        step = f"### Exercise {number}, Checked by Hand\n\nRun the same check by hand.\n\n{SOLUTION}\n### Test it"
        return exercise(number, piece, solution=False).replace("### Test it", step)
    assert exercise_problems(exercise_page(*(checked_by_hand(n, p) for n, p in enumerate(PIECES, 1)))) == []


def test_exercise_rule_reports_an_exercise_heading_deeper_than_exercise_1():
    text = exercise_page(*(exercise(n, p, level="###" if n == 3 else "##") for n, p in enumerate(PIECES, 1)))
    problems = exercise_problems(text)
    assert lines_of(problems) == [None]
    assert "Exercise 2 (line" in problems[0][1] and "Exercise 3 (line" not in problems[0][1]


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


ROOM = ("# Exercise 1: The sandbox\ndef sandbox():\n    # TODO: Exercise 1a\n    ...\n    # TODO: Exercise 1b\n"
        "    ...\n")
REPO_FILES = {"code/6-agent-safety/room.py": ROOM, "code/secrets_management/secrets_management_6.ipynb": "{}"}
TILES = {("OpenShell Lab", "NVIDIA DevX Learning Path"), ("Secrets Manager", "Workshop Utilities"),
         ("Claude Code", "Workshop Utilities")}
LAB_FILES = {"1-sandbox-policy.yaml", "commands.log"}  # made up: the files the lab writes in room/


def ignored_by_git(path):  # a stand-in for git: a step of the workshop writes the made-up out/ folder
    return path.startswith("code/6-agent-safety/out/")


def button(call, label="x"):
    return f'<button onclick="{call};">{label}</button>'


def test_button_rule_passes_buttons_that_open_what_they_name():
    text = "\n".join([
        button("openOrCreateFileInJupyterLab('code/6-agent-safety/room.py')",
               '<i class="fa-brands fa-python"></i> code/6-agent-safety/room.py'),
        button("goToLineAndSelect('code/6-agent-safety/room.py', '# TODO: Exercise 1a')",
               '<i class="fas fa-code"></i> # TODO: Exercise 1a'),
        button("openExistingFileInJupyterLab('code/6-agent-safety/room/1-sandbox-policy.yaml')", "the policy"),
        button("openExistingFileInJupyterLab('code/6-agent-safety/out/report.json')", "report.json"),
        button("openVoila('code/secrets_management/secrets_management_6.ipynb')", "Secrets Manager"),
        button("launch('OpenShell Lab')") + " " + button("launch('Secrets Manager')"),
        button("launch('Claude Code', 'Workshop Utilities')") + " " + button("openNewTerminal()"),
        button("openOrCreateFileInJupyterLab('~/.config/notes.md')", "not under code/, so not checked"),
        "Shown as code, a broken button is not one: `" + button("launch('Nowhere')") + "`",
    ])
    assert button_problems(text, REPO_FILES.get, TILES, ignored_by_git, LAB_FILES) == []


def test_button_rule_passes_the_files_the_lab_writes_before_they_exist():
    text = "\n".join(button(f"openExistingFileInJupyterLab('code/6-agent-safety/room/{name}')", name)
                     for name in sorted(LAB_FILES))
    assert button_problems(text, REPO_FILES.get, TILES, lambda path: False, LAB_FILES) == []  # not git: the lab


def test_button_rule_reports_a_misspelt_lab_file_and_a_button_that_would_make_one_empty():
    text = "\n".join([
        button("openExistingFileInJupyterLab('code/6-agent-safety/room/1-sandbox-polcy.yaml')"),
        button("openOrCreateFileInJupyterLab('code/6-agent-safety/room/commands.log')"),
    ])
    problems = button_problems(text, REPO_FILES.get, TILES, lambda path: True, LAB_FILES)  # git ignores all room/
    assert lines_of(problems) == [1, 2]
    assert "writes no 1-sandbox-polcy.yaml" in problems[0][1] and "1-sandbox-policy.yaml" in problems[0][1]
    assert "openExistingFileInJupyterLab" in problems[1][1]


def test_button_rule_reports_a_search_string_on_more_than_one_line():
    problems = button_problems(button("goToLineAndSelect('code/6-agent-safety/room.py', '# TODO: Exercise 1')"),
                               REPO_FILES.get, TILES)  # meant for 1b, it lands on 1a
    assert lines_of(problems) == [1]
    assert "2 lines" in problems[0][1] and "line 3" in problems[0][1] and "# TODO: Exercise 1a" in problems[0][1]


def test_button_rule_reports_a_file_git_cannot_say_a_step_writes():
    problems = button_problems(button("openExistingFileInJupyterLab('code/6-agent-safety/out/report.json')"),
                               REPO_FILES.get, TILES, lambda path: None)
    assert lines_of(problems) == [1] and "git could not say" in problems[0][1]


def test_button_rule_asks_git_even_when_git_distrusts_the_folder(monkeypatch):
    # The real helper on the real repository. GIT_TEST_ASSUME_DIFFERENT_OWNER makes git's check of who owns the
    # folder fail, as it often does in a container or a fresh clone; the helper must answer all the same.
    for distrust in ("0", "1"):
        monkeypatch.setenv("GIT_TEST_ASSUME_DIFFERENT_OWNER", distrust)
        assert git_ignored("code/6-agent-safety/room/1-sandbox-policy.yaml") is True
        assert git_ignored("code/6-agent-safety/room.py") is False


def test_button_rule_asks_git_and_says_when_it_cannot_answer(monkeypatch, tmp_path):
    monkeypatch.setenv("GIT_DIR", str(tmp_path))  # not a repository
    assert git_ignored("code/6-agent-safety/room/1-sandbox-policy.yaml") is None
    monkeypatch.setenv("PATH", str(tmp_path))  # and no git at all
    assert git_ignored("code/6-agent-safety/room/1-sandbox-policy.yaml") is None


def test_button_rule_reads_the_files_the_lab_writes_from_the_lab_code():
    from lab import pieces
    names = lab_room_files()
    assert set(pieces.FILES.values()) < names  # each piece's file, and the ones the lab joins to room/ itself
    assert all("/" not in name for name in names)


def test_button_rule_reports_paths_search_strings_and_tiles_that_miss():
    text = "\n".join([
        button("openOrCreateFileInJupyterLab('code/6-agent-safety/rooom.py')"),
        button("goToLineAndSelect('code/6-agent-safety/room.py', '# TODO: Exercise 9a')"),
        button("goToLineAndSelect('code/6-agent-safety/room.py', '')"),
        button("goToLineAndSelect('code/6-agent-safety/rooom.py', '# TODO: Exercise 1a')"),
        button("openExistingFileInJupyterLab('code/6-agent-safety/policy.yaml')"),
        button("openVoila('code/secrets_management/secrets_management_9.ipynb')"),
        button("launch('NemoClaw Client')"),
        button("launch('Claude Code')"),
        button("launch('OpenShell Lab', 'Workshop Utilities')"),
    ])
    problems = button_problems(text, REPO_FILES.get, TILES, ignored_by_git, LAB_FILES)
    assert lines_of(problems) == list(range(1, 10))
    assert "rooom.py" in problems[0][1] and "empty file" in problems[0][1]
    assert "'# TODO: Exercise 9a'" in problems[1][1] and "first line" in problems[2][1]
    assert "no tile titled 'NemoClaw Client'" in problems[6][1]
    assert "launch('Claude Code', 'Workshop Utilities')" in problems[7][1]
    assert "launch('OpenShell Lab')" in problems[8][1]


def test_fold_rule_passes_breaks_that_stand_alone_between_widgets():
    text = "\n".join([
        HERO, "", "Opening words.", "", "<!-- fold:break -->", "", "## A Section", "",
        '<details class="dx-peek">', "<summary>A peek</summary>", "", "Words.", "", "</details>", "",
        "<!--fold:break-->", "", QUIZ, "", "<!-- fold:break -->", "",
        "Shown as code, a break is not one:", "", "```html", "<div>", "<!-- fold:break -->", "</div>", "```", "",
        "Nor is one in inline code: `<!-- fold:break -->`.", "",
    ])
    assert fold_problems(text) == []


def test_fold_rule_reports_breaks_that_share_a_line_touch_text_or_sit_inside_a_widget():
    rows = [
        HERO, "",
        "Words. <!-- fold:break -->", "",
        "Words.", "<!-- fold:break -->", "",
        "<!-- fold:break -->", "Words.", "",
        "- A list item", "", "  <!-- fold:break -->", "", "- Another item", "",
        "| Problem | Fix |", "|---|---|", "<!-- fold:break -->", "| It hangs | Wait |", "",
        '<details class="dx-peek is-solution">', "<summary>Help</summary>", "", "<!-- fold:break -->", "",
        "</details>", "",
        '<div class="dx-island dx-quiz dx-reveal">', '  <p class="dx-quiz-q">Where?</p>', "", "<!-- fold:break -->",
        "", "</div>", "",
        '<div class="dx-defs">', '<details class="dx-def">', "<summary>Term</summary>", "", "Words.", "",
        "</details>", "", "<!-- fold:break -->", "", "</div>", "",
        '<div class="dx-aside">', '<button class="dx-aside-btn" popovertarget="aside-test-1">More</button>',
        '<div id="aside-test-1" popover class="dx-aside-panel">', "", "<!-- fold:break -->", "", "</div>", "</div>", "",
    ]
    breaks = [number for number, row in enumerate(rows, 1) if "fold:break" in row]
    problems = fold_problems("\n".join(rows))
    assert lines_of(problems) == breaks
    assert "shares its line" in problems[0][1] and "no blank line above" in problems[1][1]
    assert "no blank line below" in problems[2][1] and "indented" in problems[3][1]
    assert "no blank line above" in problems[4][1] and "no blank line below" in problems[4][1]  # in a table
    for problem, widget in zip(problems[5:], ["dx-peek", "dx-quiz", "dx-defs", "dx-aside"]):
        assert widget in problem[1] and "closing tag" in problem[1]


# Shaped like real keys, but built here so that no key-shaped string sits in this file.
LOOKS_LIKE_NVIDIA = "nvapi-" + "q7Rk2Zp9" * 8
LOOKS_LIKE_TAVILY = "tvly-" + "dev-" + "Ab3dE5fG" * 4
LOOKS_LIKE_LANGSMITH = "lsv2_pt_" + "0a1b2c3d" * 4 + "_9f8e7d6c5b"
LOOKS_LIKE_TAVILY_NO_DIGIT = "tvly-" + "AbCdEfGhJkLmNpQr" * 2  # a real key's random part may hold no digit


def test_key_rule_passes_stand_ins():
    text = "\n".join([
        "NVIDIA_API_KEY=nvapi-…", "TAVILY_API_KEY=tvly-…", "It starts nvapi-xxxx.", "nvapi-" + "x" * 40,
        "Inside the room the agent holds openshell:resolve:env:NVIDIA_API_KEY.",
        "tvly-DECOY-not-a-real-key-0000", "nvapi-DECOY-not-a-real-key-0000", "nvapi-standin-not-a-real-key",
        "```bash", "export NVIDIA_API_KEY=nvapi-YOUR_KEY_FROM_BUILD_NVIDIA_COM", "```",
    ])
    assert key_problems(text) == []


def test_key_rule_reports_a_string_shaped_like_a_real_key_even_in_code():
    text = "\n".join(["Words.", f"export NVIDIA_API_KEY={LOOKS_LIKE_NVIDIA}", "```",
                      f"TAVILY_API_KEY={LOOKS_LIKE_TAVILY}", "```", f'"{LOOKS_LIKE_LANGSMITH}"',
                      f"TAVILY_API_KEY={LOOKS_LIKE_TAVILY_NO_DIGIT}"])
    problems = key_problems(text)
    assert lines_of(problems) == [2, 4, 6, 7]
    assert all("stand-in" in what for _, what in problems)
    assert not any(LOOKS_LIKE_NVIDIA[10:] in what for _, what in problems)  # a failure never repeats the key


def test_content_claim_rule_passes_what_ruling_r1_allows():
    text = "\n".join([
        "In the room you build, no rule reads what the agent writes or what a page says.",
        "The guard decides on the program, the host and port, and the method and path; never on what is said.",
        "Nothing in OpenShell reads a prompt to decide where it goes, or labels data as sensitive.",
        "Nothing in OpenShell classifies data as sensitive, and OpenShell never routes by what a request is about.",
        "Optional middleware can inspect what the rules allow; a prover finding names traffic OpenShell can't inspect.",
        "```text", "Nothing in OpenShell reads content.", "```",
    ])
    assert content_claim_problems(text) == []


def test_content_claim_rule_reports_universal_claims_about_openshell():
    text = "\n".join([
        "Nothing in OpenShell reads or classifies the content of a request.",
        '<button class="dx-quiz-opt" data-fb="OpenShell never sees the page or judges intent.">The page</button>',
        "So nothing  in openshell ever inspects",
        "a prompt; and OpenShell never reads your prompts either.",
        "No part of OpenShell looks at what the agent sends.",
    ])
    problems = content_claim_problems(text)
    assert lines_of(problems) == [1, 2, 3, 4, 5]
    assert all("the room you build" in what and "R1" in what for _, what in problems)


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


@pytest.mark.parametrize("page", PAGES, ids=stem)
def test_page_quiz_islands_ask_one_question_each(page):
    holds(page, quiz_island_problems(page_text(page)))


def repo_source(path):
    """A file's text, from the repository (a notebook's cells joined), or None if it is not there."""
    file = REPO / path
    if not file.is_file():
        return None
    text = file.read_text(encoding="utf-8", errors="replace")
    if file.suffix == ".ipynb":
        return "\n".join("".join(cell.get("source", "")) for cell in json.loads(text).get("cells", []))
    return text


def git_ignored(path):
    """Whether git ignores `path`, as it does the files a step of the workshop writes: True or False, or None when
    git cannot say (no git, or not a clone). Git is told to trust this repository, so its check of who owns the
    folder, which often fails in a container or a fresh clone, cannot stop it answering."""
    try:
        answer = subprocess.run(["git", "-c", f"safe.directory={REPO}", "check-ignore", "-q", "--", path],
                                cwd=REPO, check=False, capture_output=True)
    except OSError:
        return None
    return {0: True, 1: False}.get(answer.returncode)


@functools.cache
def launcher_tiles():
    import yaml
    tiles = yaml.safe_load((REPO / "jp_app_launcher.yaml").read_text(encoding="utf-8")) or []
    return {(tile.get("title"), tile.get("catalog")) for tile in tiles if isinstance(tile, dict)}


@functools.cache
def lab_room_files():
    """The files the lab writes in room/, read from the lab's own code: each piece's file (lab.pieces.FILES), and
    every name the lab joins to ROOM_DIR itself, such as its commands.log."""
    from lab import pieces  # the tests' conftest puts code/6-agent-safety on the path
    names = set(pieces.FILES.values())
    for source in sorted((REPO / "code" / "6-agent-safety" / "lab").rglob("*.py")):
        for node in ast.walk(ast.parse(source.read_text(encoding="utf-8"))):
            if (isinstance(node, ast.BinOp) and isinstance(node.op, ast.Div) and isinstance(node.right, ast.Constant)
                    and isinstance(node.right.value, str) and ast.unparse(node.left).endswith("ROOM_DIR")):
                names.add(node.right.value)
    return frozenset(names)


@pytest.mark.parametrize("page", PAGES, ids=stem)
def test_page_buttons_open_what_they_name(page):
    holds(page, button_problems(page_text(page), repo_source, launcher_tiles(), git_ignored, lab_room_files()))


@pytest.mark.parametrize("page", PAGES, ids=stem)
def test_page_fold_breaks_stand_alone(page):
    holds(page, fold_problems(page_text(page)))


@pytest.mark.parametrize("page", PAGES, ids=stem)
def test_page_holds_no_real_key(page):
    holds(page, key_problems(page_text(page)))


@pytest.mark.parametrize("page", PAGES, ids=stem)
def test_page_scopes_content_claims_to_the_room(page):
    holds(page, content_claim_problems(page_text(page)))
