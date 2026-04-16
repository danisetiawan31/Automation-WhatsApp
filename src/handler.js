import { isBlocked } from "./utils/blocklist.js";
import { checkRateLimit } from "./utils/whitelist.js";
import { handleCommand } from "./services/command.js";
import { askAI } from "./services/ai.js";
import { getHistory, addMessage, clearHistory } from "./services/memory.js";
import { parseReminder, saveReminder } from "./services/reminder.js";

const randomDelay = () => {
  const min = 3000;
  const max = 6000;
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise((resolve) => setTimeout(resolve, delay));
};

async function sendToPythonService(endpoint, mediaBuffer, filename) {
  try {
    const formData = new FormData();
    const blob = new Blob([mediaBuffer]);
    formData.append("file", blob, filename);

    const response = await fetch(`http://localhost:5000/${endpoint}`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`HTTP error dari Python service: ${response.status}`);
    }

    const data = await response.json();
    return data.text ?? null;
  } catch (error) {
    console.error(`Gagal menghubungi Python service /${endpoint}:`, error);
    return null;
  }
}

export async function handleMessage(client, message) {
  // Abaikan jika pesan dari diri sendiri
  if (message.fromMe) return;

  // Abaikan jika pesan grup
  if (message.from.endsWith("@g.us")) return;

  // Ambil nomor pengirim
  const senderNumber = message.from.split("@")[0];

  // Blocklist check
  if (isBlocked(senderNumber)) return;

  console.log("[DEBUG] Pesan dari:", senderNumber);
  const text = message.body;

  // Cek rate limit
  const rateLimit = checkRateLimit(senderNumber);
  if (rateLimit.warned) {
    await randomDelay();
    await message.reply(
      "Kamu udah terlalu banyak chat nih, coba lagi sejam lagi ya 😅",
    );
    return;
  }
  if (!rateLimit.allowed) {
    return;
  }

  // Tangani pesan audio / voice note
  if (message.type === "ptt" || message.type === "audio") {
    const media = await message.downloadMedia();
    if (media) {
      const buffer = Buffer.from(media.data, "base64");
      const ext = media.mimetype.split("/")[1]?.split(";")[0] || "ogg";
      const transcript = await sendToPythonService(
        "transcribe",
        buffer,
        `audio.${ext}`,
      );

      if (transcript) {
        const history = getHistory(senderNumber);
        const aiResponse = await askAI(transcript, history);
        addMessage(senderNumber, "user", transcript);
        addMessage(senderNumber, "assistant", aiResponse);
        await randomDelay();
        await message.reply(`🎙️ Transkripsi: ${transcript}\n\n${aiResponse}`);
      } else {
        await randomDelay();
        await message.reply("Maaf, gagal memproses file. Coba kirim ulang.");
      }
    }
    return;
  }

  // Tangani pesan gambar
  if (message.type === "image") {
    const media = await message.downloadMedia();
    if (media) {
      const buffer = Buffer.from(media.data, "base64");
      const ext = media.mimetype.split("/")[1]?.split(";")[0] || "jpg";
      const ocrText = await sendToPythonService("ocr", buffer, `image.${ext}`);

      if (ocrText === null) {
        await randomDelay();
        await message.reply("Maaf, gagal memproses file. Coba kirim ulang.");
      } else if (ocrText.trim() === "") {
        await randomDelay();
        await message.reply("Tidak ada teks yang terdeteksi pada gambar.");
      } else {
        const history = getHistory(senderNumber);
        const aiResponse = await askAI(ocrText, history);
        addMessage(senderNumber, "user", ocrText);
        addMessage(senderNumber, "assistant", aiResponse);
        await randomDelay();
        await message.reply(`🖼️ Teks dari gambar: ${ocrText}\n\n${aiResponse}`);
      }
    }
    return;
  }

  // Cek command terlebih dahulu
  const commandKey = text.trim().split(/\s+/)[0];

  // Khusus !clear
  if (commandKey === "!clear") {
    clearHistory(senderNumber);
    await randomDelay();
    await message.reply("Riwayat percakapan kamu sudah dihapus!");
    return;
  }

  const commandResponse = handleCommand(text);
  if (commandResponse) {
    await randomDelay();
    await message.reply(commandResponse);
    return;
  }

  // Cek apakah pesan merupakan reminder
  const reminderKeywords = ["ingatkan", "remind", "pengingat", "ingetin"];
  const isKeywordMatch = reminderKeywords.some((keyword) =>
    text.toLowerCase().includes(keyword),
  );

  if (isKeywordMatch) {
    const reminderResult = await parseReminder(text);
    if (reminderResult.isReminder && reminderResult.scheduledTime) {
      saveReminder(
        senderNumber,
        reminderResult.message,
        reminderResult.scheduledTime,
      );
      const scheduledDate = new Date(
        reminderResult.scheduledTime,
      ).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });
      await randomDelay();
      await message.reply(
        `Reminder dijadwalkan: "${reminderResult.message}" pada ${scheduledDate}`,
      );
      return;
    }
  }

  // Fallback ke AI dengan memory percakapan
  const history = getHistory(senderNumber);
  const aiResponse = await askAI(text, history);

  if (aiResponse) {
    addMessage(senderNumber, "user", text);
    addMessage(senderNumber, "assistant", aiResponse);
    await randomDelay();
    await message.reply(aiResponse);
  }
}
