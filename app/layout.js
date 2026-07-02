import "./globals.css";

export const metadata = { title: "당근 소식 관리" };

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
