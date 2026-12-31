// Content-Length can be absent, so enforce the byte budget while streaming too.
export async function readLimited(body: Request | Response, maxBytes: number) {
    if (Number(body.headers.get("content-length")) > maxBytes) return null;
    const reader = body.body?.getReader();
    if (!reader) return Buffer.alloc(0);
    let size = 0;
    const parts: Uint8Array[] = [];
    try {
        for (;;) {
            const { value, done } = await reader.read();
            if (done) return Buffer.concat(parts, size);
            size += value.byteLength;
            if (size > maxBytes) {
                await reader.cancel();
                return null;
            }
            parts.push(value);
        }
    } finally {
        reader.releaseLock();
    }
}
