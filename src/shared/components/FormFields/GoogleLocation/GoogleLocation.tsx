import { MapPin } from "lucide-react";
import { FormInput } from "../../FormInput/FormInput";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import type { GoogleLocationProps } from "./DTOs";
import { useLanguage } from "@/shared/hooks/useLanguageContext";

const GoogleLocation = (props: GoogleLocationProps) => {
  const { t } = useLanguage();
  const { errorMessage, inputValue, setInputValue, classNames = "", placeholder, required = false, disabled } = props;

  return (
    <div className={classNames}>
      {/* Row 1: Label left · Get Location right */}
      <div className="flex items-center justify-between mb-1">
        <Label className="text-base font-medium text-black flex items-center gap-0.5">
          {t("Google Location")}
          {required && <span className="text-red-500">*</span>}
        </Label>
        <div className="flex items-center gap-1.5">
          <MapPin className="w-5 h-5 text-muted-foreground" />
          <a
            href="https://www.google.com/maps"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-primary hover:underline"
          >
            {t("Get Location")}
          </a>
        </div>
      </div>

      {/* Row 2: Helper text */}
      <p className="text-sm text-muted-foreground mb-2">
        {t("(Select exact location on Maps, copy it, then paste here.)")}
      </p>

      {/* Row 3: Textarea · Row 4: Validation error (via FormInput) */}
      <FormInput errorMessage={errorMessage}>
        <Textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={placeholder || t("Enter google location")}
          disabled={disabled}
          required={required}
          className="w-full disabled:opacity-75 disabled:bg-gray-100 dark:disabled:bg-neutral-800"
          style={{ fontFamily: 'Outfit, sans-serif', fontSize: 'var(--font-sm)' }}
        />
      </FormInput>
    </div>
  );
};

export { GoogleLocation };
