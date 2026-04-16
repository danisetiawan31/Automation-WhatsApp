import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcode from 'qrcode-terminal';
import { handleMessage } from './handler.js';
import { startScheduler } from './services/reminder.js';

export function startBot() {
    const client = new Client({
        authStrategy: new LocalAuth()
    });

    client.on('qr', (qr) => {
        qrcode.generate(qr, { small: true });
        console.log('Silakan scan QR Code di atas melalui WhatsApp Anda.');
    });

    client.on('ready', () => {
        console.log('Bot siap berjalan!');
        startScheduler(client);
    });

    client.on('message', async (message) => {
        await handleMessage(client, message);
    });

    client.on('disconnected', (reason) => {
        console.log('Bot terputus dari WhatsApp! Alasan:', reason);
        console.log('Silakan restart bot secara manual.');
    });

    client.initialize();
}
