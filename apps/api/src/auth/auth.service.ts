import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Address, SessionDto } from '@verichain-nexus/types';
import { createHash, randomBytes } from 'crypto';
import { and, eq, gt, lt } from 'drizzle-orm';
import { getAddress, type Hex } from 'viem';
import { generateSiweNonce, parseSiweMessage, validateSiweMessage } from 'viem/siwe';
import { DATABASE, schema, type Database } from '../database/database';

export interface AuthOptions {
  domains: string[];
  chainId: number;
  sessionTtlMs: number;
}

export type SignatureVerifier = (args: { address: Address; message: string; signature: Hex }) => Promise<boolean>;

export const AUTH_OPTIONS = Symbol('AUTH_OPTIONS');
export const SIGNATURE_VERIFIER = Symbol('SIGNATURE_VERIFIER');

const NONCE_TTL_MS = 10 * 60 * 1000;

export interface IssuedSession extends SessionDto {
  token: string;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(SIGNATURE_VERIFIER) private readonly verifySignature: SignatureVerifier,
    @Inject(AUTH_OPTIONS) private readonly options: AuthOptions,
  ) {}

  async createNonce(): Promise<string> {
    const now = new Date();
    await this.db.delete(schema.authNonces).where(lt(schema.authNonces.expiresAt, now));

    const nonce = generateSiweNonce();
    await this.db
      .insert(schema.authNonces)
      .values({ nonce, expiresAt: new Date(now.getTime() + NONCE_TTL_MS) });
    return nonce;
  }

  async signIn(message: string, signature: Hex): Promise<IssuedSession> {
    const fields = parseSiweMessage(message);
    const { address, nonce, domain } = fields;
    if (!address || !nonce || !domain) throw new UnauthorizedException('Malformed sign-in message');
    if (!this.options.domains.includes(domain)) throw new UnauthorizedException(`Unexpected domain ${domain}`);
    if (fields.chainId !== this.options.chainId) throw new UnauthorizedException('Wrong chain');
    if (!validateSiweMessage({ message: fields, domain, time: new Date() })) {
      throw new UnauthorizedException('Sign-in message is expired or not yet valid');
    }
    if (!(await this.verifySignature({ address, message, signature }))) {
      throw new UnauthorizedException('Signature does not match the address');
    }

    const [consumed] = await this.db
      .delete(schema.authNonces)
      .where(and(eq(schema.authNonces.nonce, nonce), gt(schema.authNonces.expiresAt, new Date())))
      .returning();
    if (!consumed) throw new UnauthorizedException('Nonce is unknown, expired or already used');

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + this.options.sessionTtlMs);
    await this.db.insert(schema.sessions).values({
      tokenHash: hashToken(token),
      address: address.toLowerCase(),
      expiresAt,
    });

    return { token, address: getAddress(address), expiresAt: expiresAt.toISOString() };
  }

  async resolve(token: string): Promise<SessionDto | null> {
    const [session] = await this.db
      .select()
      .from(schema.sessions)
      .where(and(eq(schema.sessions.tokenHash, hashToken(token)), gt(schema.sessions.expiresAt, new Date())));
    if (!session) return null;
    return { address: getAddress(session.address), expiresAt: session.expiresAt.toISOString() };
  }

  async revoke(token: string) {
    await this.db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, hashToken(token)));
  }
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
