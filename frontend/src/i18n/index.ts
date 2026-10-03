import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import ar from "./locales/ar.json";
import en from "./locales/en.json";

const savedLang = localStorage.getItem("app_lang");

i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: savedLang || "ar",
  fallbackLng: "ar",
  interpolation: {
    escapeValue: false,
  },
});

i18n.on("languageChanged", (lng) => {
  document.documentElement.lang = lng;
  document.documentElement.dir = lng === "ar" ? "rtl" : "ltr";
  localStorage.setItem("app_lang", lng);
});

if (!savedLang || savedLang === "ar") {
  document.documentElement.lang = "ar";
  document.documentElement.dir = "rtl";
} else {
  document.documentElement.lang = "en";
  document.documentElement.dir = "ltr";
}

export default i18n;
