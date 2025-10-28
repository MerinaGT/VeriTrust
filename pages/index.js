import Head from 'next/head';
import Link from 'next/link';

// This is our new Home Page
export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen py-2 bg-gray-900 text-white">
      <Head>
        <title>VeriTrust - Digital Assurance</title>
      </Head>

      <main className="flex flex-col items-center justify-center w-full flex-1 px-20 text-center">
        <h1 className="text-6xl font-bold text-blue-400">
          Welcome to VeriTrust
        </h1>

        <p className="mt-3 text-2xl text-gray-300">
          A Unified Platform for Digital Assurance
        </p>

        <div className="mt-12">
          <Link href="/dashboard" legacyBehavior>
            <a className="px-10 py-4 text-xl font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
              Enter Dashboard
            </a>
          </Link>
        </div>
      </main>
    </div>
  );
}

