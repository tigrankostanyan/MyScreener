import { commonEn, commonRu } from './locales/common';
import { landingEn, landingRu } from './locales/landing';
import { authAndLegalEn, authAndLegalRu } from './locales/authAndLegal';
import { screenerEn, screenerRu } from './locales/screener';
import { focusAndWallsEn, focusAndWallsRu } from './locales/focusAndWalls';
import { derivativesEn, derivativesRu } from './locales/derivatives';
import { alertsAndListsEn, alertsAndListsRu } from './locales/alertsAndLists';
import { tradingAndBillingEn, tradingAndBillingRu } from './locales/tradingAndBilling';
import { settingsAndProfileEn, settingsAndProfileRu } from './locales/settingsAndProfile';

export const translations = {
  en: {
    ...commonEn,
    ...landingEn,
    ...authAndLegalEn,
    ...screenerEn,
    ...focusAndWallsEn,
    ...derivativesEn,
    ...alertsAndListsEn,
    ...tradingAndBillingEn,
    ...settingsAndProfileEn,
  },
  ru: {
    ...commonRu,
    ...landingRu,
    ...authAndLegalRu,
    ...screenerRu,
    ...focusAndWallsRu,
    ...derivativesRu,
    ...alertsAndListsRu,
    ...tradingAndBillingRu,
    ...settingsAndProfileRu,
  },
} as const;

export type TranslationKey = keyof typeof translations.en;
