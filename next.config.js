/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["better-sqlite3", "pdfkit", "pdfjs-dist"]
};

module.exports = nextConfig;
