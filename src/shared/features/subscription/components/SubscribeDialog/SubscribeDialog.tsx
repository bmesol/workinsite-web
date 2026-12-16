import { Info, Smartphone } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { useLanguage } from "@/shared/hooks/useLanguageContext";

// ── Content for each variant ──────────────────────────────────────────────────

type DialogContent = {
  title: string;
  intro: string;
  steps: readonly string[];
  note: string | null;
};

const SIGN_OUT_CALLOUT =
  "Logging in on your phone signs you out here. Log in again on the web after you pay.";

const DIALOG_CONTENT: Record<"subscribe" | "addons", DialogContent> = {
  subscribe: {
    title: "Subscribe from the Android App",
    intro:
      "To keep things secure, payments are done only in the WorkInSite Android app.",
    steps: [
      "Open the WorkInSite app on your Android phone and log in.",
      "Go to Site List and tap Subscribe on the unpaid site.",
      "Choose your plan and complete the payment.",
      "Come back to the web and log in again. Your site will show as Paid.",
    ],
    note: null,
  },
  addons: {
    title: "Buy Add-ons from the Android App",
    intro:
      "Add-ons are purchased only in the WorkInSite Android app. The extra storage or GPS hits will be added to this site's limits.",
    steps: [
      "Open the WorkInSite app on your Android phone and log in.",
      "Open the site and tap Add-ons.",
      "Choose Storage add-ons or GPS top-up, set the quantity with + and -, then tap Continue to payment.",
      "Come back to the web and log in again. Your new limits will show in Plan usage.",
    ],
    note: "Storage add-ons are pro-rated for the rest of this billing cycle, then renew with it. GPS top-ups are one-time; unused hits carry forward.",
  },
};

// ── Component ─────────────────────────────────────────────────────────────────

interface SubscribeDialogProps {
  open: boolean;
  onClose: () => void;
  variant?: "subscribe" | "addons";
}

const SubscribeDialog = ({
  open,
  onClose,
  variant = "subscribe",
}: SubscribeDialogProps) => {
  const { t } = useLanguage();
  const content = DIALOG_CONTENT[variant];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm flex flex-col max-h-[calc(100dvh-2rem)] p-4 sm:p-5 gap-0">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <span className="w-11 h-11 rounded-xl bg-yellow-50 border border-yellow-200 flex items-center justify-center shrink-0">
              <Smartphone className="w-6 h-6 text-amber-900" />
            </span>
            {t(content.title)}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-3 mt-3">
          <p className="text-sm text-gray-600 leading-relaxed">
            {t(content.intro)}
          </p>
          <div className="flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5">
            <Info className="w-[18px] h-[18px] text-amber-800 shrink-0 mt-0.5" />
            <p className="text-[15px] text-amber-800">{t(SIGN_OUT_CALLOUT)}</p>
          </div>
          <div
            className="rounded-xl border p-4 flex flex-col gap-3"
            style={{ borderColor: "var(--primary)", background: "var(--primary)14" }}
          >
            {content.steps.map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-semibold text-sm text-gray-900"
                  style={{ backgroundColor: "var(--primary)" }}
                >
                  {i + 1}
                </span>
                <p className="text-sm text-gray-700 pt-0.5">{t(step)}</p>
              </div>
            ))}
          </div>
          {content.note && (
            <p className="text-sm text-gray-500 leading-relaxed">
              {t(content.note)}
            </p>
          )}
        </div>

        <div className="shrink-0 mt-4">
          <button
            onClick={onClose}
            className="w-full h-11 rounded-xl font-semibold text-white text-sm"
            style={{ backgroundColor: "var(--primary)" }}
          >
            {t("Got it")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export { SubscribeDialog };
