import SignedIn from "./signed-in";

// Try It shows nothing until the keys are in browser memory, so it can't be instant from the server.
export const instant = false;

export default function TryLayout({ children }: LayoutProps<"/try">) {
  return <SignedIn>{children}</SignedIn>;
}
