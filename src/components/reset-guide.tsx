import { PrinterPicture } from "@/components/printer-picture";
import type { Product } from "@/lib/catalog";

const steps = [
  {
    title: "Confirm the printer and warning",
    description: (model: string) => `Check the label on your printer: it must say Epson ${model}. Note the exact maintenance message before proceeding.`,
    artwork: "model",
  },
  {
    title: "Check the program and instructions",
    description: (model: string) => `Use only a trusted adjustment utility whose supplied documentation explicitly supports Epson ${model}. Confirm its system requirements; never disable security software to run an unknown file.`,
    artwork: "program",
  },
  {
    title: "Connect and select the printer",
    description: () => "Connect the printer using a method supported by its instructions. In the utility, select the confirmed model and the correct connection only where its documentation directs.",
    artwork: "connection",
  },
  {
    title: "Review the maintenance counter",
    description: () => "If the documented utility offers a waste-ink counter function, open it and review the displayed counter. Menu names and options differ between programs; do not guess if the screen does not match.",
    artwork: "counter",
  },
  {
    title: "Service the printer before any reset",
    description: () => "A counter reset does not clean or replace an ink pad. Have the pad inspected and serviced as needed, and proceed with a reset only when the model-specific instructions confirm it is appropriate.",
    artwork: "caution",
  },
  {
    title: "Finish and check the result",
    description: () => "Follow the supplied program's finish and restart prompts, if any. Check the printer again; if the warning remains or ink is leaking, stop and arrange qualified service.",
    artwork: "finish",
  },
] as const;

function StepArtwork({ model, series, artwork }: { model: string; series: Product["series"]; artwork: (typeof steps)[number]["artwork"] }) {
  const description = `Original illustrative diagram for the Epson ${model} reset guide: ${artwork}. Screens shown are generic examples.`;

  if (artwork === "model") {
    return (
      <div className="reset-guide-art">
        <PrinterPicture model={model} series={series} />
      </div>
    );
  }

  return (
    <svg className="reset-guide-art reset-guide-screen" viewBox="0 0 240 120" role="img" aria-label={description} xmlns="http://www.w3.org/2000/svg">
      <rect x="12" y="8" width="216" height="104" rx="7" fill="#fff" stroke="#d8dadd" />
      <path d="M19 8h202a7 7 0 0 1 7 7v18H12V15a7 7 0 0 1 7-7Z" fill="#333" />
      <circle cx="24" cy="20" r="3" fill="#e58c92" />
      <circle cx="34" cy="20" r="3" fill="#e8c677" />
      <circle cx="44" cy="20" r="3" fill="#85b99a" />
      <text x="57" y="23" fill="#fff" fontSize="7" fontWeight="700">ADJUSTMENT UTILITY · EXAMPLE</text>
      <rect x="165" y="39" width="53" height="15" rx="7" fill="#f8e8e9" />
      <text x="191.5" y="49" textAnchor="middle" fill="#a51d26" fontSize="7" fontWeight="700">{model}</text>
      {artwork === "program" && (
        <>
          <text x="24" y="51" fill="#555" fontSize="8" fontWeight="700">Compatibility</text>
          <rect x="23" y="58" width="194" height="27" rx="3" fill="#f7f7f7" stroke="#e5e5e5" />
          <text x="31" y="70" fill="#777" fontSize="7">Selected printer</text>
          <text x="31" y="80" fill="#333" fontSize="8" fontWeight="700">Epson {model}</text>
          <path d="m194 68 4 4 7-8" fill="none" stroke="#39845c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="24" y="100" fill="#777" fontSize="7">Confirm support in the supplied documentation</text>
        </>
      )}
      {artwork === "connection" && (
        <>
          <text x="24" y="51" fill="#555" fontSize="8" fontWeight="700">Printer selection</text>
          <text x="24" y="67" fill="#777" fontSize="7">Model</text>
          <rect x="72" y="56" width="145" height="16" rx="3" fill="#fff" stroke="#cfd2d5" />
          <text x="79" y="67" fill="#333" fontSize="8">Epson {model}</text>
          <text x="24" y="91" fill="#777" fontSize="7">Connection</text>
          <rect x="72" y="80" width="145" height="16" rx="3" fill="#fff" stroke="#cfd2d5" />
          <text x="79" y="91" fill="#666" fontSize="7">Choose as documented</text>
        </>
      )}
      {artwork === "counter" && (
        <>
          <text x="24" y="51" fill="#555" fontSize="8" fontWeight="700">Maintenance options · example</text>
          <rect x="24" y="59" width="192" height="16" rx="3" fill="#f8e8e9" stroke="#ebc5c8" />
          <rect x="31" y="64" width="7" height="7" rx="1" fill="#a51d26" />
          <path d="m33 67 2 2 3-4" fill="none" stroke="#fff" strokeWidth="1" />
          <text x="45" y="70" fill="#444" fontSize="7">Waste-ink counter (if documented)</text>
          <rect x="24" y="80" width="192" height="16" rx="3" fill="#f7f7f7" stroke="#e5e5e5" />
          <text x="31" y="91" fill="#666" fontSize="7">Review status before taking action</text>
        </>
      )}
      {artwork === "caution" && (
        <>
          <rect x="24" y="47" width="192" height="43" rx="4" fill="#fff8eb" stroke="#edce94" />
          <path d="m39 57 9 17H30z" fill="#d18a24" />
          <path d="M39 62v5m0 3v.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          <text x="56" y="62" fill="#694e21" fontSize="7" fontWeight="700">Counter is not the physical ink pad</text>
          <text x="56" y="73" fill="#694e21" fontSize="7">Arrange inspection and service first.</text>
          <text x="56" y="83" fill="#694e21" fontSize="7">Proceed only when model instructions allow.</text>
          <text x="24" y="102" fill="#777" fontSize="7">Illustrative warning — utility screens vary</text>
        </>
      )}
      {artwork === "finish" && (
        <>
          <circle cx="47" cy="68" r="17" fill="#eaf5ee" />
          <path d="m39 68 6 6 11-13" fill="none" stroke="#39845c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <text x="74" y="63" fill="#333" fontSize="8" fontWeight="700">Follow the documented finish prompts</text>
          <text x="74" y="76" fill="#666" fontSize="7">Restart only if the instructions request it</text>
          <text x="24" y="101" fill="#777" fontSize="7">Recheck the printer; seek service if needed</text>
        </>
      )}
    </svg>
  );
}

export function ResetGuide({ model, series }: { model: string; series: Product["series"] }) {
  return (
    <section className="detail-card reset-guide" id="reset-guide">
      <p className="eyebrow">Illustrated model guide</p>
      <h2>Before resetting an Epson {model}</h2>
      <p className="reset-guide-intro">These original diagrams show a cautious, general workflow for Epson {model}. They are not screenshots of the adjustment software: screens, labels, compatibility, and procedures vary by model and program version.</p>
      <ol className="reset-guide-grid">
        {steps.map((step, index) => (
          <li className="reset-guide-step" key={step.artwork}>
            <StepArtwork model={model} series={series} artwork={step.artwork} />
            <div className="reset-guide-copy">
              <span className="reset-guide-number">STEP {String(index + 1).padStart(2, "0")}</span>
              <h3>{step.title}</h3>
              <p>{step.description(model)}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="notice-box">If your utility or printer prompts differ from its supplied model-specific instructions, stop rather than guessing. A software counter reset never replaces physical inspection or servicing of the waste-ink pad.</p>
    </section>
  );
}
