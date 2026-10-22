import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';

export type BinanceCredentials = { apiKey: string; apiSecret: string };
export type EncryptedBinanceCredentials = { ciphertext: string; iv: string; authTag: string; version: 1 };

function encryptionKey(value = process.env.BINANCE_CREDENTIALS_ENCRYPTION_KEY) {
    if (!value || !/^[a-f0-9]{64}$/i.test(value)) {
        throw new Error('Binance credential encryption is not configured.');
    }
    return Buffer.from(value, 'hex');
}

export function validateBinanceCredentials(input: unknown): BinanceCredentials {
    if (!input || typeof input !== 'object') throw new Error('Enter a Binance API key and secret.');
    const { apiKey, apiSecret } = input as Record<string, unknown>;
    if (typeof apiKey !== 'string' || apiKey.length < 16 || apiKey.length > 256 || /\s/.test(apiKey)) {
        throw new Error('The Binance API key format is invalid.');
    }
    if (typeof apiSecret !== 'string' || apiSecret.length < 16 || apiSecret.length > 256 || /\s/.test(apiSecret)) {
        throw new Error('The Binance API secret format is invalid.');
    }
    return { apiKey, apiSecret };
}

export function encryptBinanceCredentials(credentials: BinanceCredentials, ownerId: string, key?: string): EncryptedBinanceCredentials {
    if (!ownerId) throw new Error('Binance credential owner is required.');
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', encryptionKey(key), iv);
    cipher.setAAD(Buffer.from(ownerId, 'utf8'));
    const ciphertext = Buffer.concat([cipher.update(JSON.stringify(credentials), 'utf8'), cipher.final()]);
    return {
        ciphertext: ciphertext.toString('base64'),
        iv: iv.toString('base64'),
        authTag: cipher.getAuthTag().toString('base64'),
        version: 1,
    };
}

export function decryptBinanceCredentials(encrypted: EncryptedBinanceCredentials, ownerId: string, key?: string): BinanceCredentials {
    if (encrypted.version !== 1) throw new Error('Unsupported Binance credential format.');
    if (!ownerId) throw new Error('Binance credential owner is required.');
    try {
        const decipher = createDecipheriv('aes-256-gcm', encryptionKey(key), Buffer.from(encrypted.iv, 'base64'));
        decipher.setAAD(Buffer.from(ownerId, 'utf8'));
        decipher.setAuthTag(Buffer.from(encrypted.authTag, 'base64'));
        const plaintext = Buffer.concat([
            decipher.update(Buffer.from(encrypted.ciphertext, 'base64')),
            decipher.final(),
        ]).toString('utf8');
        const value = JSON.parse(plaintext) as BinanceCredentials;
        if (typeof value.apiKey !== 'string' || typeof value.apiSecret !== 'string') throw new Error('Invalid credential payload.');
        return value;
    } catch {
        throw new Error('Stored Binance credentials could not be decrypted.');
    }
}

export function signBinanceQuery(query: string, secret: string) {
    return createHmac('sha256', secret).update(query).digest('hex');
}
