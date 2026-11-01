export default function MasterLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Master Data</h1>
      </div>
      {children}
    </div>
  );
}
