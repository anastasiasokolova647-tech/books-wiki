"""Audit and maintain navigation from explicit Markdown links."""
import argparse
from collections import Counter, defaultdict
import csv
import json
from pathlib import Path, PurePosixPath
import posixpath
import re
import subprocess
import unicodedata
from urllib.parse import unquote

ROOT = Path("content")
CATEGORIES = ("1 ", "2 ", "3 ", "4 ", "5 ", "6 ")
WORKS = ("Коли шукаєш відповідь (проза))/", "Поезія присутності/", "Чинні книги/", "Музичні плейлисти/")
DRAFT = re.compile(r"^---\s*\n([\s\S]*?)\n---[ \t]*(?:\n|$)")
IGNORE = re.compile(r"(?ms)^ {0,3}(`{3,}|~{3,})[^\n]*\n.*?^ {0,3}\1[ \t]*$|<!--.*?-->|(?-s:`[^`\n]+`)")
LINK = re.compile(r"(?P<w>\[\[(?P<wtarget>[^\[\]\n]+)\]\])|(?<!!)\[[^\]\n]+\]\(<?(?P<mtarget>[^<>\n]+?)>?\)")
HEADING = "## Пов’язані твори — автоматично"
ORIGINAL = "## Пов’язані твори — перевірені зв’язки"


def normalized(value):
    value = unicodedata.normalize("NFC", value).casefold()
    return "/".join(re.sub(r"\s+", " ", piece.translate(str.maketrans("’‘ʼ`", "''''"))).strip()
                    for piece in value.split("/"))


def normalized_path_conflicts(paths):
    conflicts = defaultdict(set)
    for path in paths:
        conflicts[normalized(path)].add(path)
    return {key: members for key, members in conflicts.items() if len(members) > 1}


def parse_links(text):
    text = IGNORE.sub(lambda m: " " * len(m[0]), text)
    for match in LINK.finditer(text):
        if match["w"]:
            raw = match["wtarget"].split("|", 1)[0].split("#", 1)[0]
            yield "wiki", raw, match.start("wtarget"), match.start("wtarget") + len(raw)
        else:
            raw = match["mtarget"].split("#", 1)[0]
            if raw.casefold().endswith(".md") and ":" not in raw and not raw.startswith("//"):
                yield "markdown", raw, match.start("mtarget"), match.start("mtarget") + len(raw)


def graph(files):
    names = defaultdict(set)
    approximate = defaultdict(set)
    dirs = set()
    for path in files:
        for parent in PurePosixPath(path).parents:
            if str(parent) != ".":
                dirs.add(str(parent))
        for key in {path[:-3], PurePosixPath(path).stem}:
            names[key].add(path)
            approximate[normalized(key)].add(path)
    for folder in dirs:
        for key in {folder, PurePosixPath(folder).name}:
            names[key].add(folder)
            approximate[normalized(key)].add(folder)
    incoming, outgoing = defaultdict(set), defaultdict(set)
    defects = Counter()
    edits = defaultdict(list)
    for source, text in files.items():
        for kind, raw, start, end in parse_links(text):
            target = re.sub(r"\.md$", "", unquote(raw.strip()), flags=re.I)
            if not target or ":" in target or re.search(r"\.(?:png|jpe?g|gif|webp|svg|avif|mp[34]|pdf|wav|m4a|ogg|webm|canvas|base)$", target, re.I):
                continue
            if kind == "markdown" or target.startswith(("./", "../")):
                target = (target.lstrip("/") if target.startswith("/") else
                          posixpath.normpath(posixpath.join(posixpath.dirname(source), target)))
            direct = target + ".md"
            if direct in files:
                hits = {direct}
            elif target in dirs:
                hits = {target}
            else:
                hits = names.get(target, set())
            if len(hits) == 1:
                dest = next(iter(hits))
                incoming[dest].add(source)
                outgoing[source].add(dest)
                continue
            reason = "ambiguous" if hits else "missing"
            defects[source, kind, target, reason] += 1
            options = approximate.get(normalized(target), set())
            if not hits and len(options) == 1 and kind == "wiki":
                dest = next(iter(options))
                if dest in files and "/" in target and not target.startswith(("../", "./")):
                    if normalized(dest[:-3]) == normalized(target):
                        edits[source].append((start, end, dest[:-3]))
    return incoming, outgoing, defects, edits


def load_files():
    return {p.relative_to(ROOT).as_posix(): p.read_text(encoding="utf-8-sig")
            for p in sorted(ROOT.rglob("*.md"))}


def body(text):
    return DRAFT.sub("", text, count=1).strip()


def hidden(text):
    match = DRAFT.match(text)
    return bool(match and re.search(r"(?im)^\s*(draft|private|unlisted|password):\s*(?!false\s*$)\S", match[1]))


