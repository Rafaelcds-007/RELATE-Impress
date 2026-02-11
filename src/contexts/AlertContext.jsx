import { createContext, useContext, useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const AlertContext = createContext(null);

export function AlertProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  const showAlert = useCallback((msg) => {
    setMessage(String(msg));
    setOpen(true);
  }, []);

  return (
    <AlertContext.Provider value={{ showAlert }}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-emerald-900">RELATE Diz</DialogTitle>
            <DialogDescription asChild>
              <p className="text-sm text-foreground whitespace-pre-wrap pt-2">
                {message}
              </p>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setOpen(false)} className="bg-emerald-600 hover:bg-emerald-700">
              OK
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AlertContext.Provider>
  );
}

export function useAlert() {
  const ctx = useContext(AlertContext);
  if (!ctx) {
    return { showAlert: (msg) => window.alert(msg) };
  }
  return ctx;
}
