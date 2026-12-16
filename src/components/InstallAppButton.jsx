import { useEffect, useState } from "react";

function isStandalone() {
  return window.matchMedia?.("(display-mode: standalone)").matches
    || window.navigator.standalone === true;
}

export default function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(isStandalone);
  const [showInstructions, setShowInstructions] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    function handleInstallPrompt(event) {
      event.preventDefault();
      setInstallPrompt(event);
    }

    function handleInstalled() {
      setInstallPrompt(null);
      setInstalled(true);
      setShowInstructions(false);
      setMessage("CyberCase is installed on this device.");
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") setShowInstructions(false);
    }

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function install() {
    setMessage("");
    if (!installPrompt) {
      setShowInstructions(true);
      return;
    }

    try {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (outcome === "accepted") {
        setMessage("Follow your browser's prompt to finish installing CyberCase.");
      } else {
        setMessage("Installation was cancelled. You can try again from this button.");
      }
    } catch {
      setInstallPrompt(null);
      setMessage("Your browser could not open the install prompt. Use the browser menu instructions instead.");
      setShowInstructions(true);
    }
  }

  return (
    <>
      <button
        className="btn install-app-icon-button"
        type="button"
        onClick={install}
        disabled={installed}
        aria-label={installed ? "CyberCase is installed" : "Install CyberCase app"}
        title={installed ? "CyberCase is installed" : "Install app"}
      >
        <span aria-hidden="true">↓</span>
      </button>
      {message && <span className="install-app-status" role="status">{message}</span>}
      {showInstructions && (
        <div className="install-app-backdrop" onClick={() => setShowInstructions(false)}>
          <section
            className="install-app-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-app-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="install-app-close"
              type="button"
              onClick={() => setShowInstructions(false)}
              aria-label="Close install instructions"
            >
              ×
            </button>
            <img className="install-app-icon" src="/icons/cch-icon-192.png" alt="" />
            <h2 id="install-app-title">Install CyberCase</h2>
            <p className="install-app-intro">
              Add the appointment desk to your device for quick access from your home screen or desktop.
            </p>
            <div className="install-app-steps">
              <p><strong>iPhone or iPad:</strong> In Safari, tap Share, then “Add to Home Screen”.</p>
              <p><strong>Android:</strong> In Chrome, tap the menu (⋮), then “Install app” or “Add to Home screen”.</p>
              <p><strong>Desktop:</strong> In Chrome or Edge, select the install icon in the address bar, or choose “Install CyberCase” from the browser menu.</p>
            </div>
            <button
              className="btn primary block"
              type="button"
              onClick={() => setShowInstructions(false)}
            >
              Got it
            </button>
          </section>
        </div>
      )}
    </>
  );
}
