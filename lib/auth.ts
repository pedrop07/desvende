import { NextAuthOptions } from 'next-auth';
import GithubProvider from 'next-auth/providers/github';
import { getDb } from './db';

export const authOptions: NextAuthOptions = {
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID || '',
      clientSecret: process.env.GITHUB_SECRET || '',
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (!user.email || !account?.providerAccountId) {
        return false;
      }

      const db = getDb();
      try {
        // Check if user exists
        const existing = db
          .prepare('SELECT id FROM users WHERE github_id = ?')
          .get(account.providerAccountId);

        if (!existing) {
          // Create new user
          db.prepare(
            'INSERT INTO users (github_id, username) VALUES (?, ?)'
          ).run(account.providerAccountId, user.name || user.email.split('@')[0]);
        }

        return true;
      } catch (error) {
        console.error('Auth signin error:', error);
        return false;
      }
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.sub;
      }
      return session;
    },
  },
  pages: {
    signIn: '/signin',
  },
};
