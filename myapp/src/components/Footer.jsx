import React from 'react';

function Footer() {
  return (
    <footer
      className="w-full flex items-center justify-center shrink-0 bg-slate-950/90 backdrop-blur-md border-t border-slate-800 py-8 md:py-10 px-4 md:px-8 min-h-[88px] md:min-h-[96px]"
    >
      <div className="w-full max-w-7xl flex flex-col items-center justify-center gap-2 text-center text-slate-400 text-sm">
        <span className="text-slate-500 text-xs md:text-sm">
          © {new Date().getFullYear()} · Type fast, race friends.
        </span>
      </div>
    </footer>
  );
}

export default Footer;
