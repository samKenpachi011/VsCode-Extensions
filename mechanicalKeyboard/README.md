# Mechanical Keyboard Sound

This repo is Visual Studio Code extension that plays short
WAV sounds as you edit text. Regular text changes use `key.wav`, while newline
changes use `enter1.wav`.

The extension is intentionally small: VS Code detects document changes, the
extension chooses an audio file, and `node-web-audio-api` decodes and plays that
file.

## What it does

1. The `Mechanical Keyboard Sound` command is registered in VS Code.
2. Running the command shows a confirmation notification.
3. The command starts listening for changes in open text documents.
4. For each change containing text, it checks the first changed text value.
5. Enter/newline input selects `enter1.wav`; every other change selects
   `key.wav`.
6. The selected WAV file is read, decoded, and played through an audio context.

## Using the extension

### Development

Open this folder in VS Code and press `F5`. This launches an Extension
Development Host, which is a separate VS Code window for testing the extension.

In the new window:

1. Open a text file.
2. Open the Command Palette with `Ctrl+Shift+P`.
3. Run **Mechanical Keyboard Sound**.
4. Type in the editor or press Enter.

The command currently listens until the Extension Development Host is closed.

### Building

Install dependencies and compile the TypeScript:

```powershell
npm install
npm run compile
```

The compiled JavaScript is written to `out/`. The VS Code entry point is
`out/extension.js`, as defined by the `main` field in `package.json`.

## How the code works

### VS Code command registration

`activate(context)` in `src/extension.ts` is VS Code's startup function. It
registers the command from `package.json`:

```text
mechanical-keyboard-sound.mechanicalkeyboardsound
```

The returned disposable is added to `context.subscriptions`. This lets VS Code
clean up the command when the extension is unloaded.

```ts
vscode.workspace.onDidChangeTextDocument(...)
```

The document-change listener receives events whenever an open document changes.
It receives the event, but it does not receive a key-press-by-key-press event
directly. VS Code describes a text edit as a `contentChanges` array.

The current implementation checks the first change:

- `e.contentChanges.length === 0` skips changes that contain no text edit.
- `!isActive` would skip all edits while the internal active flag is false.
- `e.contentChanges[0].text` is the text inserted or changed by the edit.

### Selecting a sound

`getSoundFile(key)` maps the inserted text to a file:

| Inserted text | Sound file |
|---|---|
| `\n` | `src/audio/enter1.wav` |
| Everything else | `src/audio/key.wav` |

The path is resolved with `path.join(...)` so that it works with Windows-style
paths and the extension's development layout.

The helper builds the base directory as:

```text
extension folder/src/audio
```

This assumes the WAV files remain in `src/audio` and that the compiled
extension keeps the `out` and `src` directories at the same relative levels.

### Loading and playing audio

`playSound(filePath)` performs the complete audio pipeline:

1. `fs.existsSync` verifies that the WAV file exists.
2. `fs.readFileSync` loads it into a Node.js `Buffer`.
3. `decodeAudioData` converts the file data into a Web Audio `AudioBuffer`.
4. `createBufferSource` creates a one-time source for that decoded buffer.
5. `source.connect(audioCtx.destination)` sends the sound to the system output.
6. `source.start()` starts playback.

The shared `audioCtx` is created once at module load:

```ts
let audioCtx = new AudioContext();
```

Reusing one context avoids recreating the audio system for every keystroke.
Each keyboard sound, however, uses a new buffer source because a source can
usually be started only once.

## Dependencies

### Runtime dependency

- **`node-web-audio-api`** — provides a Node.js implementation of the Web Audio
  API used by `AudioContext`, `decodeAudioData`, `createBufferSource`, and
  `AudioDestinationNode`.

`fs` and `path` come from Node.js; `vscode` comes from the VS Code extension
host. They do not need to be installed separately.


They are alternatives to the Web Audio implementation. Keeping them is not
required for the existing code, and removing unused packages would reduce the
install size.

### Development dependencies

- **TypeScript** compiles `src/*.ts` to JavaScript in `out/`.
- **`@types/vscode`** adds VS Code API types.
- **`@types/node`** adds Node.js types such as `Buffer` and filesystem APIs.
- **Mocha** and **`@types/mocha`** provide the test framework and test types.
- **`assert`** provides assertions for tests.
- **`glob`** provides file-pattern matching support.

## Error handling

If a sound file is missing, `playSound` shows a VS Code error notification with
the full file path. If decoding or playback fails, the `catch` block shows a
VS Code error notification containing the JavaScript error message.

## Audio files

| File | Intended use |
|---|---|
| `src/audio/key.wav` | Regular character, number, punctuation, backspace, or unrecognized edit |
| `src/audio/enter1.wav` | Enter/newline edit |

Replace either file with another WAV to customize the sound. Keep the filename,
or update `getSoundFile`.



-------==
RESOURCES
-------==
- [WebAudio Api](https://developer.mozilla.org/en-US/docs/Web/API)
- [AudioNode](https://webaudio.github.io/web-audio-api/#AudioNode)
- [Context](https://webaudio.github.io/web-audio-api/#AudioContext)
- [Buffer](https://webaudio.github.io/web-audio-api/#AudioBuffer)
