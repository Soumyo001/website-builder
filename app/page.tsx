import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-editor-bg">
      <h1 className="text-2xl font-semibold">Website Builder</h1>
      <p className="text-sm text-muted-foreground">Project initialised — the editor arrives in Step 2.</p>
      <div className="flex gap-2">
        <Button>Row View</Button>
        <Button variant="outline">Slider View</Button>
        <Button className="bg-navy text-navy-foreground hover:bg-navy/90">SEARCH</Button>
      </div>
    </main>
  );
}