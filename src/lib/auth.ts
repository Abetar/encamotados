import 'server-only';
import { getServerSession, type NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { PrismaAdapter } from '@next-auth/prisma-adapter';
import { db } from './db';
import { authLogger } from './security-log';
export const configured = Boolean(process.env.DATABASE_URL && process.env.NEXTAUTH_SECRET && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const authOptions: NextAuthOptions = {
  debug: false, logger: authLogger,
  // The generated client has the adapter's unchanged OAuth models. Its custom
  // output path gives TypeScript a separate PrismaClient identity from the adapter.
  adapter: PrismaAdapter(db as unknown as Parameters<typeof PrismaAdapter>[0]),
  providers: configured ? [GoogleProvider({ clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! })] : [],
  session: { strategy: 'database', maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: '/acceso', error: '/acceso' },
  callbacks: { async session({ session, user }) { if (session.user) session.user.id = user.id; return session; } },
};
export const getSession = () => configured ? getServerSession(authOptions) : Promise.resolve(null);
