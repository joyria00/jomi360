"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { translateTextToBn } from "@/lib/bn-dictionary";

export type Language = "en" | "bn";

interface Translations {
  nav: {
    home: string;
    about: string;
    marketplace: string;
    advisor: string;
    contact: string;
    signUp: string;
    signIn: string;
    workspace: string;
    toggleLabel: string;
  };
  sidebar: {
    pilot: string;
    marketplaceMap: string;
    requirements: string;
    advisor: string;
    sellerPortal: string;
    enquiries: string;
    admin: string;
    profile: string;
    signOut: string;
    signingOut: string;
    createAccount: string;
    signIn: string;
  };
  hero: {
    badge: string;
    titleStart: string;
    titleHighlight: string;
    subtitle: string;
    explorePlots: string;
    investorAdvisor: string;
    pillarALabel: string;
    pillarATitle: string;
    pillarBLabel: string;
    pillarBTitle: string;
    trustLabel: string;
    trustTitle: string;
  };
  strip: {
    item1: string;
    item2: string;
    item3: string;
    item4: string;
  };
  pillars: {
    eyebrow: string;
    heading: string;
    aBadge: string;
    aTitle: string;
    aDesc: string;
    aCta: string;
    aReq: string;
    bBadge: string;
    bTitle: string;
    bDesc: string;
    bCta: string;
  };
  about: {
    eyebrow: string;
    heading: string;
    desc: string;
    point1Title: string;
    point1Desc: string;
    point2Title: string;
    point2Desc: string;
    point3Title: string;
    point3Desc: string;
  };
  footer: {
    tagline: string;
    colPlatform: string;
    linkMarketplace: string;
    linkAdvisor: string;
    linkRequirements: string;
    linkSeller: string;
    colResources: string;
    linkAbout: string;
    linkEnquiries: string;
    linkProfile: string;
    linkZones: string;
    colContact: string;
    linkEmail: string;
    linkSignIn: string;
    linkRegister: string;
    linkAdmin: string;
    copyright: string;
    privacy: string;
    terms: string;
    disclaimer: string;
    disclaimerText: string;
  };
}

