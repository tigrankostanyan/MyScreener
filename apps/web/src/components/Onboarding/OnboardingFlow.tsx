import React, { useState, useEffect } from 'react';
import { Check, ChevronRight, ChevronLeft, X, Sparkles, Shield, Bell, List } from 'lucide-react';
import { useI18n } from '@/i18n';

const ONBOARDING_KEY = 'qs_onboarding_completed';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  content?: React.ReactNode;
}

interface OnboardingFlowProps {
  onComplete?: () => void;
}

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const { t } = useI18n();
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const completed = localStorage.getItem(ONBOARDING_KEY);
    if (!completed) {
      setIsVisible(true);
    } else if (onComplete) {
      onComplete();
    }
  }, [onComplete]);

  const steps: OnboardingStep[] = [
    {
      id: 'welcome',
      title: t('onboarding.welcome.title'),
      description: t('onboarding.welcome.desc'),
      icon: <Sparkles className="w-8 h-8 text-[#24C4E8]" />,
      content: (
        <div>
          <p className="text-main text-sm leading-relaxed">
            {t('onboarding.welcome.body')}
            <br /><br />
            <span className="text-[#24C4E8] font-semibold">{t('onboarding.welcome.cta')}</span>
          </p>
        </div>
      ),
    },
    {
      id: 'walls',
      title: t('onboarding.walls.title'),
      description: t('onboarding.walls.desc'),
      icon: <Shield className="w-8 h-8 text-[#24C4E8]" />,
      content: (
        <div className="space-y-3 text-sm text-main">
          <div className="bg-primary rounded-lg p-3 border border-divider">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-accent/20 text-accent rounded text-xs font-bold">
                {t('onboarding.walls.forming')}
              </span>
              <span className="text-muted">→</span>
              <span className="text-muted">{t('onboarding.walls.formingDesc')}</span>
            </div>
          </div>
          <div className="bg-surface rounded-lg p-3 border border-divider">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-bid/20 text-bid rounded text-xs font-bold">
                {t('onboarding.walls.confirmed')}
              </span>
              <span className="text-muted">→</span>
              <span className="text-muted">{t('onboarding.walls.confirmedDesc')}</span>
            </div>
          </div>
          <div className="bg-surface rounded-lg p-3 border border-divider">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-ask/20 text-ask rounded text-xs font-bold">
                {t('onboarding.walls.removed')}
              </span>
              <span className="text-muted">→</span>
              <span className="text-muted">{t('onboarding.walls.removedDesc')}</span>
            </div>
          </div>
          <p className="text-muted text-xs mt-2">
            🎯 <strong>{t('onboarding.walls.supportLabel')}</strong> = {t('onboarding.walls.supportDesc')}<br />
            🎯 <strong>{t('onboarding.walls.resistanceLabel')}</strong> = {t('onboarding.walls.resistanceDesc')}
          </p>
        </div>
      ),
    },
    {
      id: 'alerts',
      title: t('onboarding.alerts.title'),
      description: t('onboarding.alerts.desc'),
      icon: <Bell className="w-8 h-8 text-accent" />,
      content: (
        <div className="space-y-3 text-sm text-main">
          <div className="bg-surface rounded-lg p-3 border border-divider">
            <p className="font-medium text-white">{t('onboarding.alerts.heading')}</p>
            <ol className="list-decimal list-inside text-muted mt-2 space-y-1">
              <li>
                {t('onboarding.alerts.step1Before')}{' '}
                <span className="text-accent font-medium">{t('onboarding.alerts.step1Highlight')}</span>
                {t('onboarding.alerts.step1After') ? ` ${t('onboarding.alerts.step1After')}` : ''}
              </li>
              <li>
                {t('onboarding.alerts.step2Before')}{' '}
                <span className="text-accent font-medium">{t('onboarding.alerts.step2Highlight')}</span>
              </li>
              <li>{t('onboarding.alerts.step3')}</li>
              <li>
                {t('onboarding.alerts.step4Before')}{' '}
                <span className="text-bid font-medium">{t('onboarding.alerts.step4Cond1')}</span>{' '}
                {t('onboarding.alerts.step4Or')}{' '}
                <span className="text-ask font-medium">{t('onboarding.alerts.step4Cond2')}</span>
              </li>
              <li>{t('onboarding.alerts.step5')}</li>
            </ol>
          </div>
          <p className="text-muted text-xs">
            💡 {t('onboarding.alerts.tip')}
          </p>
        </div>
      ),
    },
    {
      id: 'watchlists',
      title: t('onboarding.watchlists.title'),
      description: t('onboarding.watchlists.desc'),
      icon: <List className="w-8 h-8 text-[#24C4E8]" />,
      content: (
        <div className="space-y-3 text-sm text-main">
          <div className="bg-primary rounded-lg p-3 border border-divider">
            <p className="font-medium text-white">{t('onboarding.watchlists.wlTitle')}</p>
            <p className="text-muted mt-1">{t('onboarding.watchlists.wlDesc')}</p>
          </div>
          <div className="bg-primary rounded-lg p-3 border border-divider">
            <p className="font-medium text-white">{t('onboarding.watchlists.focusTitle')}</p>
            <p className="text-muted mt-1">{t('onboarding.watchlists.focusDesc')}</p>
          </div>
          <p className="text-muted text-xs">
            🚀 {t('onboarding.watchlists.ready')}
          </p>
        </div>
      ),
    },
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    localStorage.setItem(ONBOARDING_KEY, 'true');
    setIsVisible(false);
    if (onComplete) onComplete();
  };

  const handleSkip = () => {
    handleComplete();
  };

  if (!isVisible) return null;

  const step = steps[currentStep];
  const isLastStep = currentStep === steps.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-lg mx-4 bg-card border border-divider rounded-2xl shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-brand-gradient" />

        <div className="flex items-center justify-between px-6 py-4 border-b border-divider bg-surface">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-accent/15 border border-accent/30 rounded-lg flex items-center justify-center">
              {step.icon}
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {t('onboarding.stepOf', { current: currentStep + 1, total: steps.length })}
              </h2>
              <p className="text-[11px] text-muted">{step.title}</p>
            </div>
          </div>
          <button
            onClick={handleSkip}
            className="text-muted hover:text-white transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-4 min-h-[220px]">
          <h3 className="text-lg font-bold text-white mb-1">{step.title}</h3>
          <p className="text-xs text-muted mb-4">{step.description}</p>
          {step.content}
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-divider bg-primary">
          <div className="flex gap-1.5">
            {steps.map((_, idx) => (
              <div
                key={idx}
                className={`w-2.5 h-2.5 rounded-full transition-all ${
                  idx === currentStep ? 'bg-[#24C4E8] w-6' : 'bg-[#1A3654]'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {currentStep > 0 && (
              <button
                onClick={handleBack}
                className="px-4 py-2 rounded-lg border border-divider text-muted hover:text-white hover:border-[#168FD6] transition-colors text-xs font-medium"
              >
                <ChevronLeft size={14} className="inline" /> {t('onboarding.back')}
              </button>
            )}
            <button
              onClick={handleNext}
              className="px-5 py-2 rounded-lg bg-brand-gradient hover:opacity-90 text-white font-bold transition-all text-xs flex items-center gap-1 shadow-md cursor-pointer"
            >
              {isLastStep ? (
                <>{t('onboarding.getStarted')} <Check size={14} /></>
              ) : (
                <>{t('onboarding.next')} <ChevronRight size={14} /></>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
