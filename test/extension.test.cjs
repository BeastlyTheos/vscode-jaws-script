const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const { test, after } = require('node:test');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'jaws-extension-test-'));
const project = path.join(root, 'project');
const builtinDir = path.join(root, 'Freedom Scientific', 'JAWS', '2026', 'Scripts', 'enu');
fs.mkdirSync(project);
fs.mkdirSync(builtinDir, { recursive: true });
const builtin = path.join(builtinDir, 'builtin.jsd');
fs.writeFileSync(builtin, Buffer.from(
    ':function BuiltinProbe\n:Description A caf\xe9 example\n:Returns Int Result\n:Param String/text The text\n',
    'latin1'
));
process.env.ProgramData = root;
process.env.APPDATA = root;

class Position {
    constructor(line, character) {
        this.line = line;
        this.character = character;
    }
}
class Range {
    constructor(a, b, c, d) {
        this.start = typeof a === 'number' ? new Position(a, b) : a;
        this.end = typeof a === 'number' ? new Position(c, d) : b;
    }
}
class Document {
    constructor(file, text) {
        this.uri = { scheme: 'file', fsPath: file };
        this.languageId = 'jaws-script';
        this.setText(text);
    }
    setText(text) {
        this.lines = text.split(/\r\n|\r|\n/);
        this.lineCount = this.lines.length;
    }
    lineAt(line) {
        return { text: this.lines[line] };
    }
    getText(range) {
        if (!range) {
            return this.lines.join('\n');
        }
        return this.lines[range.start.line].slice(range.start.character, range.end.character);
    }
    getWordRangeAtPosition(position, pattern) {
        const regex = new RegExp(pattern.source, 'g');
        for (const match of this.lines[position.line].matchAll(regex)) {
            if (match.index <= position.character && position.character <= match.index + match[0].length) {
                return new Range(position.line, match.index, position.line, match.index + match[0].length);
            }
        }
        return undefined;
    }
}
class MarkdownString {
    constructor(value = '') {
        this.value = value;
    }
    appendCodeblock(value) {
        this.value += value;
        return this;
    }
}
const providers = {};
const warnings = [];
const messages = [];
const logs = [];
const configuration = { jawsVersion: '2026', language: 'enu', legacyEncoding: '' };
const mock = {
    env: { language: 'en' },
    CompletionItemKind: { Keyword: 1, Variable: 2, Constant: 3, Function: 4, Folder: 5, File: 6 },
    SymbolKind: { Function: 11 },
    CompletionItem: class { constructor(label, kind) { this.label = label; this.kind = kind; } },
    MarkdownString,
    Range,
    Selection: class { constructor(anchor, active) { this.anchor = anchor; this.active = active; } },
    TextEditorRevealType: { InCenterIfOutsideViewport: 1 },
    Location: class { constructor(uri, range) { this.uri = uri; this.range = range; } },
    SymbolInformation: class {
        constructor(name, kind, containerName, location) {
            Object.assign(this, { name, kind, containerName, location });
        }
    },
    Hover: class { constructor(contents, range) { this.contents = contents; this.range = range; } },
    FoldingRange: class { constructor(start, end) { this.start = start; this.end = end; } },
    SignatureInformation: class { constructor(label, documentation) { this.label = label; this.documentation = documentation; } },
    ParameterInformation: class { constructor(label, documentation) { this.label = label; this.documentation = documentation; } },
    SignatureHelp: class {},
    window: {
        createOutputChannel: () => ({ appendLine: (line) => logs.push(line), dispose() {} }),
        showWarningMessage: (message) => { warnings.push(message); },
        showInformationMessage: (message) => { messages.push(message); },
    },
    commands: {
        registerCommand: (name, callback) => { providers[name] = callback; return { dispose() {} }; },
    },
    languages: {
        registerCompletionItemProvider: (_selector, provider) => { providers.completion = provider; return { dispose() {} }; },
        registerSignatureHelpProvider: (_selector, provider) => { providers.signature = provider; return { dispose() {} }; },
        registerHoverProvider: (_selector, provider) => { providers.hover = provider; return { dispose() {} }; },
        registerFoldingRangeProvider: (_selector, provider) => { providers.folding = provider; return { dispose() {} }; },
        registerDocumentSymbolProvider: (_selector, provider) => { providers.symbols = provider; return { dispose() {} }; },
    },
    workspace: {
        textDocuments: [],
        workspaceFolders: [{ uri: { scheme: 'file', fsPath: project } }],
        getConfiguration: () => ({
            get: (name, fallback) => configuration[name] ?? fallback,
        }),
        onDidChangeConfiguration: () => ({ dispose() {} }),
        getWorkspaceFolder: (uri) => uri.fsPath.startsWith(project + path.sep) ? {} : undefined,
        findFiles: async () => [],
    },
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
    return request === 'vscode' ? mock : originalLoad.call(this, request, parent, isMain);
};
const extension = require('../out/extension.js');
const { clearLookupCaches } = require('../out/includes.js');
Module._load = originalLoad;
extension.activate({ subscriptions: [] });

