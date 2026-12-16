'use strict';
import * as vscode from 'vscode';
import { AudioContext } from 'node-web-audio-api';
const fs = require('fs');
const path = require('path');


let audioCtx = new AudioContext();
let isActive = true;

export function activate(context: vscode.ExtensionContext) {
    let disposable = vscode.commands.registerCommand('mechanical-keyboard.mechanicalkeyboard', ()=>{
            vscode.window.showInformationMessage('Mechanical-keyboard-sound activated!');
//listen for text document changes
vscode.workspace.onDidChangeTextDocument(e=>{
    if (!isActive || e.contentChanges.length === 0)return;
    let keyPressed = e.contentChanges[0].text;
    playSound(getSoundFile(keyPressed));
});
    });

    context.subscriptions.push(disposable);
 }

function getSoundFile(key: string): string {

    const basePath = path.join(__dirname, '..', 'src', 'audio');
    if(key == '\n' || key == '\r\n'){
        return path.join(basePath, 'enter1.wav');
    }

    return path.join(basePath,'key.wav');


}
async function playSound(filePath: string) {
    try {
        if (!fs.existsSync(filePath)) {
            vscode.window.showErrorMessage(`❌ Sound Error: File not found - ${filePath}`);
            return;
        }

        const buffer = fs.readFileSync(filePath);
        const audioBuffer = await audioCtx.decodeAudioData(buffer.buffer);
        const source =  audioCtx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioCtx.destination);
        source.start();
    }
    catch (error: any) {
        vscode.window.showErrorMessage(`❌ Sound Error: ${error.message}`)
    }
}
