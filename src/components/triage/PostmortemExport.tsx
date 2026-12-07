import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useWorkspace } from "./WorkspaceContext";
import { canvasPostmortem } from "@/lib/postmortem";

export function PostmortemExport() {
  const [open, setOpen] = useState(false);
  const { activeCanvas, chats } = useWorkspace();
  const markdown = open ? canvasPostmortem(activeCanvas, chats) : "";
  const download = () => {
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activeCanvas.id}-postmortem.md`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="rounded-full"
        title="Export postmortem"
        onClick={() => setOpen(true)}
      >
        <FileText />
        Postmortem
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-3xl bg-card">
          <DialogTitle>Postmortem draft</DialogTitle>
          <DialogDescription>{activeCanvas.name} · review before sharing</DialogDescription>
          <div className="markdown-body max-h-[60vh] min-w-0 overflow-auto border-y border-border py-4">
            <ReactMarkdown>{markdown}</ReactMarkdown>
          </div>
          <Button onClick={download}>
            <Download />
            Download Markdown
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