const DICTIONARY: Record<Language, Translations> = {
  en: {
    nav: {
      home: "Home",
      about: "About Us",
      marketplace: "Marketplace",
      advisor: "Advisor",
      contact: "Contact Us",
      signUp: "Sign Up",
      signIn: "Sign in",
      workspace: "Workspace",
      toggleLabel: "Eng",
    },
    sidebar: {
      pilot: "Pilot",
      marketplaceMap: "Marketplace & Map",
      requirements: "Buyer Requirements",
      advisor: "Investment Advisor",
      sellerPortal: "Seller Portal",
      enquiries: "Enquiries Inbox",
      admin: "Admin Review & Audit",
      profile: "Profile & Privacy",
      signOut: "Sign out",
      signingOut: "Signing out...",
      createAccount: "Create account",
      signIn: "Sign in",
    },
    hero: {
      badge: "Dhaka Pilot Zone",
      titleStart: "Land decisions,",
      titleHighlight: "made clearer.",
      subtitle:
        "Buy and sell reviewed land directly without brokers, and spot promising Dhaka locations with AI-powered investor intelligence.",
      explorePlots: "Explore Plots",
      investorAdvisor: "Investor Advisor",
      pillarALabel: "Pillar A",
      pillarATitle: "Verified Land Marketplace",
      pillarBLabel: "Pillar B",
      pillarBTitle: "Investor Intelligence",
      trustLabel: "Trust Standard",
      trustTitle: "Zero Brokers · Direct Contact",
    },
    strip: {
      item1: "Direct Seller Contact",
      item2: "Hard Filters First",
      item3: "Katha · Bigha · Decimal",
      item4: "Explicit Data Provenance",
    },
    pillars: {
      eyebrow: "One Inventory · Two Pillars",
      heading: "Built for buyers, sellers, and investors.",
      aBadge: "Pillar A · Marketplace",
      aTitle: "Reviewed plots, zero brokers",
      aDesc:
        "Only Approved & Active listings appear, matched strictly to your BDT budget, preferred areas, and normalized plot size.",
      aCta: "Open Marketplace",
      aReq: "Set Requirements",
      bBadge: "Pillar B · Investor Intelligence",
      bTitle: "Spot promising areas before you buy",
      bDesc:
        "Compare locations using development signals, affordability, risk, and data confidence—then explore real matching plots inside each area.",
      bCta: "Launch Advisor",
    },
    about: {
      eyebrow: "About Jomi360",
      heading: "Evidence-first land discovery for Dhaka.",
      desc:
        "Jomi360 brings structured listings, layered verification, and transparent location analysis into one platform—without promising legal title certification or guaranteed returns.",
      point1Title: "Layered Review",
      point1Desc:
        "Account, seller authority, property details, and document checks are tracked separately with dates.",
      point2Title: "Local Land Units",
      point2Desc:
        "Enter sizes in Katha, Bigha, Decimal, Sq Ft, or Acre—always normalized for fair comparison.",
      point3Title: "Honest Uncertainty",
      point3Desc:
        "Missing or stale indicators are shown as not scored instead of being hidden behind inflated scores.",
    },
    footer: {
      tagline: "Find land. Invest wisely.",
      colPlatform: "Platform",
      linkMarketplace: "Marketplace",
      linkAdvisor: "AI Investor Advisor",
      linkRequirements: "Buyer Requirements",
      linkSeller: "Seller Portal",
      colResources: "Resources",
      linkAbout: "About Us",
      linkEnquiries: "Enquiries Inbox",
      linkProfile: "Profile & Privacy",
      linkZones: "Dhaka Pilot Zones",
      colContact: "Contact",
      linkEmail: "joyria.official@gmail.com",
      linkSignIn: "Sign In",
      linkRegister: "Create Account",
      linkAdmin: "Admin Review",
      copyright: "© 2026 Jomi360. All rights reserved.",
      privacy: "Privacy Policy",
      terms: "Terms of Service",
      disclaimer: "Disclaimer",
      disclaimerText:
        "Review statuses describe what Jomi360 checked and when — not legal title certification or guaranteed profit. Jomi360 is a discovery and decision-support platform.",
    },
  },
  bn: {
    nav: {
      home: "হোম",
      about: "আমাদের সম্পর্কে",
      marketplace: "মার্কেটপ্লেস",
      advisor: "অ্যাডভাইজার",
      contact: "যোগাযোগ",
      signUp: "সাইন আপ",
      signIn: "সাইন ইন",
      workspace: "ওয়ার্কস্পেস",
      toggleLabel: "বাংলা",
    },
    sidebar: {
      pilot: "পাইলট",
      marketplaceMap: "মার্কেটপ্লেস ও ম্যাপ",
      requirements: "ক্রেতার চাহিদা",
      advisor: "ইনভেস্টমেন্ট অ্যাডভাইজার",
      sellerPortal: "বিক্রেতা পোর্টাল",
      enquiries: "জিজ্ঞাসা ইনবক্স",
      admin: "অ্যাডমিন রিভিউ ও অডিট",
      profile: "প্রোফাইল ও গোপনীয়তা",
      signOut: "সাইন আউট",
      signingOut: "সাইন আউট হচ্ছে...",
      createAccount: "অ্যাকাউন্ট খুলুন",
      signIn: "সাইন ইন",
    },
    hero: {
      badge: "ঢাকা পাইলট জোন",
      titleStart: "জমির সিদ্ধান্ত,",
      titleHighlight: "আরও স্বচ্ছ।",
      subtitle:
        "দালাল ছাড়াই সরাসরি যাচাইকৃত জমি কেনাবেচা করুন এবং এআই-চালিত ইনভেস্টর ইন্টেলিজেন্সের মাধ্যমে ঢাকার সম্ভাবনাময় এলাকা খুঁজে বের করুন।",
      explorePlots: "প্লট দেখুন",
      investorAdvisor: "ইনভেস্টর অ্যাডভাইজার",
      pillarALabel: "পিলার এ",
      pillarATitle: "যাচাইকৃত ল্যান্ড মার্কেটপ্লেস",
      pillarBLabel: "পিলার বি",
      pillarBTitle: "ইনভেস্টর ইন্টেলিজেন্স",
      trustLabel: "বিশ্বাসের মানদণ্ড",
      trustTitle: "দালালমুক্ত · সরাসরি যোগাযোগ",
    },
    strip: {
      item1: "সরাসরি বিক্রেতার সাথে যোগাযোগ",
      item2: "কঠোর ফিল্টার আগে",
      item3: "কাঠা · বিঘা · শতক",
      item4: "স্পষ্ট ডেটা উৎস ও তারিখ",
    },
    pillars: {
      eyebrow: "একটি ইনভেন্টরি · দুটি পিলার",
      heading: "ক্রেতা, বিক্রেতা ও বিনিয়োগকারীদের জন্য তৈরি।",
      aBadge: "পিলার এ · মার্কেটপ্লেস",
      aTitle: "পর্যালোচিত প্লট, কোনো দালাল নেই",
      aDesc:
        "শুধুমাত্র অনুমোদিত ও সক্রিয় প্লটগুলোই দেখানো হয়—আপনার বাজেট, পছন্দের এলাকা এবং স্বাভাবিকীকৃত জমির মাপের সাথে মিলিয়ে।",
      aCta: "মার্কেটপ্লেস খুলুন",
      aReq: "চাহিদা নির্ধারণ করুন",
      bBadge: "পিলার বি · ইনভেস্টর ইন্টেলিজেন্স",
      bTitle: "কেনার আগে সম্ভাবনাময় এলাকা চিহ্নিত করুন",
      bDesc:
        "উন্নয়ন সংকেত, ক্রয়ক্ষমতা, ঝুঁকি ও ডেটার নির্ভরযোগ্যতা দিয়ে এলাকা তুলনা করুন—তারপর প্রতিটি এলাকার মিল থাকা প্লট দেখুন।",
      bCta: "অ্যাডভাইজার চালু করুন",
    },
    about: {
      eyebrow: "জমি৩৬০ সম্পর্কে",
      heading: "ঢাকার জন্য প্রমাণভিত্তিক জমি অনুসন্ধান।",
      desc:
        "জমি৩৬০ সুগঠিত লিস্টিং, স্তরভিত্তিক যাচাই এবং স্বচ্ছ এলাকা বিশ্লেষণকে এক প্ল্যাটফর্মে এনেছে—কোনো আইনি মালিকানা সনদ বা নিশ্চিত মুনাফার প্রতিশ্রুতি ছাড়াই।",
      point1Title: "স্তরভিত্তিক পর্যালোচনা",
      point1Desc:
        "অ্যাকাউন্ট, বিক্রেতার কর্তৃত্ব, জমির তথ্য ও কাগজপত্র তারিখসহ আলাদাভাবে যাচাই করা হয়।",
      point2Title: "স্থানীয় জমির একক",
      point2Desc:
        "কাঠা, বিঘা, শতক, বর্গফুট বা একরে মাপ দিন—ন্যায্য তুলনার জন্য স্বয়ংক্রিয়ভাবে রূপান্তর করা হয়।",
      point3Title: "সৎ অনিশ্চয়তা প্রকাশ",
      point3Desc:
        "অনুপস্থিত বা পুরোনো তথ্য কখনোই গোপন করে বাড়তি স্কোর দেওয়া হয় না।",
    },
    footer: {
      tagline: "সঠিক জমি খুঁজুন। বুদ্ধিমানের সাথে বিনিয়োগ করুন।",
      colPlatform: "প্ল্যাটফর্ম",
      linkMarketplace: "মার্কেটপ্লেস",
      linkAdvisor: "এআই ইনভেস্টর অ্যাডভাইজার",
      linkRequirements: "ক্রেতার চাহিদা",
      linkSeller: "বিক্রেতা পোর্টাল",
      colResources: "রিসোর্স",
      linkAbout: "আমাদের সম্পর্কে",
      linkEnquiries: "জিজ্ঞাসা ইনবক্স",
      linkProfile: "প্রোফাইল ও গোপনীয়তা",
      linkZones: "ঢাকা পাইলট জোন",
      colContact: "যোগাযোগ",
      linkEmail: "joyria.official@gmail.com",
      linkSignIn: "সাইন ইন",
      linkRegister: "অ্যাকাউন্ট খুলুন",
      linkAdmin: "অ্যাডমিন রিভিউ",
      copyright: "© ২০২৬ জমি৩৬০। সর্বস্বত্ব সংরক্ষিত।",
      privacy: "গোপনীয়তা নীতি",
      terms: "ব্যবহারের শর্তাবলী",
      disclaimer: "সতর্কীকরণ",
      disclaimerText:
        "রিভিউ স্ট্যাটাস শুধু বোঝায় জমি৩৬০ কী এবং কবে যাচাই করেছে — এটি আইনি মালিকানা সনদ বা নিশ্চিত মুনাফার প্রতিশ্রুতি নয়। জমি৩৬০ একটি অনুসন্ধান ও সিদ্ধান্ত-সহায়ক প্ল্যাটফর্ম।",
    },
  },
};

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "CODE", "PRE"]);

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");
  const originalTextMap = useRef<WeakMap<Node, string>>(new WeakMap());
  const originalAttrMap = useRef<WeakMap<Element, Record<string, string>>>(new WeakMap());

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("jomi360_lang");
      if (saved === "bn" || saved === "en") {
        setLangState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Sync <html lang>, body class, and translate DOM text across ALL routes
  useEffect(() => {
    document.documentElement.lang = lang;
    document.body.classList.toggle("lang-bn", lang === "bn");

    function applyToElementAttrs(el: Element, toBn: boolean) {
      const attrs = ["placeholder", "title", "aria-label"] as const;
      for (const attr of attrs) {
        const val = el.getAttribute(attr);
        if (!val) continue;
        let saved = originalAttrMap.current.get(el);
        if (toBn) {
          const translated = translateTextToBn(val);
          if (translated && translated !== val) {
            if (!saved) {
              saved = {};
              originalAttrMap.current.set(el, saved);
            }
            if (!(attr in saved)) saved[attr] = val;
            el.setAttribute(attr, translated);
          }
        } else if (saved && attr in saved) {
          el.setAttribute(attr, saved[attr]);
          delete saved[attr];
        }
      }
    }

    function walkAndApply(root: Node, toBn: boolean) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let current: Node | null = root;
      while (current) {
        if (current.nodeType === Node.TEXT_NODE) {
          const parent = current.parentElement;
          if (parent && !SKIP_TAGS.has(parent.tagName)) {
            const val = current.nodeValue ?? "";
            if (toBn) {
              const translated = translateTextToBn(val);
              if (translated && translated !== val) {
                if (!originalTextMap.current.has(current)) {
                  originalTextMap.current.set(current, val);
                }
                current.nodeValue = translated;
              }
            } else {
              const orig = originalTextMap.current.get(current);
              if (orig !== undefined) {
                current.nodeValue = orig;
                originalTextMap.current.delete(current);
              }
            }
          }
        } else if (current.nodeType === Node.ELEMENT_NODE) {
          const el = current as Element;
          if (!SKIP_TAGS.has(el.tagName)) {
            applyToElementAttrs(el, toBn);
          } else if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
            applyToElementAttrs(el, toBn);
          }
        }
        current = walker.nextNode();
      }
    }

    walkAndApply(document.body, lang === "bn");

    if (lang !== "bn") return;

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "childList") {
          m.addedNodes.forEach((node) => walkAndApply(node, true));
        } else if (m.type === "characterData" && m.target) {
          const parent = m.target.parentElement;
          if (parent && !SKIP_TAGS.has(parent.tagName)) {
            const val = m.target.nodeValue ?? "";
            const translated = translateTextToBn(val);
            if (translated && translated !== val) {
              if (!originalTextMap.current.has(m.target)) {
                originalTextMap.current.set(m.target, val);
              }
              m.target.nodeValue = translated;
            }
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => observer.disconnect();
  }, [lang]);

  function setLang(next: Language) {
    setLangState(next);
    try {
      window.localStorage.setItem("jomi360_lang", next);
    } catch {
      // ignore storage errors
    }
  }

  function toggleLang() {
    setLang(lang === "en" ? "bn" : "en");
  }

  return (
    <LanguageContext.Provider
      value={{ lang, setLang, toggleLang, t: DICTIONARY[lang] }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: "en" as Language,
      setLang: () => {},
      toggleLang: () => {},
      t: DICTIONARY.en,
    };
  }
  return ctx;
}
