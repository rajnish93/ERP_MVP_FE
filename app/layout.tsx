"use client";

import { PrimeReactProvider } from "primereact/api";
import { Toast } from "primereact/toast";
import { useRef, useEffect } from "react";
import { UserProvider } from "@/lib/contexts/UserContext";
import { setToastRef } from "@/lib/services/toast";
import "./globals.css";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const toast = useRef<Toast>(null);

  useEffect(() => {
    if (toast.current) {
      setToastRef(toast);
    }
  }, []);

  return (
    <html lang="en">
      <head>
        <title>ERP System</title>
        <meta name="description" content="Enterprise Resource Planning System" />
      </head>
      <body>
        <PrimeReactProvider>
          <Toast ref={toast} />
          <UserProvider>
            {children}
          </UserProvider>
        </PrimeReactProvider>
      </body>
    </html>
  );
}

