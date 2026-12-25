import { createContext, useContext, useMemo, useState } from 'react'

const translations = {
  en: {
    home: 'Home',
    about: 'About Us',
    market: 'Crop Market',
    rates: 'Government Rates',
    how: 'How It Works',
    contact: 'Contact',
    login: 'Login',
    register: 'Register',
    heroTitle: 'Empowering Farmers. Connecting Markets. Building Futures.',
    heroTelugu: 'రైతుకు సరైన ధర – మధ్యవర్తులు లేని మార్కెట్',
    heroLead: 'A transparent agriculture marketplace built for ASR District farmers and verified buyers.',
    registerFarmer: 'Register as Farmer',
    exploreMarket: 'Explore Crop Market'
  },
  te: {
    home: 'హోమ్',
    about: 'మా గురించి',
    market: 'పంట మార్కెట్',
    rates: 'ప్రభుత్వ రేట్లు',
    how: 'ఎలా పనిచేస్తుంది',
    contact: 'సంప్రదించండి',
    login: 'లాగిన్',
    register: 'నమోదు',
    heroTitle: 'రైతులను శక్తివంతం చేయడం. మార్కెట్లను కలపడం. భవిష్యత్తును నిర్మించడం.',
    heroTelugu: 'రైతుకు సరైన ధర – మధ్యవర్తులు లేని మార్కెట్',
    heroLead: 'ASR జిల్లాలోని రైతులు మరియు ధృవీకరించిన కొనుగోలుదారుల కోసం పారదర్శక వ్యవసాయ మార్కెట్.',
    registerFarmer: 'రైతుగా నమోదు',
    exploreMarket: 'పంట మార్కెట్ చూడండి'
  }
}

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState('en')
  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (key) => translations[language][key] || translations.en[key] || key
  }), [language])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider')
  return context
}
