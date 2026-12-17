---
name: how
description: "Explain how a part of the code works: its architecture, what calls what at runtime, where things live and which layer owns what. Use for /dune:how, \"how does X work\", \"walk me through X\", \"where should this live\", or before changing code you haven't read. For why it was built that way, use why."
---

# Dune how

Answer "how does X work?" from the code, so the reader leaves with a mental model good enough to start working in it.

If the question could mean more than one part of the code, say which you took in your first line and go on. The user can redirect.

1. **Explore.** Spawn one `dune:agent` as an explainer (the explainers line in `~/.dune/models.md`): it reads but never edits. Give it the job **explain**, the question, and this brief:

   > Explain this part of the codebase to an engineer who has never seen it, so they could start working in it with confidence. Cover what it is for, its main pieces and where each lives (with file paths), what happens at runtime from the entry point to the result, the data it holds and passes around, and where it connects to the rest of the system. Read the code; don't guess. Mark anything you couldn't confirm.

   Without a subagent tool, do the exploring yourself.
2. **Present.** Give the explanation, with file paths the reader can open. Light edits for clarity, or for context from this conversation, are fine. Don't rewrite it into something else.

Keep it to what the question needs: a small question gets a few paragraphs, a subsystem gets sections. Draw a diagram when three or more parts pass things between them.
