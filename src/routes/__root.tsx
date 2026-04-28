import { Outlet, createRootRoute, HeadContent, Scripts, useLocation } from "@tanstack/react-router";
import appCss from "../styles.css?url";
import { AuthProvider } from "@/lib/auth";
import { Header } from "@/components/Header";
import { Toaster } from "@/components/ui/sonner";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ReliefNet AI — Community Intelligence" },
      { name: "description", content: "AI-powered platform that listens to your community: report issues, get instant Gemini analysis, and dispatch volunteers in real time." },
      { property: "og:title", content: "ReliefNet AI — Community Intelligence" },
      { name: "twitter:title", content: "ReliefNet AI — Community Intelligence" },
      { property: "og:description", content: "AI-powered platform that listens to your community: report issues, get instant Gemini analysis, and dispatch volunteers in real time." },
      { name: "twitter:description", content: "AI-powered platform that listens to your community: report issues, get instant Gemini analysis, and dispatch volunteers in real time." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/c7038f31-b96a-47f9-a34c-72dbba554ef9/id-preview-579e0429--d22ee716-e834-47d6-8731-16520e5dce19.lovable.app-1777389298660.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/c7038f31-b96a-47f9-a34c-72dbba554ef9/id-preview-579e0429--d22ee716-e834-47d6-8731-16520e5dce19.lovable.app-1777389298660.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center text-center">
      <div>
        <h1 className="text-7xl font-display font-bold text-gradient">404</h1>
        <p className="mt-3 text-muted-foreground">This signal was lost in the crowd.</p>
        <a href="/" className="mt-6 inline-block rounded-lg bg-primary px-4 py-2 text-primary-foreground">Go home</a>
      </div>
    </div>
  ),
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><HeadContent /></head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <AuthProvider>
      <Shell />
      <Toaster richColors theme="dark" position="top-right" />
    </AuthProvider>
  );
}

function Shell() {
  const loc = useLocation();
  const showHeader = loc.pathname !== "/auth";
  return (
    <div className="min-h-screen flex flex-col">
      {showHeader && <Header />}
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
