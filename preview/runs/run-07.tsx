// Needs React 18 or 19 and a Tailwind CSS v4 build step.
// In the stylesheet that Tailwind processes, add: @import "@pxlkit/ui-kit/styles.css";
import { useState, type FormEvent } from "react";
import { PixelAlert, PixelButton, PixelOTPInput, PixelProgress } from "@pxlkit/ui-kit";

const CODE_LENGTH = 6;

interface VerifyCodeScreenProps {
  /** Checks the code on the server. Resolves to false for a wrong code and rejects if the check fails. */
  verifyCode: (code: string) => Promise<boolean>;
  /** Called after the server accepts the code. */
  onVerified: () => void;
}

export default function VerifyCodeScreen({ verifyCode, onVerified }: VerifyCodeScreenProps) {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checking || code.length !== CODE_LENGTH) return;

    setChecking(true);
    setError(null);
    try {
      if (await verifyCode(code)) {
        onVerified();
      } else {
        setError("That code is wrong. Check it and try again.");
      }
    } catch {
      setError("We could not check your code. Try again.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-6">
        <PixelProgress
          value={(2 / 3) * 100}
          label="Step 2 of 3"
          showValue={false}
          tone="cyan"
          surface="pixel"
        />

        <h1 className="text-center text-2xl font-bold">Enter your 6-digit code</h1>

        <div className="flex justify-center">
          <PixelOTPInput
            length={CODE_LENGTH}
            variant="numeric"
            value={code}
            onChange={(next) => {
              setCode(next);
              setError(null);
            }}
            disabled={checking}
            autoFocus
            size="md"
            surface="pixel"
          />
        </div>

        {error && <PixelAlert tone="red" label="Not verified" message={error} surface="pixel" />}

        <PixelButton
          type="submit"
          tone="green"
          variant="solid"
          size="lg"
          fullWidth
          loading={checking}
          disabled={code.length !== CODE_LENGTH}
          surface="pixel"
        >
          {checking ? "Checking..." : "Verify code"}
        </PixelButton>
      </form>
    </main>
  );
}
