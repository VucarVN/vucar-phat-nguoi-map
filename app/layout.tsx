import type React from "react"
import type { Metadata } from "next"
import Script from "next/script"
import "./globals.css"
import { Suspense } from "react"

export const metadata: Metadata = {
  title: "Bản đồ điểm nóng vi phạm giao thông",
  description: "Ứng dụng hiển thị các điểm nóng vi phạm giao thông tại Việt Nam",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="vi">
      <body className="font-sans antialiased">
        <Script
          defer
          data-domain="phatnguoi.vucar.vn"
          src="https://plausible.vucar.vn/js/script.js"
          strategy="afterInteractive"
        />
        <Suspense fallback={null}>{children}</Suspense>
      </body>
    </html>
  )
}
