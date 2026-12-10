"""Command line entry point."""

from __future__ import annotations

import argparse

from pr_review import __version__


def build_parser() -> argparse.ArgumentParser:
    """Create the argument parser for the CLI."""
    parser = argparse.ArgumentParser(
        prog="pr-review",
        description="Review a pull request with AI.",
    )
    parser.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    return parser


def main() -> None:
    """Run the CLI."""
    build_parser().parse_args()
    print("CLI initialized. Pull request review commands are coming soon.")
