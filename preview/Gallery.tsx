import { useState } from "react";
import {
  PixelButton, PixelCard, PixelInput, PixelModal, PixelProgress, PixelSegmented, PixelSkeleton,
  PixelSparkline, PixelStatCard, PixelStepper, PixelStepperStep, PixelSwitch, PixelTypewriter,
} from "@pxlkit/ui-kit";

/** Sample data for a made-up savings app. */
const TREND = [12, 18, 15, 22, 27, 25, 34].map((y, x) => ({ x, y }));

export function Gallery() {
  const [saved, setSaved] = useState(60);
  const [alerts, setAlerts] = useState(true);
  const [period, setPeriod] = useState("month");
  const [step, setStep] = useState(1);
  const [open, setOpen] = useState(false);
  return (
    <main className="mx-auto grid max-w-4xl gap-4 p-4 md:grid-cols-2">
      <div className="md:col-span-2 text-center text-lg">
        <PixelTypewriter text="Money, made calm." tone="cyan" />
      </div>
      <PixelStatCard label="Saved this month" value="$1,240" trend="+12%" tone="green" />
      <PixelCard title="Weekly trend" description="Made-up data">
        <PixelSparkline data={TREND} tone="cyan" showArea />
      </PixelCard>
      <PixelCard title="Savings goal">
        <div className="flex flex-col gap-4">
          <PixelProgress value={saved} label="Holiday fund" tone="gold" />
          <div className="flex gap-2">
            <PixelButton tone="green" onClick={() => setSaved((v) => Math.min(100, v + 10))}>Add 10%</PixelButton>
            <PixelButton tone="neutral" variant="outline" onClick={() => setSaved(0)}>Reset</PixelButton>
          </div>
        </div>
      </PixelCard>
      <PixelCard title="Settings">
        <div className="flex flex-col gap-4">
          <PixelSwitch label="Payment alerts" checked={alerts} onChange={setAlerts} />
          <PixelSegmented label="Period" value={period} onChange={setPeriod} options={[{ value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "year", label: "Year" }]} />
          <PixelInput label="Nickname" hint="Shown on your card" placeholder="Magpie" />
        </div>
      </PixelCard>
      <PixelCard title="Open an account">
        <div className="flex flex-col gap-4">
          <PixelStepper active={step} onStepClick={setStep} allowNextStepsSelect ariaLabel="Account setup">
            <PixelStepperStep label="Details" />
            <PixelStepperStep label="Verify" />
            <PixelStepperStep label="Done" />
          </PixelStepper>
        </div>
      </PixelCard>
      <PixelCard title="Loading and dialog">
        <div className="flex flex-col gap-4">
          <PixelSkeleton width="100%" height="2rem" />
          <PixelButton tone="purple" onClick={() => setOpen(true)}>Open dialog</PixelButton>
          <PixelModal open={open} title="Confirm transfer" onClose={() => setOpen(false)} footer={<PixelButton onClick={() => setOpen(false)}>Confirm</PixelButton>}>
            Send $50 to the holiday fund?
          </PixelModal>
        </div>
      </PixelCard>
    </main>
  );
}
