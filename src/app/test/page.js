"use client";

import { useEffect, useState } from "react";

export default function TestPage() {
  const [status, setStatus] = useState("Testing Firebase connection...");
  const [details, setDetails] = useState({});

  useEffect(() => {
    const testFirebase = async () => {
      try {
        // Test Firebase imports
        const { initializeApp, getApps } = await import("firebase/app");
        const { getAuth } = await import("firebase/auth");
        const { getFirestore } = await import("firebase/firestore");

        setDetails(prev => ({ ...prev, imports: "✅ Firebase imports successful" }));

        // Test environment variables
        const config = {
          apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
          authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
          projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
          storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
          messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
          appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        };

        const missingFields = Object.entries(config)
          .filter(([key, value]) => !value)
          .map(([key]) => key);

        if (missingFields.length > 0) {
          setDetails(prev => ({ ...prev, config: `❌ Missing config: ${missingFields.join(', ')}` }));
          setStatus("❌ Firebase configuration incomplete");
          return;
        }

        setDetails(prev => ({ ...prev, config: "✅ Firebase configuration complete" }));

        // Test Firebase initialization
        const app = !getApps().length ? initializeApp(config) : getApps()[0];
        const auth = getAuth(app);
        const db = getFirestore(app);

        setDetails(prev => ({ ...prev, initialization: "✅ Firebase initialized successfully" }));
        setStatus("✅ Firebase connection successful");

      } catch (error) {
        console.error("Firebase test error:", error);
        setDetails(prev => ({ ...prev, error: `❌ Error: ${error.message}` }));
        setStatus("❌ Firebase connection failed");
      }
    };

    testFirebase();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
        <h1 className="text-2xl font-bold mb-4">Firebase Test</h1>
        <p className="text-gray-600 mb-4">{status}</p>
        <div className="text-left bg-gray-50 p-4 rounded text-sm mb-4">
          <h3 className="font-semibold mb-2">Details:</h3>
          {Object.entries(details).map(([key, value]) => (
            <div key={key} className="mb-1">
              <span className="font-medium">{key}:</span> {value}
            </div>
          ))}
        </div>
        <div className="space-y-2 text-sm text-gray-500">
          <p>Check your browser console for detailed error messages.</p>
          <p>Make sure your Firebase project is properly configured.</p>
        </div>
        <a
          href="/"
          className="inline-block mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Back to Home
        </a>
      </div>
    </div>
  );
}