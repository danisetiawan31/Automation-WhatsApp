import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const personaPath = path.join(__dirname, '../../data/persona.txt');
const systemPrompt = fs.readFileSync(personaPath, 'utf-8');

const apiKey = process.env.OPENROUTER_API_KEY;
const modelsStr = process.env.AI_MODELS;
const modelList = modelsStr ? modelsStr.split(',') : [];

function cleanMarkdown(text) {
    if (!text) return text;
    return text
        .replace(/\*\*(.*?)\*\*/g, '*$1*')
        .replace(/### |## |# /g, '')
        .replace(/---/g, '');
}

if (!apiKey || modelList.length === 0) {
    throw new Error('OPENROUTER_API_KEY atau AI_MODELS tidak ditemukan di environment variables.');
}

export async function askAI(text, history = []) {
    try {
        const messages = [
            { role: 'system', content: systemPrompt },
            ...history,
            { role: 'user', content: text }
        ];
        
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                models: modelList,
                messages: messages,
                reasoning: { enabled: true }
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error dari OpenRouter: ${response.status}`);
        }

        const data = await response.json();
        return cleanMarkdown(data.choices[0].message.content);
    } catch (error) {
        console.error('Error saat request ke OpenRouter:', error);
        return 'Maaf, respon AI sedang terganggu. Coba lagi nanti.';
    }
}
