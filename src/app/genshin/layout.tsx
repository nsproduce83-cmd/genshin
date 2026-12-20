import "./genshin.css";

export default function GenshinLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="g-theme">
      <div className="g-sky-backdrop" aria-hidden="true">
        <div className="g-sky-orb g-sky-orb--1" />
        <div className="g-sky-orb g-sky-orb--2" />
        <div className="g-sky-orb g-sky-orb--3" />
        <div className="g-sky-stars" />
      </div>
      {children}
    </div>
  );
}
