"""Read the dedicated flavour passages from the local expansion PDFs."""

import re
from pathlib import Path

import pymupdf

from NimbleApp.class_features import continuation, joined


def text_blocks(page: pymupdf.Page) -> list[list[str]]:
    return [
        [text for line in block["lines"] if (text := joined(line["spans"]))]
        for block in page.get_text("dict", flags=pymupdf.TEXTFLAGS_TEXT)["blocks"]
    ]


def paragraph(lines: list[str]) -> str:
    text = ""
    for line in lines:
        text = continuation(text, line)
    return text


def add_expansion_flavor(classes: dict, homebrew: Path, blue_subclasses: str) -> None:
    with pymupdf.open(homebrew / "Blue's Codex - The Homebrewery.pdf") as blue:
        for name, page, initial in [("Engineer", 44, "R"), ("Specter", 54, "M")]:
            cap, first, second, *_ = [block for block in text_blocks(blue[page - 1]) if block]
            if cap != [initial] or not first[0][0].islower() or not second[0].startswith("To be a"):
                raise ValueError(f"Unexpected Blue class introduction: {name}, PDF page {page}")
            classes[name] = {"flavor": initial + paragraph(first) + "\n\n" + paragraph(second)}
        # Subclass rules already record the PDF page where each introduction appears.
        entries = re.findall(r'^\s*add\("([^"]+)", "([^"]+)", (\d+), \[', blue_subclasses, re.M)
        if not entries:
            raise ValueError("No Blue subclass source pages found")
        for name, subclass, page in entries:
            intro = next(block for block in text_blocks(blue[int(page) - 1]) if block)
            if not (intro[0].startswith(("“", '"')) or subclass == "Invoker of Ether"):
                raise ValueError(f"Unexpected Blue subclass introduction: {subclass}, PDF page {page}")
            classes[name]["subclassFlavor"][subclass] = paragraph(intro)

    with pymupdf.open(homebrew / "OaksNimbleExpansion1.pdf") as oak:
        for name, page in [("Conduit", 21), ("Homebrewer", 25), ("Shaman", 30), ("Sharpshooter", 34), ("Virtuoso", 38)]:
            blocks = text_blocks(oak[page - 1])
            heading, _, complexity, *body = blocks
            if heading != [name] or not complexity[0].startswith("Class Complexity:"):
                raise ValueError(f"Unexpected Oak class introduction: {name}, PDF page {page}")
            intro = []
            for block in body:
                if not block:
                    break
                intro.extend(block)
            if not intro:
                raise ValueError(f"Missing Oak class introduction: {name}, PDF page {page}")
            classes[name] = {"flavor": paragraph(intro)}
