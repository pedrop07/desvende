'use client';

import { signIn } from 'next-auth/react';
import { Github } from 'lucide-react';

export default function SignIn() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-900 px-4">
      <div className="space-y-8 text-center">
        <h1 className="text-4xl font-bold text-white">DESVENDE</h1>
        <p className="text-lg text-indigo-100">
          Sign in to save your stats and compete on leaderboards
        </p>

        <button
          onClick={() => signIn('github', { callbackUrl: '/' })}
          className="inline-flex items-center gap-3 rounded-lg bg-white px-6 py-3 font-semibold text-gray-900 hover:bg-gray-100 transition"
        >
          <Github size={20} />
          Sign in with GitHub
        </button>

        <p className="text-sm text-indigo-200">
          or{' '}
          <a
            href="/"
            className="font-semibold text-white hover:underline"
          >
            play without signing in
          </a>
        </p>
      </div>
    </div>
  );
}