def diagnose(files, paths, output):
    incoming, outgoing, defects, edits = graph(files)
    counts = Counter()
    duplicates = normalized_path_conflicts(files)
    with output.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(["path", "status", "draft_or_private", "incoming", "outgoing", "works", "normalized_twins", "incoming_paths", "outgoing_paths"])
        for path in paths:
            text = files.get(path)
            works = [p for p in incoming[path] | outgoing[path] if p.startswith(WORKS) and p in files]
            if text is None:
                status = "missing"
            elif body(text).startswith((ORIGINAL, HEADING)):
                status = "existing_navigation"
            elif body(text):
                status = "has_content"
            elif incoming[path] or outgoing[path]:
                status = "linked_empty"
            else:
                status = "candidate_review" if text.strip() == "---\ndraft: true\n---" else "empty_review"
            counts[status] += 1
            writer.writerow([path, status, hidden(text or ""), len(incoming[path]), len(outgoing[path]), len(works),
                             json.dumps([m for m in sorted(duplicates.get(normalized(path), set())) if m != path], ensure_ascii=False),
                             json.dumps(sorted(incoming[path]), ensure_ascii=False),
                             json.dumps(sorted(outgoing[path]), ensure_ascii=False)])
    print(json.dumps(dict(counts), ensure_ascii=False, sort_keys=True))
    return incoming, outgoing, defects, edits


def update_navigation(files, paths):
    # Remove only our own final generated block before recalculating.
    delimiter = "\n\n" + HEADING + "\n"
    clean = {p: text.split(delimiter, 1)[0] if p in paths else text for p, text in files.items()}
    incoming, outgoing, _, _ = graph(clean)
    changes = 0
    for path in paths:
        if path not in clean or not path.startswith(CATEGORIES):
            continue
        if body(clean[path]) and not body(clean[path]).startswith(ORIGINAL):
            continue
        linked = sorted(p for p in incoming[path] - outgoing[path]
                        if p.startswith(WORKS) and not hidden(clean[p]))
        safe = [p for p in linked if not re.search(r"[\[\]#|]", p)]
        base = clean[path]
        replacement = base.rstrip() + delimiter + "\n" + "\n".join(f"- [[{p[:-3]}]]" for p in safe) + "\n" if safe else base
        if files[path] != replacement:
            (ROOT / path).write_text(replacement, encoding="utf-8")
            changes += 1
    print(f"Navigation notes regenerated: {changes}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--list", type=Path)
    parser.add_argument("--report", type=Path)
    parser.add_argument("--update-navigation", action="store_true")
    parser.add_argument("--check-against")
    parser.add_argument("--fix-spelling", action="store_true")
    args = parser.parse_args()
    files = load_files()
    paths = [line.rstrip("\r\n") for line in args.list.open(encoding="utf-8")] if args.list else sorted(files)
    if args.report:
        diagnose(files, paths, args.report)
    if args.check_against:
        def git(*args):
            return subprocess.check_output(["git", *args])
        before_names = git("ls-tree", "-r", "--name-only", "-z", args.check_against, "content").decode().split("\0")
        old_paths = [p[8:] for p in before_names if p.endswith(".md")]
        before = {}
        changed = set(git("diff", "--name-only", "-z", args.check_against, "--", "content").decode().split("\0"))
        for path in old_paths:
            full = "content/" + path
            before[path] = (git("show", args.check_against + ":" + full).decode("utf-8-sig")
                            if full in changed or path not in files else files[path])
        new = graph(files)[2] - graph(before)[2]
        for (source, kind, target, reason), n in sorted(new.items()):
            print(f"{source}: {reason} {kind} link to {target} ({n})")
        previous_conflicts = normalized_path_conflicts(before)
        new_conflicts = {
            key: paths
            for key, paths in normalized_path_conflicts(files).items()
            if paths - previous_conflicts.get(key, set())
        }
        for paths in new_conflicts.values():
            print("New normalized Markdown path collision: " + " | ".join(sorted(paths)))
        if new or new_conflicts:
            raise SystemExit(1)
        print("No new broken links, ambiguous links, or normalized path collisions.")
    if args.fix_spelling:
        _, _, _, edits = graph(files)
        for path, replacements in edits.items():
            original = files[path]
            for start, end, target in sorted(replacements, reverse=True):
                original = original[:start] + target + original[end:]
            (ROOT / path).write_text(original, encoding="utf-8")
        print(f"Unambiguous full-path corrections: {sum(map(len, edits.values()))} across {len(edits)} files.")
        files = load_files()
    if args.update_navigation:
        update_navigation(files, set(paths))


if __name__ == "__main__":
    main()
