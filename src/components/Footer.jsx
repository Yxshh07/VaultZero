import React from 'react';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-row">
        <div>
          VaultZero — client-side AES-256-GCM encryption. Built by Yash Shinde.
        </div>

        <div className="footer-links">
          <a
            href="https://github.com/Yxshh07/VaultZero"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <a
            href="https://www.linkedin.com/in/yash-shinde-9b143842b"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>
          <a
            href="https://www.instagram.com/_yxsh.07_?stkn=eHo1dXlzemJ6OTE1"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram
          </a>
        </div>
      </div>
    </footer>
  );
}