test('compile command warns without saving or executing a compiler', async () => {
    await providers['jawsScript.compile']();
    assert.match(warnings.at(-1), /compilation is disabled/i);
});

test('hover shows installed function signature and legacy-encoded documentation', async () => {
    const doc = new Document(path.join(project, 'main.jss'), 'Script Test()\nBuiltinProbe("x")\nEndScript');
    mock.workspace.textDocuments = [doc];
    const hover = await providers.hover.provideHover(doc, new Position(1, 4));
    assert.match(hover.contents[0].value, /Int BuiltinProbe\(String text\)/);
    assert.match(hover.contents[1].value, /caf\u00e9/);
    assert.ok(logs.some((line) => line.includes('windows-1252')));
});

test('completion, signature help and hover use unsaved workspace functions', async () => {
    const main = new Document(path.join(project, 'main.jss'), 'Script Test()\nOtherProbe(\nEndScript');
    const other = new Document(path.join(project, 'other.jsh'), 'Int Function OtherProbe(Int changed)\nEndFunction');
    mock.workspace.textDocuments = [main, other];
    const completion = await providers.completion.provideCompletionItems(main, new Position(1, 10), undefined, {});
    assert.ok(completion.some((item) => item.label === 'OtherProbe'));
    const signature = await providers.signature.provideSignatureHelp(main, new Position(1, 11));
    assert.match(signature.signatures[0].label, /OtherProbe\(Int changed\)/);
    other.setText('Int Function OtherProbe(String updated)\nEndFunction');
    const hover = await providers.hover.provideHover(main, new Position(1, 4));
    assert.match(hover.contents[0].value, /OtherProbe\(String updated\)/);
});

test('hover ignores names in comments and strings', async () => {
    const doc = new Document(path.join(project, 'main.jss'), '; BuiltinProbe\n"BuiltinProbe"');
    mock.workspace.textDocuments = [doc];
    assert.equal(await providers.hover.provideHover(doc, new Position(0, 5)), undefined);
    assert.equal(await providers.hover.provideHover(doc, new Position(1, 4)), undefined);
});

test('documentation reflects unsaved definition edits', async () => {
    const main = new Document(path.join(project, 'main.jss'), 'Script Test()\nBuiltinProbe()\nEndScript');
    const definitions = new Document(builtin,
        ':function BuiltinProbe\n:Description Unsaved description\n:Returns Int Result');
    mock.workspace.textDocuments = [main, definitions];
    const hover = await providers.hover.provideHover(main, new Position(1, 4));
    assert.match(hover.contents[1].value, /Unsaved description/);
});

