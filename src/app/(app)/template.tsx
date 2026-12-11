export default function AuthenticatedTemplate({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="atlas-route-enter min-h-full">{children}</div>;
}
