import "./hsr.css";

export default function HsrLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="h-theme">
      <div className="h-cosmos-backdrop" aria-hidden="true">
        <div className="h-cosmos-orb h-cosmos-orb--1" />
        <div className="h-cosmos-orb h-cosmos-orb--2" />
        <div className="h-cosmos-stars" />
      </div>
      {children}
    </div>
  );
}
