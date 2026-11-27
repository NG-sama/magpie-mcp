import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { PixelSegmented, PxlKitSurfaceProvider } from "@pxlkit/ui-kit";
import { Gallery } from "./Gallery";
import VerifyCodeScreen from "./runs/run-07";
import "./preview.css";

/** The screen asks its parent to check the code. This fake check waits, then accepts 123456 only. */
function AgentScreen() {
  const [done, setDone] = useState(false);
  return (
    <>
      <p className="mx-auto max-w-xl px-4 pt-4 text-center text-sm opacity-80">
        An agent wrote this screen in run 7 through the magpie tools. The code is unchanged. The check is fake: <b>123456</b> passes, any other code fails.
      </p>
      {done ? (
        <p className="p-12 text-center">
          Code accepted. <button type="button" className="underline" onClick={() => setDone(false)}>Start again</button>
        </p>
      ) : (
        <VerifyCodeScreen
          verifyCode={(code) => new Promise((resolve) => setTimeout(() => resolve(code === "123456"), 1500))}
          onVerified={() => setDone(true)}
        />
      )}
    </>
  );
}

function App() {
  const [view, setView] = useState("agent");
  const [surface, setSurface] = useState<"pixel" | "linear">("pixel");
  return (
    <PxlKitSurfaceProvider surface={surface}>
      <header className="flex flex-wrap items-end justify-center gap-4 p-4">
        <PixelSegmented label="View" value={view} onChange={setView} options={[{ value: "agent", label: "Agent screen" }, { value: "gallery", label: "Components" }]} />
        <PixelSegmented label="Style of the components tab" value={surface} onChange={(v) => setSurface(v as "pixel" | "linear")} options={[{ value: "pixel", label: "Pixel" }, { value: "linear", label: "Linear" }]} />
      </header>
      {view === "agent" ? <AgentScreen /> : <Gallery />}
      <footer className="p-6 text-center text-sm opacity-80">
        Components from <a className="underline" href="https://pxlkit.xyz">Pxlkit</a> (MIT code). Powered by Pxlkit. This project is not endorsed by Pxlkit.
      </footer>
    </PxlKitSurfaceProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
