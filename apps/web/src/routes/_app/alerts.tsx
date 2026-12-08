import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { AlertManager } from '@/components/Alerts/AlertManager';
import { useApp, useAlertTriggers } from '@/providers/AppProviders';
import type { AlertRule } from '@/types/index';

export const Route = createFileRoute('/_app/alerts')({
  component: AlertsPage,
});

function AlertsPage() {
  const {
    alertRules,
    handleSaveAlertRule,
    handleDeleteAlertRule,
    handleMarkAlertRead,
    handleClearAlertTriggers,
    handleTestSimulation,
  } = useApp();
  const alertTriggers = useAlertTriggers();

  const handleMarkAlertReadAll = async (id?: string) => {
    if (id) {
      await handleMarkAlertRead(id);
    } else {
      for (const trig of alertTriggers) {
        if (!trig.read) {
          try {
            await handleMarkAlertRead(trig.id);
          } catch {
          }
        }
      }
    }
  };

  const handleSaveRuleVoid = async (rule: Partial<AlertRule>) => {
    await handleSaveAlertRule(rule);
  };

  const handleTestSimulationVoid = async () => {
    await handleTestSimulation({});
  };

  return (
    <AlertManager
      rules={alertRules}
      triggers={alertTriggers}
      onSaveRule={handleSaveRuleVoid}
      onDeleteRule={handleDeleteAlertRule}
      onMarkRead={handleMarkAlertReadAll}
      onClearTriggers={handleClearAlertTriggers}
      onTestSimulation={handleTestSimulationVoid}
    />
  );
}
