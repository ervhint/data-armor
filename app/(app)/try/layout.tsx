import TrySteps from "@/components/try-steps";

export default function TryLayout({ children }: LayoutProps<"/try">) {
  return (
    <>
      <TrySteps />
      {children}
    </>
  );
}
