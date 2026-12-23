---
name: JAWS Script conventions
description: Use when creating or editing JAWS Script and related project files, including JSS, JSH, JSM, and JSD files.
applyTo: "**/*.jss, **/*.jsh, **/*.jsm, **/*.jsd"
---

# JAWS Script conventions

## General principles

Preserve the project's established patterns, supported JAWS version, and existing behavior unless the task requires a change. Keep scripts and functions focused and modular; prefer clear code and use professional semicolon comments to explain non-obvious intent or techniques.

## Naming and formatting

- Choose descriptive names that are easy to recognize when spoken, without type prefixes. Prefer PascalCase for scripts, functions, variables, and constants, and use one naming style consistently.
- Give each window or control a name that identifies its context. Include its dialog and page when applicable, and use distinct names for similarly named controls in different contexts.
- Indent with tabs, using one tab per block level. Keep top-level statements at the left margin.
- Put `Var` at the left margin and list each local variable on its own following line, indented one tab. Separate entries with commas, omitting the comma after the last entry.
- Align `If` / `ElIf` / `Else` / `EndIf` and loop clauses with their matching block. For compound conditions, put each condition on its own line and align continuation operators consistently with the surrounding code.

The following illustrates indentation, not compiler-verified syntax; use actual tabs rather than spaces. `Var` is an exception to the usual block indentation:

```jaws
Script CheckCount()
Var
	Int Count,
	Int Limit
	Let Count = 1
	Let Limit = 10
	If Count > 0
	And Count < Limit Then
		Let Count = Count + 1
	EndIf
EndScript
```

## Project files and localization

- Put shared script constants and globals in the appropriate `.jsh` file; keep a declaration local only when it should not be exposed to other scripts.
- When a project uses `.jsm` files, define spoken messages there and reference their names from `.jss` code. Keep comparison and identification strings, window names, and window classes as named constants rather than embedding them in scripts. Explain non-obvious localization or identification context for string constants.
- Use format placeholders for messages containing variable values, document each placeholder, and format messages with the relevant JAWS formatting functions.
- Document scripts and functions in the project's `.jsd` documentation, including useful descriptions and parameter or return information. Write script synopsis and description text so it works for both speech and Braille help.

## Behavior and accessibility

- Prefer window and object information over screen coordinates. Respect the active cursor and the user's speech, Braille, and sound settings. Use cursor-based techniques only when other methods are insufficient, and restore the PC cursor position promptly when a technique changes it.
- Prefer event-driven behavior when appropriate, especially for frequently run events. Avoid unnecessary work that could make scripting sluggish.
- Use `SayString` only for debugging, not finished user-facing speech. Do not use `SpeechOff` / `SpeechOn` as a temporary speech-suppression technique.
- Use JAWS keystroke functions such as `TypeKey()` or `TypeCurrentScriptKey()` to send keystrokes; do not represent keystrokes with brace syntax. Avoid binding scripts to the spacebar or alphanumeric keys; use `KeyPressedEvent` when special handling is needed.
- When overriding a default script or function, handle only the required special case and call the default behavior otherwise. Prefer a targeted override to copying the whole implementation, and leave globals and cursor state valid.

## References and validation

- Check the target JAWS version's installed `Builtin.jsd` and relevant script `.jsd` files for function signatures, parameters, return values, and descriptions. Inspect relevant existing scripts and includes for usage and override patterns. Do not invent APIs, signatures, or default-call syntax; if they cannot be verified, say so.
- Installed documentation may be under `%ProgramData%\Freedom Scientific\JAWS\<version>\Scripts\<language>` or the JAWS settings folders. Locations, language, version, encoding, and agent access vary. The extension's completion, signature help, and hover can also expose available definitions when those tools are accessible to the agent.
- Consult the official [Basics of Scripting manual](https://support.freedomscientific.com/Content/Documents/Other/ScriptManual/01-0_Introduction.htm), [UIA Script API](https://support.freedomscientific.com/support/jawsdocumentation/UIAScriptAPI), or [FSDN reference](https://support.freedomscientific.com/support/jawsdocumentation/FSDN). FSDN is a compiled `.chm` file and may require a suitable viewer or extraction tool.
- For file relationships and message formatting, consult the official [script file overview](https://support.freedomscientific.com/Content/Documents/Other/ScriptManual/04-1_ScriptManagerFiles.htm), [include guidance](https://support.freedomscientific.com/Content/Documents/Other/ScriptManual/05-1_BeforeYouStart.htm), and [formatted-message example](https://support.freedomscientific.com/Content/Documents/Other/ScriptManual/08-3_FormattingYourMessages.htm); check version-matched project files for `.jsd` syntax and message-placeholder comments.
- Compile with a verified workflow when available, after confirming compiler output locations are safe. Check cursor restoration and expected speech and Braille behavior, including applicable user settings. Report any API, compilation, or JAWS accessibility checks that could not be verified; do not claim unperformed tests passed.
