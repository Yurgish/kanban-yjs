// Public API of @ui: domain-free visual components (shadcn/ui, copied into
// ./components). Other layers import only from here, never "@ui/...".
export { cn } from "cn";
export { Avatar } from "./components/avatar.tsx";
export { Button, buttonVariants } from "./components/button.tsx";
export {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./components/dialog.tsx";
export { Input } from "./components/input.tsx";
export { Textarea } from "./components/textarea.tsx";
