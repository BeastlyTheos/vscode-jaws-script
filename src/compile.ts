import * as vscode from 'vscode';

export function registerCompileCommand(context: vscode.ExtensionContext) {
    context.subscriptions.push(
        vscode.commands.registerCommand('jawsScript.compile', () =>
            vscode.window.showWarningMessage(
                'JAWS Script: Compilation is disabled until compiler output locations can be verified.'
            )
        )
    );
}