test('hover uses companion documentation for current and workspace functions', async () => {
    const main = new Document(path.join(project, 'main.jss'),
        'Int Function LocalProbe(Int value)\nEndFunction\nScript Test()\nLocalProbe(1)\nOtherProbe(1)\nEndScript');
    const mainDocs = new Document(path.join(project, 'main.jsd'),
        ':function LocalProbe\n:Description Local documentation\n:Returns Int Result');
    const other = new Document(path.join(project, 'other.jsh'), 'Int Function OtherProbe(Int value)\nEndFunction');
    const otherDocs = new Document(path.join(project, 'other.jsd'),
        ':function OtherProbe\n:Description Workspace documentation\n:Returns Int Result');
    mock.workspace.textDocuments = [main, mainDocs, other, otherDocs];
    const localHover = await providers.hover.provideHover(main, new Position(3, 4));
    const workspaceHover = await providers.hover.provideHover(main, new Position(4, 4));
    assert.match(localHover.contents[1].value, /Local documentation/);
    assert.match(workspaceHover.contents[1].value, /Workspace documentation/);
});

test('invalid configured encoding is reported instead of silently corrupting definitions', async () => {
    configuration.legacyEncoding = 'not-an-encoding';
    clearLookupCaches();
    const doc = new Document(path.join(project, 'main.jss'), 'Script Test()\nBuiltinProbe()\nEndScript');
    mock.workspace.textDocuments = [doc];
    try {
        assert.equal(await providers.hover.provideHover(doc, new Position(1, 4)), undefined);
        assert.ok(logs.some((line) => line.includes('Could not read') && line.includes('builtin.jsd')));
    } finally {
        configuration.legacyEncoding = '';
        clearLookupCaches();
    }
});

test('missing includes produce a visible warning', async () => {
    const doc = new Document(path.join(project, 'main.jss'),
        'Include "missing-test-header.jsh"\nScript Test()\nBuiltinProbe()\nEndScript');
    mock.workspace.textDocuments = [doc];
    await providers.hover.provideHover(doc, new Position(2, 4));
    assert.ok(warnings.some((warning) => warning.includes('missing-test-header.jsh')));
});

test('folding handles nested JAWS blocks without treating comments as blocks', () => {
    const doc = new Document(path.join(project, 'main.jss'),
        'Script Test()\n; If ignored Then\nIf 1 Then\nWhile 1\nEndWhile\nEndIf\nEndScript');
    const ranges = providers.folding.provideFoldingRanges(doc);
    assert.deepEqual(ranges.map(({ start, end }) => [start, end]), [[3, 4], [2, 5], [0, 6]]);
});

test('document symbols list only script and function definitions with exact locations', () => {
    const doc = new Document(path.join(project, 'main.jss'), [
        '; Script Ignored()',
        'Prototype Int Function NotADefinition()',
        'ScRiPt First()',
        '  SayString("Function Ignored()")',
        'EndScript',
        'Int Function Second(',
        '  Int value)',
        'EndFunction',
        'String Function',
        '  Third()',
        'EndFunction',
    ].join('\n'));
    const symbols = providers.symbols.provideDocumentSymbols(doc);
    assert.deepEqual(symbols.map((item) => item.name), [
        'First (Script)', 'Second (Function)', 'Third (Function)',
    ]);
    assert.deepEqual(symbols.map((item) => [
        item.location.range.start.line, item.location.range.start.character,
        item.location.range.end.line, item.location.range.end.character,
    ]), [[2, 7, 2, 12], [5, 13, 5, 19], [9, 2, 9, 7]]);
    assert.ok(symbols.every((item) => item.location.uri === doc.uri));
});

test('document symbols reflect unsaved edits in the current file', () => {
    const doc = new Document(path.join(project, 'other.jsh'), 'Script Before()\nEndScript');
    assert.deepEqual(providers.symbols.provideDocumentSymbols(doc).map((item) => item.name), ['Before (Script)']);
    doc.setText('Int Function After()\nEndFunction');
    assert.deepEqual(providers.symbols.provideDocumentSymbols(doc).map((item) => item.name), ['After (Function)']);
});

