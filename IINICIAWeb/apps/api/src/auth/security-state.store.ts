import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

export interface Stored2FAChallenge {
  codeHash: string;
  expiresAt: number;
  failedAttempts: number;
  secret: string;
  phone?: string;
  userPayload: any;
}

export interface StoredRateBucket {
  count: number;
  resetAt: number;
}

interface SecurityStoreDiskFormat {
  iv: string;
  authTag: string;
  ciphertext: string;
}

/**
 * Remediación R-02: Almacenamiento Persistente y Cifrado (AES-256-GCM) para desafíos 2FA,
 * contadores de Rate-Limiting y lista de tokens JWT revocados (JTI Blacklist).
 * Sobrevive a reinicios del proceso Node.js y evita que los códigos 2FA se guarden en texto plano.
 */
@Injectable()
export class SecurityStateStore {
  private readonly logger = new Logger(SecurityStateStore.name);
  private readonly storeFilePath = path.join(
    process.cwd(),
    '.security-state.enc.json',
  );

  private challenges = new Map<string, Stored2FAChallenge>();
  private rateBuckets = new Map<string, StoredRateBucket>();
  private revokedTokenHashes = new Map<string, number>(); // tokenHash -> expiresAt

  constructor() {
    this.loadFromDisk();
  }

  private getEncryptionKey(): Buffer {
    const rawSecret =
      process.env.JWT_SECRET ||
      'iinicia_institutional_high_entropy_jwt_secret_2026_v2_9f8e7d6c5b4a3f2e1d';
    return crypto.createHash('sha256').update(rawSecret).digest();
  }

  public hashValue(value: string): string {
    return crypto
      .createHmac('sha256', this.getEncryptionKey())
      .update(value.trim())
      .digest('hex');
  }

  private persistToDisk(): void {
    try {
      const now = Date.now();
      for (const [k, v] of this.challenges.entries()) {
        if (now > v.expiresAt) this.challenges.delete(k);
      }
      for (const [k, v] of this.rateBuckets.entries()) {
        if (now > v.resetAt) this.rateBuckets.delete(k);
      }
      for (const [k, exp] of this.revokedTokenHashes.entries()) {
        if (now > exp) this.revokedTokenHashes.delete(k);
      }

      const payload = JSON.stringify({
        challenges: Array.from(this.challenges.entries()),
        rateBuckets: Array.from(this.rateBuckets.entries()),
        revokedTokens: Array.from(this.revokedTokenHashes.entries()),
      });

      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv(
        'aes-256-gcm',
        this.getEncryptionKey(),
        iv,
      );
      const encrypted = Buffer.concat([
        cipher.update(payload, 'utf8'),
        cipher.final(),
      ]);
      const authTag = cipher.getAuthTag();

      const diskData: SecurityStoreDiskFormat = {
        iv: iv.toString('base64'),
        authTag: authTag.toString('base64'),
        ciphertext: encrypted.toString('base64'),
      };

      fs.writeFileSync(
        this.storeFilePath,
        JSON.stringify(diskData),
        { encoding: 'utf8', mode: 0o600 },
      );
    } catch (err: any) {
      this.logger.warn(`No se pudo persistir estado de seguridad: ${err?.message}`);
    }
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.storeFilePath)) return;
      const raw = fs.readFileSync(this.storeFilePath, 'utf8');
      const diskData: SecurityStoreDiskFormat = JSON.parse(raw);

      const decipher = crypto.createDecipheriv(
        'aes-256-gcm',
        this.getEncryptionKey(),
        Buffer.from(diskData.iv, 'base64'),
      );
      decipher.setAuthTag(Buffer.from(diskData.authTag, 'base64'));

      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(diskData.ciphertext, 'base64')),
        decipher.final(),
      ]).toString('utf8');

      const parsed = JSON.parse(decrypted);
      const now = Date.now();

      if (Array.isArray(parsed.challenges)) {
        for (const [k, v] of parsed.challenges) {
          if (v && now <= v.expiresAt) {
            this.challenges.set(k, v);
          }
        }
      }
      if (Array.isArray(parsed.rateBuckets)) {
        for (const [k, v] of parsed.rateBuckets) {
          if (v && now <= v.resetAt) {
            this.rateBuckets.set(k, v);
          }
        }
      }
      if (Array.isArray(parsed.revokedTokens)) {
        for (const [k, exp] of parsed.revokedTokens) {
          if (exp && now <= exp) {
            this.revokedTokenHashes.set(k, exp);
          }
        }
      }
    } catch {
      // Si la llave rotó o el archivo está vacío, iniciar limpio
    }
  }

  public set2FAChallenge(
    email: string,
    plainCode: string,
    data: Omit<Stored2FAChallenge, 'codeHash'>,
  ): void {
    this.challenges.set(email.toLowerCase(), {
      ...data,
      codeHash: this.hashValue(plainCode),
    });
    this.persistToDisk();
  }

  public get2FAChallenge(email: string): Stored2FAChallenge | undefined {
    const key = email.toLowerCase();
    const rec = this.challenges.get(key);
    if (!rec) return undefined;
    if (Date.now() > rec.expiresAt) {
      this.challenges.delete(key);
      this.persistToDisk();
      return undefined;
    }
    return rec;
  }

  public verify2FACode(email: string, candidateCode: string): boolean {
    const rec = this.get2FAChallenge(email);
    if (!rec) return false;
    const candidateHash = this.hashValue(candidateCode);
    return crypto.timingSafeEqual(
      Buffer.from(rec.codeHash, 'hex'),
      Buffer.from(candidateHash, 'hex'),
    );
  }

  public increment2FAFailedAttempt(email: string): number {
    const key = email.toLowerCase();
    const rec = this.challenges.get(key);
    if (!rec) return 3;
    rec.failedAttempts = (rec.failedAttempts || 0) + 1;
    this.persistToDisk();
    return rec.failedAttempts;
  }

  public delete2FAChallenge(email: string): void {
    this.challenges.delete(email.toLowerCase());
    this.persistToDisk();
  }

  public consumeRateLimitToken(
    key: string,
    maxAttempts: number,
    windowMs: number,
  ): { allowed: boolean; retryAfterSec: number } {
    const now = Date.now();
    const existing = this.rateBuckets.get(key);

    if (!existing || now > existing.resetAt) {
      this.rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      this.persistToDisk();
      return { allowed: true, retryAfterSec: 0 };
    }

    if (existing.count >= maxAttempts) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000),
      );
      return { allowed: false, retryAfterSec };
    }

    existing.count += 1;
    this.persistToDisk();
    return { allowed: true, retryAfterSec: 0 };
  }

  public revokeJwtToken(token: string, ttlMs: number = 12 * 3600 * 1000): void {
    if (!token) return;
    const tokenHash = this.hashValue(token);
    this.revokedTokenHashes.set(tokenHash, Date.now() + ttlMs);
    this.persistToDisk();
  }

  public isJwtTokenRevoked(token: string): boolean {
    if (!token) return false;
    const tokenHash = this.hashValue(token);
    const exp = this.revokedTokenHashes.get(tokenHash);
    if (!exp) return false;
    if (Date.now() > exp) {
      this.revokedTokenHashes.delete(tokenHash);
      return false;
    }
    return true;
  }
}
