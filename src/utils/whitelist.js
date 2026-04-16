const store = new Map();

export function checkRateLimit(number) {
    const now = Date.now();

    if (!store.has(number)) {
        store.set(number, { count: 1, resetTime: now + 3600000, warned: false });
        return { allowed: true, warned: false };
    }

    const state = store.get(number);

    // Reset jika waktu sudah lewat 1 jam
    if (now > state.resetTime) {
        state.count = 1;
        state.resetTime = now + 3600000;
        state.warned = false;
        return { allowed: true, warned: false };
    }

    // Hit limit 30
    if (state.count >= 30) {
        if (!state.warned) {
            state.warned = true;
            return { allowed: false, warned: true };
        }
        return { allowed: false, warned: false };
    }

    // Masih di bawah limit
    state.count++;
    return { allowed: true, warned: false };
}
