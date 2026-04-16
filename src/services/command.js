import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const commandsPath = path.join(__dirname, '../../data/commands.json');

export function handleCommand(text) {
    if (!text || typeof text !== 'string') return null;

    // Ambil kata pertama
    const firstWord = text.trim().split(/\s+/)[0];

    try {
        const data = fs.readFileSync(commandsPath, 'utf-8');
        const commands = JSON.parse(data);
        
        // Return value-nya jika ada, null jika tidak ada
        return commands[firstWord] || null;
    } catch (error) {
        console.error('Gagal membaca commands.json:', error);
        return null;
    }
}