test('block comments do not create or hide document symbols', async () => {
    const doc = new Document(path.join(project, 'main.jss'), [
        '/*',
        'Int Function Fake()',
        'Script AlsoFake()',
        '*/',
        'Script Real()',
        '  SayString("/* not a comment */")',
        'EndScript',
        '/* inline */ Int Function Present()',
        'EndFunction',
    ].join('\n'));
    mock.workspace.textDocuments = [doc];
    const symbols = providers.symbols.provideDocumentSymbols(doc);
    assert.deepEqual(symbols.map((item) => item.name), ['Real (Script)', 'Present (Function)']);
    assert.deepEqual(symbols.map((item) => item.location.range.start.line), [4, 7]);
    assert.equal(await providers.hover.provideHover(doc, new Position(1, 15)), undefined);
    assert.equal(await providers.completion.provideCompletionItems(doc, new Position(1, 15), undefined, {}), undefined);
});

test('script and function with the same name have distinguishable labels', () => {
    const doc = new Document(path.join(project, 'main.jss'),
        'Script Same()\nEndScript\nInt Function Same()\nEndFunction');
    const symbols = providers.symbols.provideDocumentSymbols(doc);
    assert.deepEqual(symbols.map((item) => item.name), ['Same (Script)', 'Same (Function)']);
    assert.deepEqual(symbols.map((item) => item.location.range.start.line), [0, 2]);
});

test('symbol picker labels each declaration once and navigates to the selected unsaved definition', async () => {
    const doc = new Document(path.join(project, 'main.jss'), 'Script Before()\nEndScript');
    doc.setText('Script Same()\nEndScript\nInt Function Same()\nEndFunction');
    const editor = { document: doc, revealRange(range) { this.revealed = range; } };
    mock.window.activeTextEditor = editor;
    mock.window.showQuickPick = async (items) => {
        assert.deepEqual(items.map((item) => item.label), ['Same (Script)', 'Same (Function)']);
        return items[1];
    };
    await providers['jawsScript.goToSymbol']();
    assert.deepEqual(editor.selection.active, new Position(2, 13));
    assert.equal(editor.revealed.start.line, 2);

    mock.window.showQuickPick = async () => undefined;
    editor.selection = undefined;
    await providers['jawsScript.goToSymbol']();
    assert.equal(editor.selection, undefined);
    mock.window.activeTextEditor = undefined;
    await providers['jawsScript.goToSymbol']();
    assert.match(messages.at(-1), /open a jaws script file/i);
});

test('extension contributes syntax, indentation and snippets', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
    assert.ok(manifest.contributes.grammars.some((grammar) => (
        grammar.language === 'jaws-script'
        && grammar.scopeName === 'source.jaws-script'
        && grammar.path === './syntaxes/jaws-script.tmLanguage.json'
    )));
    assert.ok(manifest.contributes.snippets.some((snippets) => (
        snippets.language === 'jaws-script'
        && snippets.path === './snippets/jaws-script.json'
    )));

    const languageConfig = JSON.parse(fs.readFileSync(
        path.join(__dirname, '..', 'language-configuration.json'), 'utf8'
    ));
    assert.ok(languageConfig.indentationRules.increaseIndentPattern);
    assert.ok(languageConfig.indentationRules.decreaseIndentPattern);

    const grammar = JSON.parse(fs.readFileSync(
        path.join(__dirname, '..', 'syntaxes', 'jaws-script.tmLanguage.json'), 'utf8'
    ));
    assert.equal(grammar.scopeName, 'source.jaws-script');
    assert.ok(grammar.repository.comments);
    assert.ok(grammar.repository.strings);

    const snippets = JSON.parse(fs.readFileSync(
        path.join(__dirname, '..', 'snippets', 'jaws-script.json'), 'utf8'
    ));
    for (const name of ['Script', 'Function', 'If', 'While', 'For', 'ForEach', 'Var', 'Include']) {
        assert.ok(snippets[name], `missing ${name} snippet`);
        assert.ok(snippets[name].prefix);
        assert.ok(snippets[name].body);
    }
});

after(() => {
    fs.unlinkSync(builtin);
    for (const dir of [
        builtinDir,
        path.dirname(builtinDir),
        path.dirname(path.dirname(builtinDir)),
        path.dirname(path.dirname(path.dirname(builtinDir))),
        path.join(root, 'Freedom Scientific'),
        project,
        root,
    ]) {
        fs.rmdirSync(dir);
    }
});
