import cron from 'node-cron';

const apiKey = process.env.OPENROUTER_API_KEY;
const modelInfo = process.env.AI_MODEL;

// In-memory array: menyimpan semua reminder aktif
const reminders = [];

export async function parseReminder(text) {
    if (!apiKey || !modelInfo) {
        return { isReminder: false };
    }

    const prompt = `Ekstrak intent reminder dari pesan bahasa Indonesia berikut. Return HANYA JSON tanpa teks lain, dengan format: { "isReminder": boolean, "message": string, "scheduledTime": "ISO8601 string atau null" }. Waktu saat ini: ${new Date().toISOString()}. Pesan: "${text}"`;

    try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: modelInfo,
                messages: [{ role: 'user', content: prompt }]
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error dari OpenRouter: ${response.status}`);
        }

        const data = await response.json();
        const content = data.choices[0].message.content;

        // Bersihkan kemungkinan markdown code block dari AI
        const cleaned = content.replace(/```(?:json)?\n?/g, '').trim();
        const parsed = JSON.parse(cleaned);
        return parsed;
    } catch (error) {
        console.error('Gagal parse reminder dari AI:', error);
        return { isReminder: false };
    }
}

export function saveReminder(number, message, scheduledTime) {
    const reminder = {
        id: Date.now(),
        number,
        message,
        scheduledTime
    };

    reminders.push(reminder);
    return reminder;
}

export function startScheduler(client) {
    cron.schedule('* * * * *', async () => {
        const now = new Date();
        const toRemove = [];

        for (const reminder of reminders) {
            if (new Date(reminder.scheduledTime) <= now) {
                try {
                    await client.sendMessage(`${reminder.number}@c.us`, `🔔 Pengingat: ${reminder.message}`);
                } catch (error) {
                    console.error(`Gagal mengirim reminder #${reminder.id}:`, error);
                }
                toRemove.push(reminder.id);
            }
        }

        // Hapus reminder yang sudah terkirim
        for (const id of toRemove) {
            const idx = reminders.findIndex(r => r.id === id);
            if (idx !== -1) reminders.splice(idx, 1);
        }
    });

    console.log('Scheduler reminder aktif, cek setiap menit.');
}
