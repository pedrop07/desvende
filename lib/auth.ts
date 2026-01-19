import { NextAuthOptions } from 'next-auth';
import GithubProvider from 'next-auth/providers/github';
import { getDb, User } from './db';

export const authOptions: NextAuthOptions = {
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID || '',
      clientSecret: process.env.GITHUB_SECRET || '',
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      // Only require providerAccountId - email can be private on GitHub
      if (!account?.providerAccountId) {
        return false;
      }

      const db = getDb();
      try {
        // Check if user exists
        const existing = db
          .prepare('SELECT id FROM users WHERE github_id = ?')
          .get(account.providerAccountId);

        if (!existing) {
          // Create new user - use name, or email prefix, or GitHub ID as fallback
          const username = user.name ||
            (user.email ? user.email.split('@')[0] : `user_${account.providerAccountId}`);

          db.prepare(
            'INSERT INTO users (github_id, username) VALUES (?, ?)'
          ).run(account.providerAccountId, username);
        }

        return true;
      } catch (error) {
        console.error('Auth signin error:', error);
        return false;
      }
    },
    async jwt({ token, account }) {
      // On initial sign-in, look up the database user ID and add it to the token
      if (account?.providerAccountId) {
        const db = getDb();
        const dbUser = db
          .prepare('SELECT id FROM users WHERE github_id = ?')
          .get(account.providerAccountId) as User | undefined;

        if (dbUser) {
          token.dbUserId = dbUser.id;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.dbUserId) {
        // Use the database user ID, not the GitHub provider ID
        (session.user as any).id = token.dbUserId;
      }
      return session;
    },
  },
  pages: {
    signIn: '/signin',
  },
};
