import { Card } from "@/shared/components/ui/card";
import { MapPin, Share2, Phone, ChevronRight, User, Copy, Check, CircleAlert } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { ContactTypes } from "../../../contacts/DTOs/ContactProps";
import type { Site } from "../../DTOs/SiteProps.ts";
import React, { useState } from "react";
import { SITE_STATUS } from "@/shared/constants/appEnums";
import { ACCESS_LEVEL_BADGE, ACCESS_LEVEL_LABEL } from "../../../subscription/utils/accessLevel";

// Status pill — one entry per status value, defined once.
const STATUS_PILL: Record<string, { bg: string; text: string; dot: string }> = {
  [SITE_STATUS.YET_TO_START]: { bg: "bg-yellow-50",  text: "text-yellow-600", dot: "bg-yellow-400" },
  [SITE_STATUS.WORKING]:      { bg: "bg-green-100",  text: "text-green-700",  dot: "bg-green-500"  },
  [SITE_STATUS.HOLD]:         { bg: "bg-orange-50",  text: "text-orange-600", dot: "bg-orange-400" },
  [SITE_STATUS.COMPLETED]:    { bg: "bg-blue-50",    text: "text-blue-600",   dot: "bg-blue-400"   },
};

const socialApps = [
  { label: "WhatsApp",  url: "https://web.whatsapp.com",  icon: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/whatsapp.svg",  bg: "#25D366" },
  { label: "Gmail",     url: "https://mail.google.com",   icon: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/gmail.svg",     bg: "#C5221F" },
  { label: "Instagram", url: "https://www.instagram.com", icon: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/instagram.svg", bg: "#E1306C" },
  { label: "LinkedIn",  url: "https://www.linkedin.com",  icon: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/linkedin.svg",  bg: "#0A66C2" },
  { label: "Facebook",  url: "https://www.facebook.com",  icon: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/facebook.svg",  bg: "#1877F2" },
  { label: "Telegram",  url: "https://web.telegram.org",  icon: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/telegram.svg",  bg: "#26A5E4" },
];

const SiteCard = (props: { site: Site; index?: number; locked?: boolean }) => {
  const { index = 0, locked = false } = props;
  const [shareOpen, setShareOpen] = useState(false);
  const [copyLabel, setCopyLabel] = useState<"Copy" | "Copied">("Copy");

  const statusPill = STATUS_PILL[props.site.status] ?? null;

  const phoneNumber = props.site.contact?.contactDetails?.find(
    (item) => item.contactType === ContactTypes.PHONE,
  )?.value;

  const googleLocation = props.site.googleLocation;

  const sqGrey: React.CSSProperties = {
    width: 32,
    height: 32,
    borderRadius: 8,
    background: "#f0f0f0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  };

  const buildShareMessage = () => {
    const supervisorLines = (props.site.supervisors ?? []).map(
      s => `${s.role?.name || 'Supervisor'}: ${s.name}${s.phone ? ` - ${s.phone}` : ''}`,
    );
    return [
      `Site: ${props.site.name}`,
      ...supervisorLines,
      `Location: ${googleLocation}`,
    ].join('\n');
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!googleLocation) return;
    navigator.clipboard.writeText(buildShareMessage());
    setShareOpen(true);
  };

  const handleCopyLink = () => {
    if (!googleLocation) return;
    navigator.clipboard.writeText(buildShareMessage());
    setCopyLabel("Copied");
  };

  return (
    <>
      <Card
        className={`w-full overflow-hidden animate-in fade-in-0 slide-in-from-bottom-2 fill-mode-both ${
          locked
            ? "opacity-[0.55] cursor-not-allowed"
            : "cursor-pointer hover:shadow-sm hover:bg-background transition-[background-color,box-shadow] duration-200 ease-in-out"
        }`}
        style={{ animationDelay: `${Math.min(index, 5) * 40}ms` }}
        aria-disabled={locked || undefined}
      >

        {/* Top Row */}
        <div className="flex items-center justify-between px-3">
          <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
            <div style={sqGrey} className="shrink-0">
              <MapPin className="h-4 w-4" style={{ color: "var(--primary)" }} />
            </div>
            <span className="text-lg font-semibold text-foreground truncate">
              {props.site.name}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* "No Access" badge when locked, otherwise the status pill */}
            {locked ? (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium shrink-0 border ${ACCESS_LEVEL_BADGE.Archived.bg} ${ACCESS_LEVEL_BADGE.Archived.text} ${ACCESS_LEVEL_BADGE.Archived.border}`}
              >
                {ACCESS_LEVEL_LABEL.Archived}
              </span>
            ) : (
              statusPill && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium shrink-0 ${statusPill.bg} ${statusPill.text}`}
                >
                  <span className={`w-2 h-2 rounded-full shrink-0 ${statusPill.dot}`} />
                  {props.site.status}
                </span>
              )
            )}

            {/* Share Button — disabled when locked */}
            <div onClick={locked ? undefined : handleShare}>
              {locked ? (
                <span style={{ ...sqGrey, cursor: "not-allowed" }}>
                  <Share2 className="h-4 w-4" style={{ color: "var(--secondary)" }} />
                </span>
              ) : googleLocation ? (
                <div style={{ ...sqGrey, cursor: "pointer" }} title="Share location">
                  <Share2 className="h-4 w-4" style={{ color: "var(--secondary)" }} />
                </div>
              ) : (
                <span style={{ ...sqGrey, opacity: 0.4, cursor: "not-allowed" }}>
                  <Share2 className="h-4 w-4" style={{ color: "var(--secondary)" }} />
                </span>
              )}
            </div>
          </div>
        </div>

        <hr className="border-border mx-3 py-0" />

        {/* Bottom Row */}
        <div className="flex items-center justify-between px-3">
          <div className="flex items-center gap-2">
            <div style={sqGrey}>
              <User className="h-4 w-4" style={{ color: "var(--secondary)" }} />
            </div>
            <span className="text-sm" style={{ color: "var(--gray-color)" }}>
              {props.site.contact?.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Unpaid badge — shown even when locked (a locked+unpaid site keeps both badges) */}
            {props.site.isPaidForCurrentMonth === false && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-red-50 text-red-600 border border-red-200 shrink-0">
                <CircleAlert className="w-4 h-4" />
                Unpaid
              </span>
            )}

            {/* Phone — disabled when locked */}
            <div onClick={(e: React.MouseEvent) => e.stopPropagation()}>
              {phoneNumber && !locked ? (
                <a
                  href={`tel:${phoneNumber}`}
                  style={{ ...sqGrey, cursor: "pointer" }}
                  title={phoneNumber}
                >
                  <Phone className="h-4 w-4" style={{ color: "var(--secondary)" }} />
                </a>
              ) : (
                <span style={{ ...sqGrey, cursor: locked ? "not-allowed" : "default", opacity: locked ? undefined : 0.4 }}>
                  <Phone className="h-4 w-4" style={{ color: "var(--secondary)" }} />
                </span>
              )}
            </div>

            {/* ChevronRight */}
            <ChevronRight className="h-4 w-4" style={{ color: "#888" }} />
          </div>
        </div>

      </Card>

      {/* Share Dialog */}
      <Dialog
        open={shareOpen}
        onOpenChange={(val) => {
          setShareOpen(val);
          if (!val) setCopyLabel("Copy");
        }}
      >
        <DialogContent className="max-w-sm" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle>Share Link</DialogTitle>
          </DialogHeader>

          {/* Social Icons */}
          <div className="grid grid-cols-3 gap-4 place-items-center py-2">
            {socialApps.map((app) => (
              <div
                key={app.label}
                className="cursor-pointer"
                onClick={() => window.open(app.url, "_blank")}
              >
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{ background: app.bg }}
                >
                  <img src={app.icon} alt={app.label} className="w-6 h-6 invert" />
                </div>
              </div>
            ))}
          </div>

          {/* Message preview + Copy */}
          <div className="flex justify-center mt-2">
            <div className="border px-3 py-2 text-sm text-muted-foreground max-w-[180px] truncate">
              {`Site: ${props.site.name}`}
            </div>
            <div
              className="border px-3 py-2 text-sm cursor-pointer flex items-center gap-1.5 hover:bg-muted transition-colors"
              onClick={handleCopyLink}
            >
              {copyLabel === "Copied"
                ? <><Check className="h-3.5 w-3.5" />Copied</>
                : <><Copy className="h-3.5 w-3.5" />Copy</>
              }
            </div>
          </div>

        </DialogContent>
      </Dialog>
    </>
  );
};

export { SiteCard };
