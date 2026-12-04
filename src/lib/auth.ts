import 'server-only';
import { getServerSession, type NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { PrismaAdapter } from '@next-auth/prisma-adapter';
import { db } from './db';
export const configured = Boolean(process.env.DATABASE_URL && process.env.NEXTAUTH_SECRET && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(db),
  providers: configured ? [GoogleProvider({ clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! })] : [],
  session: { strategy: 'database', maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: '/acceso', error: '/acceso' },
  callbacks: { async session({ session, user }) { if (session.user) session.user.id = user.id; return session; } },
};
export const getSession = () => configured ? getServerSession(authOptions) : Promise.resolve(null);
