// In-memory store: key = nomor WA, value = array of { role, content }
const store = new Map();
const MAX_HISTORY = 10;

export function getHistory(number) {
    return store.get(number) || [];
}

export function addMessage(number, role, content) {
    if (!store.has(number)) {
        store.set(number, []);
    }

    const history = store.get(number);

    // FIFO: Hapus pesan paling lama jika sudah mencapai batas
    if (history.length >= MAX_HISTORY) {
        history.shift();
    }

    history.push({ role, content });
}

export function clearHistory(number) {
    store.set(number, []);
}
